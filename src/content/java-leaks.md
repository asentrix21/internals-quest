## The idea

A garbage collector frees objects nothing can reach. It can't free objects you can still reach but will never use again. That is a Java **memory leak**: a forgotten reference from something long-lived (a static field, a pool thread, a cache) to something that should have died.

The symptoms are always the same: old-generation usage climbs after each GC, GCs get more frequent, latency rises, then `OutOfMemoryError`. The fix is never "more heap". You find the reference chain in a **heap dump** and cut it.

## How it works inside

The GC level covers roots and generations. Here is how reachable garbage happens in real code:

| Pattern | What holds on | Fix |
|---|---|---|
| Static map used as a cache | the class, forever | bounded cache with size or TTL (Caffeine) |
| Listener or callback registered, never removed | the event bus | unsubscribe in `close()`, or tie it to a lifecycle |
| `ThreadLocal` on a pooled thread | the pool thread, which never dies | `remove()` in a `finally` |
| Key with no `equals`/`hashCode`, or a key mutated after `put` | the map; entries can never be found or removed | immutable keys, such as records |
| `WeakHashMap` whose value points back at its key | the value keeps the key strongly reachable | don't reference the key from the value |
| Thread or driver started by a redeployed web app | a server or JDK static | stop or deregister it on shutdown |

The `OutOfMemoryError` message names the memory that ran out:

| Message | Region | Usual cause |
|---|---|---|
| `Java heap space` | heap | a leak, or a real need for more heap |
| `GC overhead limit exceeded` | heap | Parallel GC spending over 98% of its time in GC; on JDK 21, G1 reports `Java heap space` instead |
| `Metaspace` | class metadata, outside the heap | class loader leak, too many generated classes |
| `unable to create native thread` | OS threads | thread leak, or an OS or container limit |
| `Cannot reserve ... bytes of direct buffer memory` | off-heap `ByteBuffer`s | buffers not released, or `-XX:MaxDirectMemorySize` too small |
| `Requested array size exceeds VM limit` | none: a single array is too big | a bug computing a size near `Integer.MAX_VALUE` |

A heap dump (`.hprof`) holds every object, reference and GC root. Eclipse MAT turns it into a **dominator tree**: A *dominates* B if every path from a root to B passes through A. A's **retained size** is what would be freed if A were gone: A plus everything it dominates. **Shallow size** is A alone.

```text
GC root: class Sessions (static field SESSIONS)
 └─ HashMap                       shallow 48 B      retained ~22 MB   <- the leak
     └─ HashMap$Node[32768]       shallow 128 KB    retained ~22 MB
         └─ 20,000 x Session      shallow 24 B      retained ~1.1 KB each
```

Sort by retained size; the top entry is usually the leak. Then ask MAT for the **path to GC roots** to see who holds it.

## Code you will write

Getting the evidence, from cheapest to most complete:

```text
jcmd                                    # list JVMs and their pids
jcmd <pid> GC.class_histogram           # instance counts and bytes per class, no references
jcmd <pid> GC.heap_dump /dumps/app.hprof        # live objects only (runs a full GC first)
jmap -dump:live,format=b,file=/dumps/app.hprof <pid>   # older tool, same result

# Startup flags for every production JVM:
-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/dumps/
```

Two of the most common leaks, fixed:

```java
import java.util.function.Consumer;

interface EventBus { void subscribe(Consumer<String> l); void unsubscribe(Consumer<String> l); }

final class RequestContext {
    private static final ThreadLocal<String> USER = new ThreadLocal<>();

    static void runAs(String userId, Runnable work) {
        USER.set(userId);
        try {
            work.run();
        } finally {
            USER.remove();   // the pool thread lives on; without this the next task sees userId
        }
    }
    static String user() { return USER.get(); }
}

final class ReportJob implements AutoCloseable {
    private final EventBus bus;
    private final Consumer<String> listener = this::onEvent;   // keep the reference to remove it

    ReportJob(EventBus bus) { this.bus = bus; bus.subscribe(listener); }
    void onEvent(String event) { /* ... */ }

    @Override public void close() { bus.unsubscribe(listener); }  // try-with-resources ends the link
}
```

Each evaluation of `this::onEvent` creates a new object, so `unsubscribe(this::onEvent)` would remove nothing. Store it once.

## Coming from Rails

- **Ruby leaks the same way.** A constant `CACHE = {}` that grows per request is a static map. But `puma_worker_killer` restarts bloated workers, so many Rails leaks never get fixed. A JVM runs for weeks, so the leak catches up.
- **`Thread.current[:user]` vs `ThreadLocal`.** Both stick to pooled threads. Rails clears `ActiveSupport::CurrentAttributes` after each request for you; in plain Java you call `remove()`.
- **`ObjectSpace` vs heap dumps.** `ObjectSpace.each_object` gives counts. A heap dump gives the full graph with paths to roots.

## Gotchas

- **A heap dump pauses the JVM** while it writes, and the file is about the size of the live heap. Take it from an instance out of the load balancer if you can.
- **Dumps contain secrets.** Passwords, tokens and personal data are all in there as plain strings. Treat the file like a production database backup.
- **`HeapDumpPath` must be an existing directory.** If `/dumps/` doesn't exist, HotSpot writes a *file* named `/dumps`; the next OOM then fails with "Unable to create ... File exists". In containers, mount a volume there, or the dump dies with the pod.
- **Raising `-Xmx` hides leaks**, and for `unable to create native thread` it makes things worse by leaving less native memory for thread stacks.
- **Histograms point, they don't explain.** Millions of `byte[]` is true of every Java app. The dominator tree shows who owns them.

## Interview questions

- **How can Java leak memory with a GC?** Objects stay reachable from a long-lived root (a static field, a pool thread, a listener list) after the program stops needing them. The GC can only free unreachable objects.
- **Shallow vs retained size?** Shallow is the object's own fields. Retained is everything that would be freed if that object became unreachable: itself plus everything it dominates.
- **How do you investigate an `OutOfMemoryError` in production?** Read the message to find the region. Get a dump (`HeapDumpOnOutOfMemoryError` or `jcmd`), open it in MAT, sort the dominator tree by retained size, and follow the path to GC roots.
- **Why is `ThreadLocal` dangerous with thread pools?** Pool threads never die, so values stay reachable and leak into the next task. Always `remove()` in `finally`.

## Try it

Run this with `java -Xmx64m Sessions.java`, and leave it running:

```java
import java.util.*;

public class Sessions {
    record Session(String userId, byte[] payload) {}
    static final Map<String, Session> SESSIONS = new HashMap<>();

    public static void main(String[] args) throws Exception {
        for (int i = 0; i < 20_000; i++) SESSIONS.put("s" + i, new Session("u" + i, new byte[1024]));
        System.out.println("ready, pid " + ProcessHandle.current().pid());
        Thread.sleep(60_000);
    }
}
```

In a second terminal, run `jcmd <pid> GC.class_histogram | head`. You'll see about 20,000 `Sessions$Session` instances and over 20 MB of `[B` (byte arrays). Then run `jcmd <pid> GC.heap_dump /tmp/s.hprof` and open the file in Eclipse MAT. The dominator tree puts the `HashMap` behind `SESSIONS` at the top.
