## The idea

Creating a platform thread costs about a megabyte of stack reservation and a system call. Creating one per request falls over under load. A **thread pool** keeps a set of worker threads alive and feeds them tasks from a queue. `ExecutorService` is the interface; `ThreadPoolExecutor` is the class doing the work behind almost every factory in `Executors`.

The pool separates **what** to run (a `Runnable` or `Callable`) from **how** it runs (how many threads, what happens when they are all busy). Getting the "how" wrong is the source of most production incidents with pools.

## How it works inside

`ThreadPoolExecutor` has seven constructor parameters:

```java
new ThreadPoolExecutor(
    corePoolSize, maximumPoolSize, keepAliveTime, unit,
    workQueue, threadFactory, rejectedExecutionHandler);
```

When you call `execute(task)`, it follows this order:

```text
running threads < core?        → start a new thread with this task
else queue.offer(task) works?  → task waits in the queue
else running threads < max?    → start a non-core thread
else                           → RejectedExecutionHandler
```

The surprise is step two. Threads above `corePoolSize` are only created when the **queue is full**. With an unbounded `LinkedBlockingQueue`, the queue is never full, so `maximumPoolSize` is ignored and the pool never grows past core.

That is exactly what `Executors.newFixedThreadPool(n)` builds: core = max = n, with an **unbounded** `LinkedBlockingQueue`. Under a traffic spike the queue grows without limit, latency climbs, and eventually the heap fills with waiting tasks. `newCachedThreadPool` is the opposite risk: a `SynchronousQueue` (no capacity) and max = `Integer.MAX_VALUE`, so a spike creates thousands of threads.

**Queue choices**:

| Queue | Behaviour |
|---|---|
| `ArrayBlockingQueue(n)` | bounded; the usual production choice |
| `LinkedBlockingQueue()` | unbounded unless you pass a capacity |
| `SynchronousQueue` | hands off directly; no buffering |
| `PriorityBlockingQueue` | unbounded, ordered by priority |

**Rejection policies** when queue and threads are both full:

- `AbortPolicy` (default): throw `RejectedExecutionException`.
- `CallerRunsPolicy`: the submitting thread runs the task itself, which slows the producer down. Natural backpressure.
- `DiscardPolicy` / `DiscardOldestPolicy`: drop silently. Rarely what you want.

**Sizing**: for CPU-bound work, about `Runtime.getRuntime().availableProcessors()` threads; more only adds context switching. For blocking I/O, use more: threads ≈ cores × (1 + wait time / compute time). A task that waits 90 ms on a database for every 10 ms of CPU wants about 10 threads per core. On Java 21, consider virtual threads for I/O instead (see the *Virtual threads* level).

## Code you will write

```java
import java.util.concurrent.*;

class ReportService implements AutoCloseable {
    private final ThreadPoolExecutor pool = new ThreadPoolExecutor(
        8, 16, 30, TimeUnit.SECONDS,
        new ArrayBlockingQueue<>(500),                          // bounded: a spike can't eat the heap
        Thread.ofPlatform().name("report-", 0).factory(),        // named threads read well in thread dumps
        new ThreadPoolExecutor.CallerRunsPolicy());             // backpressure instead of dropping

    Future<Report> generate(long userId) {
        return pool.submit(() -> buildReport(userId));           // Callable: result or exception in the Future
    }

    @Override public void close() throws InterruptedException {
        pool.shutdown();                                         // no new tasks; queued ones still run
        if (!pool.awaitTermination(30, TimeUnit.SECONDS)) {
            pool.shutdownNow();                                  // interrupt workers, return queued tasks
        }
    }
}
```

Exceptions behave differently for `execute` and `submit`:

```java
pool.execute(() -> { throw new IllegalStateException("boom"); });
// Worker thread dies; the uncaught exception handler prints a stack trace.

Future<?> f = pool.submit(() -> { throw new IllegalStateException("boom"); });
// Nothing is printed. The exception is stored in the Future.
f.get();   // throws ExecutionException wrapping IllegalStateException
```

If nobody calls `get()`, the failure vanishes. Either call `get()`, wrap the task body in try/catch with logging, or use `CompletableFuture` with an `exceptionally` stage.

## Coming from Rails

- Sidekiq is the nearest equivalent: a queue plus a fixed number of worker threads (`concurrency: 10`). But Sidekiq's queue lives in Redis and survives restarts; a `ThreadPoolExecutor` queue is in memory and is lost on shutdown.
- Puma's `threads 5, 5` is a fixed thread pool for requests. Tomcat in Spring does the same with `server.tomcat.threads.max`.
- `ActiveJob` with the `:async` adapter runs jobs on an in-process `concurrent-ruby` thread pool, which is a direct port of Java's executor design.
- Rails rarely makes you choose a rejection policy because Redis absorbs the backlog. In Java you choose what happens when the pool is full.

## Gotchas

- **`newFixedThreadPool` under a spike.** The unbounded queue grows until the heap runs out. Fix: build a `ThreadPoolExecutor` with a bounded queue and a rejection policy.
- **Expecting `maximumPoolSize` to kick in.** With an unbounded queue it never does. Fix: bounded queue, or set core equal to the size you want.
- **Lost exceptions from `submit`.** Fix: always handle the `Future`, or catch and log inside the task.
- **Forgetting `shutdown()`.** Non-daemon worker threads keep the JVM alive after `main` returns. Fix: `shutdown()` in a `finally` or use try-with-resources (`ExecutorService` is `AutoCloseable` since Java 19).
- **One pool for everything.** A slow downstream call fills the shared pool and blocks unrelated work. Fix: separate pools (bulkheads) per dependency.
- **`ThreadLocal` leaks.** Pooled threads live forever, so values set and never removed carry over to the next task. Fix: `remove()` in a `finally`.

## Interview questions

- **Walk through what happens when you submit a task to a ThreadPoolExecutor.** Start a core thread if below core; else enqueue; if the queue is full, start a thread up to max; else reject.
- **Why is `Executors.newFixedThreadPool` risky in production?** Its `LinkedBlockingQueue` is unbounded, so under overload tasks pile up in memory and latency grows without any signal until an `OutOfMemoryError`.
- **How do you size a pool?** CPU-bound: about the core count. I/O-bound: cores × (1 + wait/compute), then measure. Put a bound on the queue either way.
- **What is the difference between `shutdown` and `shutdownNow`?** `shutdown` stops accepting tasks and lets queued ones finish. `shutdownNow` interrupts running tasks and returns the queued ones without running them.

## Try it

```java
var pool = new ThreadPoolExecutor(1, 4, 1, TimeUnit.SECONDS, new LinkedBlockingQueue<>());
for (int i = 0; i < 10; i++) pool.execute(() -> { try { Thread.sleep(1000); } catch (InterruptedException e) {} });
System.out.println(pool.getPoolSize() + " threads, " + pool.getQueue().size() + " queued");
pool.shutdownNow();
```

It prints `1 threads, 9 queued`: max is 4, but the unbounded queue never fills. Change the queue to `new ArrayBlockingQueue<>(2)` and run it again: you get `RejectedExecutionException` after 4 threads and 2 queued tasks.
