## The idea

A **deadlock** is a set of threads where each waits for something another holds, so none ever moves. The JVM doesn't break it. The threads sit in `BLOCKED` or `WAITING` forever and the process looks alive but does nothing.

The *Race conditions & locks* level shows the classic two-lock case. This level covers why deadlocks happen, the standard ways to prevent them, and how to diagnose one in a running JVM.

## How it works inside

A deadlock needs all four **Coffman conditions** at once. Break any one and it can't happen:

| Condition | Meaning | How to break it |
|---|---|---|
| Mutual exclusion | a resource is held by one thread at a time | lock-free structures, immutable data |
| Hold and wait | a thread holds one lock while waiting for another | acquire everything at once, or release before waiting |
| No preemption | a lock can't be taken away | `tryLock` with a timeout, then back off |
| Circular wait | T1 waits for T2 waits for … T1 | a global lock order |

**Lock ordering** is the usual fix. Give every lock a rank and always acquire in rank order. For a money transfer between two accounts, lock the account with the smaller id first. Then the cycle can't form.

**`ReentrantLock.tryLock(timeout)`** breaks "no preemption" from the waiter's side: if it can't get the second lock in time, it releases the first, waits a random moment, and retries. `synchronized` can't do this; a thread waiting on a monitor can't time out and can't be interrupted.

**Livelock** is the failure mode of naive back-off: two threads keep releasing and retrying in lockstep, never deadlocked but never progressing. Random jitter in the back-off fixes it. **Starvation** is when one thread never gets a lock because others always win; a fair lock (`new ReentrantLock(true)`) trades throughput for FIFO order.

**Thread-pool self-deadlock** needs no locks at all. A task running on a pool submits a subtask to the **same** pool and blocks on `future.get()`. If every worker does this, all workers wait for subtasks that sit in the queue with no thread free to run them.

**Reading a thread dump.** `jstack <pid>` (or `jcmd <pid> Thread.print`, or `kill -3`) prints every thread's state and stack. HotSpot looks for monitor and `ReentrantLock` cycles and prints them at the end:

```text
Found one Java-level deadlock:
=============================
"transfer-1":
  waiting to lock monitor 0x...(object 0x...a Account),
  which is held by "transfer-2"
"transfer-2":
  waiting to lock monitor 0x...(object 0x...a Account),
  which is held by "transfer-1"
```

Look for `BLOCKED (on object monitor)` with `- waiting to lock <0x...>` and `- locked <0x...>` lines, and match the addresses across threads. Pool self-deadlocks aren't reported; you see every worker `WAITING` in `FutureTask.get`. Named threads make dumps far easier to read.

## Code you will write

```java
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;

final class Account {
    final long id;
    final ReentrantLock lock = new ReentrantLock();
    long balanceCents;
    Account(long id, long balanceCents) { this.id = id; this.balanceCents = balanceCents; }
}

class Transfers {
    // Fix 1: global order. Always lock the smaller id first.
    static void transfer(Account from, Account to, long cents) {
        Account first  = from.id < to.id ? from : to;
        Account second = from.id < to.id ? to : from;
        synchronized (first) {
            synchronized (second) {
                from.balanceCents -= cents;
                to.balanceCents   += cents;
            }
        }
    }

    // Fix 2: tryLock with timeout and jittered back-off.
    static boolean transferWithTimeout(Account from, Account to, long cents) throws InterruptedException {
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(1);
        while (System.nanoTime() < deadline) {
            if (from.lock.tryLock(50, TimeUnit.MILLISECONDS)) {
                try {
                    if (to.lock.tryLock(50, TimeUnit.MILLISECONDS)) {
                        try {
                            from.balanceCents -= cents;
                            to.balanceCents   += cents;
                            return true;
                        } finally { to.lock.unlock(); }
                    }
                } finally { from.lock.unlock(); }
            }
            Thread.sleep(ThreadLocalRandom.current().nextInt(1, 20));   // jitter avoids livelock
        }
        return false;
    }
}
```

The pool trap and its fix:

```java
var pool = Executors.newFixedThreadPool(2);
// BROKEN: each outer task blocks a worker waiting on an inner task in the same pool.
Future<Integer> outer = pool.submit(() -> pool.submit(() -> 42).get());

// FIX: compose instead of blocking, or run inner work on a different executor.
CompletableFuture<Integer> ok = CompletableFuture
    .supplyAsync(() -> 21, pool)
    .thenApplyAsync(x -> x * 2, pool);
```

## Coming from Rails

- Ruby raises `fatal: No live threads left. Deadlock?` when *every* thread is blocked. Java never does; a deadlocked group of threads just sits there while other threads keep running.
- The deadlocks you met in Rails were probably **database** deadlocks: two transactions updating rows in opposite orders. Postgres detects those and aborts one (`PG::TRDeadlockDetected`). The JVM does not abort anything. The fix is the same, though: consistent ordering (for example, `ORDER BY id` before `FOR UPDATE`).
- `Mutex#lock` in Ruby has no timeout; `Mutex#try_lock` is the non-blocking version of Java's `tryLock()`.

## Gotchas

- **Locking in argument order.** `transfer(a, b)` and `transfer(b, a)` running together deadlock. Fix: order by a stable key like id.
- **Calling foreign code while holding a lock** (listeners, callbacks, a `compute` lambda). You don't know what it locks. Fix: copy what you need, release, then call out.
- **`future.get()` inside a pool task on the same pool.** Fix: separate executors, or compose with `thenCompose`.
- **Back-off without jitter** turns a deadlock into a livelock. Fix: random sleep between retries.
- **Forgetting `unlock()` on an exception path.** The lock is never released. Fix: always `try { ... } finally { lock.unlock(); }`.

## Interview questions

- **What are the four conditions for deadlock?** Mutual exclusion, hold and wait, no preemption, circular wait. Breaking any one prevents deadlock.
- **How do you prevent deadlock in a bank transfer?** Acquire both account locks in a global order, usually by account id, so a cycle can't form. Or use `tryLock` with a timeout and retry.
- **How would you find a deadlock in production?** Take a thread dump with `jstack` or `jcmd Thread.print`. HotSpot prints "Found one Java-level deadlock" with the threads and locks in the cycle.
- **Deadlock vs livelock vs starvation?** Deadlock: all blocked forever. Livelock: threads keep running and reacting to each other but make no progress. Starvation: some threads progress, one never gets the resource.

## Try it

Write a `main` that starts two threads: one locks `a` then `b`, the other `b` then `a`, with `Thread.sleep(100)` between the two locks. Name them with `Thread.ofPlatform().name("t1")`. Run it; it hangs. In another terminal run `jps` to get the pid, then `jstack <pid>`. Scroll to the bottom: you should see `Found one Java-level deadlock` naming `t1` and `t2`. Now order the locks the same way in both threads and watch it finish.
