## The idea

A platform thread is a thin wrapper around an OS thread: about 1 MB of reserved stack, kernel scheduling, a few thousand per machine at most. A server that blocks one thread per request hits that ceiling long before the CPU is busy. The usual escape was asynchronous code (callbacks, reactive streams), which is hard to read and debug.

**Virtual threads** (final in Java 21, JEP 444) keep the simple blocking style and make threads cheap: a virtual thread is a Java object whose stack lives on the heap, and the JDK schedules millions of them onto a few OS threads. The *Modern Java* level introduces them; this level is how they work and where they bite.

## How it works inside

Virtual threads run on **carrier threads**: platform threads in a dedicated `ForkJoinPool`, by default one per CPU core.

```text
virtual threads:   V1  V2  V3  V4  V5 ... V100000   (heap objects)
                    \   |   /        |
                  mount / unmount    |
carrier threads:   C1   C2   C3   C4                (ForkJoinPool, ~#cores)
OS threads:        T1   T2   T3   T4
```

- **Mounting**: to run, a virtual thread is mounted on a free carrier. Its stack frames are copied from the heap onto the carrier.
- **Unmounting**: when the virtual thread blocks on something the JDK knows about (socket I/O, `Thread.sleep`, `BlockingQueue.take`, `ReentrantLock`, `Future.get`), the JDK saves its frames back to the heap and frees the carrier for another virtual thread. The blocking call returns later on possibly a different carrier.

So blocking a virtual thread costs a heap copy of a few frames, not an OS thread.

**Pinning** is when a virtual thread blocks but *can't* unmount, so its carrier is stuck. On **JDK 21** this happens in two cases:

1. Blocking **inside a `synchronized` block or method**, because the monitor is tied to the carrier's OS thread.
2. Blocking inside a **native method** or foreign function.

With four carriers and four virtual threads pinned in `synchronized` while waiting on I/O, the whole scheduler stalls. JDK 24 (JEP 491) removed the `synchronized` case; on JDK 21 you replace `synchronized` around blocking calls with `ReentrantLock`. Run with `-Djdk.tracePinnedThreads=full` on JDK 21 to print a stack trace whenever pinning blocks a carrier.

Some blocking operations, notably most file I/O and `Object.wait()`, don't unmount on JDK 21. The scheduler compensates by temporarily adding a carrier.

## Code you will write

```java
import java.net.URI;
import java.net.http.*;
import java.util.List;
import java.util.concurrent.*;
import java.util.concurrent.locks.ReentrantLock;

class PriceFetcher {
    private final HttpClient http = HttpClient.newHttpClient();
    private final Semaphore partnerLimit = new Semaphore(20);    // the partner allows 20 concurrent calls

    List<String> fetchAll(List<URI> uris) throws Exception {
        try (var exec = Executors.newVirtualThreadPerTaskExecutor()) {   // one new virtual thread per task
            List<Future<String>> fs = uris.stream()
                .map(u -> exec.submit(() -> fetch(u)))
                .toList();
            var out = new java.util.ArrayList<String>();
            for (var f : fs) out.add(f.get());
            return out;
        }                                                        // close() waits for all tasks
    }

    private String fetch(URI uri) throws Exception {
        partnerLimit.acquire();                                  // limit concurrency, not threads
        try {
            return http.send(HttpRequest.newBuilder(uri).build(),
                             HttpResponse.BodyHandlers.ofString()).body();
        } finally {
            partnerLimit.release();
        }
    }
}

class TokenCache {
    private final ReentrantLock lock = new ReentrantLock();      // not synchronized: avoids pinning on JDK 21
    private String token;

    String token() throws Exception {
        lock.lock();
        try {
            if (token == null) token = fetchTokenOverNetwork();  // blocking call under the lock
            return token;
        } finally { lock.unlock(); }
    }
}
```

In Spring Boot 3.2+, `spring.threads.virtual.enabled=true` runs request handling on virtual threads.

## Coming from Rails

- Puma runs a fixed number of threads (often 5) and MRI's GVL lets only one run Ruby code at a time. Virtual threads remove the thread-count ceiling and run on all cores.
- Ruby 3's **Fiber scheduler** (used by the `async` gem and Falcon) is the closest match: lightweight fibers that yield on I/O. Virtual threads do this inside the JDK, so existing blocking libraries (JDBC, `HttpClient`) work unchanged.
- Rails' `ActiveRecord` connection pool still caps database concurrency. The same is true in Java: 10,000 virtual threads still share, say, 20 JDBC connections.
- A Sidekiq `concurrency` setting limits threads. With virtual threads you limit the scarce resource directly, with a `Semaphore` or a connection pool.

## Gotchas

- **Pooling virtual threads.** A fixed pool of virtual threads brings back the limit you wanted to remove. Fix: a new virtual thread per task (`newVirtualThreadPerTaskExecutor`); limit concurrency with a `Semaphore`.
- **`synchronized` around blocking I/O on JDK 21.** It pins the carrier. Fix: `ReentrantLock`, and trace with `-Djdk.tracePinnedThreads=full`.
- **Heavy `ThreadLocal` use.** With a million threads, a per-thread cached object (a big buffer, a formatter) becomes a million objects. Fix: share immutable objects or pass context explicitly; `ScopedValue` is the future replacement (preview in 21).
- **CPU-bound work.** Virtual threads don't add cores. Ten thousand hashing tasks run no faster than on a pool sized to the CPU count. Fix: a platform pool or parallel stream for compute.
- **Unbounded fan-out against a fragile downstream.** Cheap threads make it easy to send 50,000 requests at once. Fix: a `Semaphore` or rate limiter per dependency.
- **Expecting a larger connection pool to come for free.** Threads stop being the bottleneck and the database becomes it. Fix: size the pool for the database, not the thread count.

## Interview questions

- **How does a virtual thread block without blocking an OS thread?** When it hits a JDK blocking point, its stack is saved to the heap and it unmounts from its carrier, which runs another virtual thread. It remounts when the operation completes.
- **What is pinning?** A virtual thread that blocks while it can't unmount, holding its carrier. On JDK 21 that happens inside `synchronized` or native code; use `ReentrantLock` around blocking calls.
- **Should you put virtual threads in a pool?** No. They are cheap to create and meant to be one per task. Pooling them only re-adds a concurrency cap; use a `Semaphore` if you need one.
- **When don't virtual threads help?** CPU-bound work, and workloads already limited by another resource like a small connection pool. They raise throughput only when threads spend most of their time waiting.

## Try it

```java
try (var exec = Executors.newVirtualThreadPerTaskExecutor()) {
    long t = System.currentTimeMillis();
    for (int i = 0; i < 100_000; i++) exec.submit(() -> { Thread.sleep(1000); return null; });
    exec.close();
    System.out.println((System.currentTimeMillis() - t) + " ms");
}
```

100,000 tasks that each sleep a second finish in a little over one second. Swap in `Executors.newFixedThreadPool(200)` and it takes about 500 seconds (stop it early).
