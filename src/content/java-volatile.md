## The idea

`volatile` is the lightest synchronization Java has. Marking a field `volatile` promises two things: every read sees the latest write by any thread, and reads and writes of it are not reordered with the surrounding code (see the *Java Memory Model* level for the happens-before rule).

It does **not** make compound actions atomic. `count++` on a `volatile int` is still read, add, write, and two threads can interleave those steps and lose an update.

For atomic read-modify-write without a lock, Java has the **atomic classes** in `java.util.concurrent.atomic`: `AtomicInteger`, `AtomicLong`, `AtomicReference`, `LongAdder` and friends. They are built on one CPU instruction: **compare-and-swap (CAS)**.

## How it works inside

CAS takes three arguments: a memory location, the value you expect, and the new value. The CPU writes the new value **only if** the location still holds the expected value, and reports whether it did, all as one atomic step (`lock cmpxchg` on x86, `ldaxr`/`stlxr` or `cas` on ARM).

`incrementAndGet` is a retry loop around CAS:

```text
loop:
  current = value            (volatile read)
  next    = current + 1
  if CAS(value, current, next) succeeds → return next
  else another thread changed it → go to loop
```

No thread ever blocks; a loser retries. This is **lock-free**: some thread always makes progress. On x86 the JIT goes further and turns `getAndIncrement` into a single `lock xadd` (fetch-and-add) instruction, so there is not even a loop.

**Contention** is the weak spot. With 32 threads hammering one `AtomicLong`, every CAS fights over the same cache line, which bounces between cores. `LongAdder` fixes this by keeping a base value plus an array of **cells**. Under contention each thread hashes to its own cell and adds there. `sum()` adds the base and all cells. Writes scale; reads are slower and not a snapshot.

**ABA**: CAS checks the value, not the history. Thread 1 reads `A`, gets paused; thread 2 changes `A → B → A`; thread 1's CAS succeeds even though the state changed underneath it. For counters this is harmless. For lock-free stacks that reuse nodes it corrupts the structure. `AtomicStampedReference` pairs the reference with a version number so the CAS fails if the stamp moved.

**VarHandle** (Java 9) is the low-level API under the atomic classes. It gives CAS and fine-grained memory ordering (`getAcquire`, `setRelease`, `getOpaque`) on any field or array element, without wrapping it in an `AtomicX` object. Library authors use it; application code rarely needs it.

## Code you will write

```java
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.*;

class RequestStats {
    // Hot, write-heavy counter read now and then by a metrics scrape: LongAdder.
    private final LongAdder requests = new LongAdder();

    // Needs exact, atomic "next value" semantics: AtomicLong.
    private final AtomicLong nextOrderId = new AtomicLong(1000);

    // Immutable snapshot swapped atomically: AtomicReference of a record.
    record Limits(int perMinute, int burst) {}
    private final AtomicReference<Limits> limits = new AtomicReference<>(new Limits(60, 10));

    void onRequest() { requests.increment(); }
    long newOrderId() { return nextOrderId.incrementAndGet(); }
    long totalRequests() { return requests.sum(); }

    void raiseBurst(int extra) {
        // updateAndGet retries the lambda on CAS failure, so keep it side-effect free.
        limits.updateAndGet(l -> new Limits(l.perMinute(), l.burst() + extra));
    }

    // Track the maximum latency seen, lock-free.
    private final AtomicLong maxLatencyMs = new AtomicLong();
    void recordLatency(long ms) { maxLatencyMs.accumulateAndGet(ms, Math::max); }
}
```

A hand-written CAS loop, so you can see the shape interviewers ask for:

```java
boolean tryReserve(AtomicInteger stock, int qty) {
    while (true) {
        int current = stock.get();
        if (current < qty) return false;                     // not enough left
        if (stock.compareAndSet(current, current - qty)) return true;
        // lost the race: someone else changed stock, re-read and retry
    }
}
```

## Coming from Rails

- MRI has no `volatile`; the GVL makes most single reads and writes look atomic and visible. In JRuby or TruffleRuby you would reach for `concurrent-ruby`, whose `Concurrent::AtomicFixnum` and `Concurrent::AtomicReference` map directly to Java's classes.
- A Rails counter usually lives in Redis (`INCR`) or the database (`UPDATE ... SET n = n + 1`). Those are atomic on the server. `AtomicLong` is the in-process equivalent; it disappears on restart and isn't shared across instances.
- Optimistic locking in ActiveRecord (`lock_version`) is CAS at the row level: update only if the version still matches, else retry. `AtomicStampedReference` is the same idea in memory.

## Gotchas

- **`volatile` counter.** `volatile int hits; hits++` loses updates. Fix: `AtomicInteger` or `LongAdder`.
- **Check-then-act on an atomic.** `if (a.get() < max) a.incrementAndGet()` can overshoot `max`. Fix: a CAS loop or `updateAndGet` with the check inside the lambda.
- **Side effects inside `updateAndGet`.** The function may run several times under contention. Fix: keep it pure; do I/O after the update.
- **Reading `LongAdder.sum()` as exact.** It is not an atomic snapshot while writers are active. Fix: use `AtomicLong` when you need an exact value at a point in time.
- **Two atomics are not one.** Updating `AtomicInteger a` then `AtomicInteger b` is not atomic as a pair. Fix: put both values in a record behind one `AtomicReference`, or use a lock.
- **Spinning CAS under heavy contention** burns CPU. Fix: `LongAdder` for counters, or a lock when the critical section is long.

## Interview questions

- **What does volatile guarantee and what does it not?** Visibility of the latest write and no reordering across the access. It does not make read-modify-write sequences like `x++` atomic.
- **How does AtomicInteger.incrementAndGet work without a lock?** It uses a CPU compare-and-swap (or fetch-and-add) instruction; on failure it re-reads and retries, so no thread blocks.
- **When would you choose LongAdder over AtomicLong?** For a write-heavy counter under contention where reads are rare, like metrics. It spreads writes across cells; `AtomicLong` is better when you need an exact current value or CAS semantics.
- **What is the ABA problem?** CAS succeeds because the value matches, even though it changed and changed back in between. Fix it with a version stamp (`AtomicStampedReference`) or by never reusing nodes.

## Try it

In `jshell`:

```java
import java.util.concurrent.*; import java.util.concurrent.atomic.*;
var plain = new int[1]; var atomic = new AtomicInteger();
var pool = Executors.newFixedThreadPool(8);
for (int i = 0; i < 8; i++) pool.submit(() -> { for (int j = 0; j < 100_000; j++) { plain[0]++; atomic.incrementAndGet(); } });
pool.shutdown(); pool.awaitTermination(10, TimeUnit.SECONDS);
System.out.println(plain[0] + " vs " + atomic.get());
```

The atomic counter prints exactly `800000`. The plain one is almost always lower, and different on every run.
