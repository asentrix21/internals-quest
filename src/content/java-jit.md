## The idea

The JVM starts by **interpreting** bytecode. That's slow, but it starts at once. Meanwhile it counts calls and records what it sees: which types arrive at each call site, which branches are taken. Hot methods are then compiled to machine code by the **JIT** (just-in-time) compiler, which uses those profiles to make bets a static compiler can't.

That's why a Java service is slow for its first minute, and why a naive timing loop gives nonsense numbers.

## How it works inside

HotSpot has two JIT compilers, and **tiered compilation** (on by default) uses both:

```text
tier 0  interpreter          gathers counts and type profiles
tier 3  C1 + profiling       compiles quickly, light optimisation, keeps profiling
tier 4  C2                   slow to compile, aggressive optimisation using the profile
```

On JDK 21 a method moves to tier 3 after about 200 calls (`Tier3InvocationThreshold`) and to tier 4 after about 5,000 (`Tier4InvocationThreshold`); loop back-edges count too. Run any program with `-XX:+PrintCompilation` to watch it happen:

```text
  43   60       3       Hot::fee (10 bytes)
  43   61       4       Hot::fee (10 bytes)
  43   60       3       Hot::fee (10 bytes)   made not entrant
  44   62 %     3       Hot::main @ 4 (32 bytes)
  44   64 %     4       Hot::main @ 4 (32 bytes)
```

Columns: milliseconds since start, compile id, tier, method. `%` is **on-stack replacement (OSR)**: `main` runs once, so the JIT compiles its loop and swaps it in mid-loop. `made not entrant` means that version is retired.

What C2 does with the profile:

- **Inlining.** It copies a small callee's body into the caller (up to 35 bytecode bytes always, up to 325 if the call is hot). Getters cost nothing, and inlining exposes everything else to optimisation.
- **Speculation from types.** If a call site has only ever seen one class (*monomorphic*), C2 inlines that class's method behind a cheap type check. Two classes (*bimorphic*) still inline. Three or more (*megamorphic*) fall back to a real virtual call. If only one implementation of an interface is loaded at all, class hierarchy analysis lets C2 skip the check entirely.
- **Escape analysis.** If an object never leaves the method (it isn't stored in a field, returned or passed to a call that wasn't inlined), C2 can **scalar-replace** it: its fields become local variables and the heap allocation disappears.
- **Dead code elimination.** Work whose result is never used is deleted.

**Deoptimisation** is the safety net. When a bet stops being true (a second implementation is loaded, a "never taken" branch is taken), the JVM discards the compiled code, drops back into the interpreter, and recompiles later.

**Startup helpers.** **CDS** (class data sharing) maps pre-parsed classes from an archive at startup. Most JDK 21 builds ship one for JDK classes; `-XX:ArchiveClassesAtExit=app.jsa` builds one for yours (the classpath must be jars). JDK 24+ adds an **AOT cache** (Project Leyden) that also stores linked classes and, later, profiles from a training run. GraalVM native image compiles everything ahead of time: fast startup, but no runtime profile.

## Code you will write

You rarely tune the JIT directly. You do decide when a fresh instance is ready for traffic:

```java
public final class WarmUp {
    record Order(String id, long cents, String currency) {}

    static long priceWithTax(Order o) { return o.cents() * 120 / 100; }

    static volatile boolean ready = false;   // the readiness endpoint returns this

    public static void main(String[] args) {
        var sample = new Order("warm-1", 1999, "EUR");
        long checksum = 0;
        // Call the hot path well past the C2 threshold before real traffic arrives.
        for (int i = 0; i < 20_000; i++) checksum += priceWithTax(sample);
        ready = true;
        System.out.println("ready, checksum " + checksum);  // use the result so it isn't deleted
    }
}
```

In Spring, this goes in an `ApplicationReadyEvent` listener that replays a few typical requests before the pod reports ready.

For any speed claim, use **JMH** (the OpenJDK benchmark harness). It forks a fresh JVM, runs uncounted warm-up iterations, and gives you a `Blackhole` to consume results so the JIT can't delete the work.

## Coming from Rails

- **YJIT is the closest match.** Ruby 3.x's YJIT also compiles hot methods using what it observed at runtime. HotSpot goes much further: two tiers, deeper inlining, escape analysis.
- **Puma warm-up vs JVM warm-up.** A Rails deploy is slow at first because of caches and lazy loading. A JVM deploy has those too, plus code that hasn't been compiled yet.
- **`benchmark-ips` vs JMH.** Both warm up before measuring. Only JMH also guards against the compiler deleting your benchmark.

## Gotchas

- **Benchmarks that measure nothing.** A loop calling `hash(i)` 500 million times and discarding the result ran in 0 ms on JDK 21, because C2 deleted it. With `-Xint` it took about 9 seconds. Return or consume the result.
- **Timing the first calls.** That measures the interpreter plus the compiler, not your code. Warm up first, or use JMH.
- **Small containers.** With one CPU, the JIT compiler threads compete with request threads, so p99 latency stays high for minutes after deploy. Warm up before the pod is marked ready, or give the pod more CPU at startup.
- **Non-volatile flags.** `while (!stop) {}` with a plain `boolean` can spin forever once compiled: the JIT may read `stop` once and hoist it out of the loop. Make it `volatile` (see the concurrency level).
- **Short-lived processes.** CLI tools and batch jobs exit before C2 pays off. Try `-XX:TieredStopAtLevel=1` (C1 only) and a CDS archive.

## Interview questions

- **Why interpret first instead of compiling everything up front?** Startup is faster, and by the time code is compiled the JVM knows the real types and branches, so it can speculate and inline more aggressively than a static compiler.
- **What is deoptimisation?** Throwing away compiled code whose assumptions became false, such as a newly loaded subclass, and continuing in the interpreter until it's recompiled.
- **What does escape analysis buy you?** Objects that never leave a compiled method can be scalar-replaced, so they cost no heap allocation and no GC.
- **Why do microbenchmarks lie?** They mix interpreted and compiled runs, the JIT can delete or hoist unused work, and results vary by run. JMH handles warm-up, forking and dead code.

## Try it

Run this twice, once normally and once with `java -XX:-DoEscapeAnalysis Escape.java`:

```java
import java.lang.management.ManagementFactory;

public class Escape {
    record Money(long cents, String currency) {
        Money plus(Money o) { return new Money(cents + o.cents, currency); }
    }
    static long sum(int n) {
        long total = 0;
        for (int i = 0; i < n; i++) total += new Money(i, "EUR").plus(new Money(1, "EUR")).cents();
        return total;
    }
    public static void main(String[] args) {
        var mx = (com.sun.management.ThreadMXBean) ManagementFactory.getThreadMXBean();
        for (int round = 0; round < 5; round++) {
            long before = mx.getCurrentThreadAllocatedBytes();
            sum(10_000_000);
            System.out.println("round " + round + ": "
                    + (mx.getCurrentThreadAllocatedBytes() - before) / 1_000_000 + " MB");
        }
    }
}
```

Normally the first round or two allocate hundreds of MB while `sum` is still interpreted, then later rounds show 0 MB: C2 compiled `sum` and removed every `Money`. With escape analysis off, every round allocates about 720 MB.
