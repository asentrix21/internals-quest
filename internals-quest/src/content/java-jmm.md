## The idea

Thread A writes a shared field; thread B reads it. When does B see the write? **Without synchronization, maybe never.** Cores have their own caches and store buffers, the JIT keeps values in registers, and compiler and CPU both reorder instructions whenever a single thread can't tell.

The **Java Memory Model** (JMM, JSR-133, Java 5) is the contract that says which writes a read is allowed to see. It separates two problems that people mix up:

- **Atomicity**: does an operation happen as one indivisible step? (`count++` does not.)
- **Visibility and ordering**: once a write happens, will another thread see it, and in what order relative to other writes?

`synchronized` gives both. `volatile` gives visibility and ordering but not atomicity of compound actions. The basics of races and `synchronized` are in the *Race conditions & locks* level; this level is about the rules underneath.

## How it works inside

The JMM is defined through one relation: **happens-before** (hb). If action X happens-before action Y, then X's effects are visible to Y and X appears ordered before Y. If two accesses to the same field are not ordered by hb and at least one is a write, you have a **data race**, and the reader may see a stale or surprising value.

The rules that create hb edges:

| Rule | Edge |
|---|---|
| Program order | Each action in a thread hb every later action in that same thread |
| Monitor lock | An unlock of monitor M hb every later lock of M |
| volatile | A write to volatile field v hb every later read of v |
| Thread start | `t.start()` hb every action in `t` |
| Thread join | Every action in `t` hb the return of `t.join()` |
| Transitivity | X hb Y and Y hb Z gives X hb Z |

Transitivity is what makes it useful. Writes *before* a volatile write become visible to anyone who reads that volatile and sees the new value:

```text
Thread A                         Thread B
data = 42;          (plain)
ready = true;       (volatile) ──hb──▶ if (ready)       (volatile read sees true)
                                        print(data);    (guaranteed 42)
```

Under the hood the JIT emits memory barriers around volatile and monitor operations and won't reorder across them. On x86 only volatile stores cost much; ARM needs barriers on both sides.

**Final fields** get a special rule: if the constructor does not leak `this`, any thread that sees a reference to the object sees the final fields fully initialized, even without synchronization. That is why immutable objects are thread-safe to share.

**Safe publication** means making an object reference visible to other threads with an hb edge: store it in a `volatile` or `final` field, a static initializer, a concurrent collection, or behind a lock.

## Code you will write

The broken and fixed versions of double-checked locking:

```java
final class ConfigHolder {
    // BROKEN without volatile: another thread can see a non-null
    // reference to a Config whose fields are not yet written.
    private static volatile Config instance;

    static Config get() {
        Config local = instance;            // one volatile read on the fast path
        if (local == null) {
            synchronized (ConfigHolder.class) {
                local = instance;
                if (local == null) {
                    local = new Config(loadProperties());
                    instance = local;       // volatile write publishes safely
                }
            }
        }
        return local;
    }
}

// Usually better: the class loader already gives you lazy, safe init.
final class ConfigLazy {
    private static final class Holder {
        static final Config INSTANCE = new Config(loadProperties());
    }
    static Config get() { return Holder.INSTANCE; }   // initialized on first call
}
```

`new Config(...)` is allocate, construct, assign. Without `volatile` the assignment can become visible before the constructor's writes, so another thread skips the lock and uses a half-built object.

A stop flag, the most common visibility bug:

```java
class Poller implements Runnable {
    private volatile boolean running = true;   // remove volatile and the loop may never end
    public void run()  { while (running) poll(); }
    public void stop() { running = false; }
}
```

## Coming from Rails

- MRI's GVL lets one thread run Ruby code at a time, and switching threads acts like a full barrier, so you rarely see stale reads in Ruby. Java threads run truly in parallel on many cores.
- Ruby has no `volatile` keyword. The closest you used is a `Mutex#synchronize` block, which maps to Java's `synchronized` and gives the same visibility guarantee.
- Ruby's `freeze` stops mutation but says nothing about cross-thread visibility. Java's `final` fields do carry a visibility guarantee.

## Gotchas

- **A stop flag without `volatile`.** The JIT can hoist the read out of the loop and spin forever. Fix: `volatile boolean` or an `AtomicBoolean`.
- **Double-checked locking without `volatile`.** Readers can see a partly constructed object. Fix: make the field `volatile`, or use the holder-class idiom.
- **Leaking `this` from a constructor** (registering a listener, starting a thread). The final-field guarantee no longer holds. Fix: publish from a factory method after construction.
- **Locking on different monitors.** A writer in `synchronized(a)` and a reader in `synchronized(b)` share no hb edge. Fix: use the same lock for every access to the same state.
- **"It works on my laptop."** x86 has a strong memory model and hides many reorderings that show up on ARM servers. Test reasoning, not runs.

## Interview questions

- **What is happens-before?** A partial order between actions defined by the JMM. If X hb Y, Y is guaranteed to see X's writes; without an hb edge between a write and a read of the same field, you have a data race.
- **Why is double-checked locking broken without volatile?** Object construction and reference assignment can be reordered, so another thread can see a non-null reference before the object's fields are written. `volatile` adds the hb edge that forbids it.
- **What is safe publication? Give three ways.** Making a reference visible with an hb edge: a `volatile` field, a `final` field of a properly constructed object, a static initializer, or a concurrent collection.
- **Does `Thread.join` make the other thread's writes visible?** Yes. Every action in the joined thread happens-before `join()` returns.

## Try it

Save this as `Spin.java` and run `java Spin.java`:

```java
public class Spin {
    static boolean stop;                      // try with and without volatile
    public static void main(String[] a) throws Exception {
        var t = new Thread(() -> { long n = 0; while (!stop) n++; System.out.println("done " + n); });
        t.start();
        Thread.sleep(500);
        stop = true;
        t.join(2000);
        System.out.println(t.isAlive() ? "still spinning" : "stopped");
        System.exit(0);
    }
}
```

On JDK 21 with default settings it usually prints `still spinning`: the JIT hoisted the read of `stop` out of the loop. Add `volatile` and it prints `done ...` then `stopped`.
