## The idea

A plain `Future` has one useful method: `get()`, which blocks. You can't say "when this finishes, do that" without parking a thread to wait. `CompletableFuture` (Java 8) is a promise you can **compose**: attach callbacks, chain dependent async calls, combine independent ones, and recover from errors, all without blocking until the very end.

Typical backend use: a request needs a user, their orders and a price quote from three services. Fire the independent calls at once, combine the results, and respond when the slowest one returns instead of after the sum of all three.

## How it works inside

A `CompletableFuture` holds a result slot (value or exception) and a **stack of dependent actions**. Each `thenApply`, `thenCompose` and so on creates a new future and pushes a completion node onto the source's stack. When the source completes, it pops and fires those nodes, each of which completes its own future and triggers the next stage.

**Which thread runs a callback?** This is the part interviewers probe:

- A non-`Async` method (`thenApply`) runs the function **on whichever thread completes the source**. If the source is *already* complete when you attach the callback, it runs **immediately on the calling thread**.
- An `Async` method (`thenApplyAsync`) always hands the function to an executor: the one you pass, or the **common pool** if you pass none.

```text
supplyAsync(fetchUser)        ── runs on ForkJoinPool.commonPool
   .thenApply(toDto)          ── runs on the thread that finished fetchUser
   .thenApplyAsync(enrich, io)── runs on the io executor
   .thenAccept(send)          ── runs on the io thread that finished enrich
```

**The common pool** is `ForkJoinPool.commonPool()`, shared JVM-wide with parallel streams. Its size is `availableProcessors() - 1`. Blocking I/O there starves every other user of it. For I/O, pass your own executor.

**The core combinators**:

| Method | Use it when | Shape |
|---|---|---|
| `thenApply(f)` | transform the value | `T → U` |
| `thenCompose(f)` | next step is itself async | `T → CompletableFuture<U>` |
| `thenCombine(other, f)` | two independent results | `(T, U) → V` |
| `allOf(cfs...)` | wait for many | `CompletableFuture<Void>` |
| `anyOf(cfs...)` | first to finish | `CompletableFuture<Object>` |

`thenApply` vs `thenCompose` is `map` vs `flatMap`: if your function returns a future, `thenApply` gives you a `CompletableFuture<CompletableFuture<U>>`.

**Errors** travel down the chain. If a stage throws, every later `thenApply` is skipped and the dependent futures complete exceptionally with a `CompletionException` wrapping the cause. `exceptionally(ex -> fallback)` recovers. `handle((value, ex) -> ...)` runs on both paths. `whenComplete` observes without changing the result.

**Timeouts** (Java 9): `orTimeout(2, SECONDS)` fails the future with `TimeoutException`; `completeOnTimeout(fallback, 2, SECONDS)` completes it with a default. Neither cancels the underlying work; the task keeps running.

## Code you will write

```java
import java.util.concurrent.*;
import java.util.List;

record User(long id, String name) {}
record Order(long id, long cents) {}
record Quote(long cents) {}
record Page(User user, List<Order> orders, Quote quote) {}

class AccountPage {
    private final ExecutorService io = Executors.newVirtualThreadPerTaskExecutor();

    CompletableFuture<Page> load(long userId) {
        var user   = CompletableFuture.supplyAsync(() -> userClient.get(userId), io);
        var orders = CompletableFuture.supplyAsync(() -> orderClient.forUser(userId), io)
                         .completeOnTimeout(List.of(), 800, TimeUnit.MILLISECONDS);   // degrade, don't fail
        var quote  = user.thenCompose(u -> pricing.quoteAsync(u))                    // depends on user
                         .exceptionally(ex -> new Quote(0));

        return CompletableFuture.allOf(user, orders, quote)
            .thenApply(ignored -> new Page(user.join(), orders.join(), quote.join()))  // all done: join won't block
            .orTimeout(2, TimeUnit.SECONDS);
    }
}
```

`allOf` returns `CompletableFuture<Void>`, so you read the values with `join()` inside the next stage. They are all complete there, so `join()` returns at once.

`join()` vs `get()`: both block. `get()` throws checked `ExecutionException` and `InterruptedException`; `join()` throws unchecked `CompletionException`, which fits lambdas better.

## Coming from Rails

- Rails has no built-in promise type. The closest is `concurrent-ruby`'s `Concurrent::Promises.future { ... }.then { ... }`, which follows the same design. `load_async` in Rails 7 starts a query in the background; reading the relation blocks, like calling `join()`.
- JavaScript's `Promise` is the better mental model: `thenApply` ≈ `.then(x => value)`, `thenCompose` ≈ `.then(x => promise)`, `allOf` ≈ `Promise.all`, `exceptionally` ≈ `.catch`.
- `rescue` wraps one block. `exceptionally` sits in the chain and catches anything thrown by any earlier stage.
- A Ruby block passed to `Thread.new` runs on that thread. In `CompletableFuture`, the thread depends on timing unless you use an `Async` variant with an executor.

## Gotchas

- **Blocking I/O on the common pool.** Every `supplyAsync` without an executor shares a few threads with parallel streams. Fix: always pass an executor for I/O.
- **`thenApply` with an async function** gives a nested future. Fix: `thenCompose`.
- **Swallowed failures.** A chain ending in `thenAccept` that nobody joins drops exceptions silently. Fix: end with `whenComplete` or `exceptionally` that logs.
- **Calling `join()` inside a stage on a pool thread** that waits for another task on the same pool. With a small pool this deadlocks. Fix: compose with `thenCompose`/`thenCombine` instead of blocking.
- **Expecting `orTimeout` to stop the work.** It only completes the future. Fix: make the client call itself time out (HTTP client timeout, JDBC query timeout).
- **Unwrapping errors.** In `exceptionally`, the exception is often a `CompletionException`. Fix: check `ex.getCause()`.

## Interview questions

- **What is the difference between thenApply and thenCompose?** `thenApply` maps the value with a plain function. `thenCompose` takes a function that returns another `CompletableFuture` and flattens it, like `flatMap`.
- **Which thread runs a thenApply callback?** The thread that completes the source future, or the caller's thread if the source is already complete. Use `thenApplyAsync` with an executor to control it.
- **Why not use the common pool for HTTP calls?** It is small (cores minus one) and shared JVM-wide, so blocking calls starve parallel streams and other async work.
- **How do you run three calls in parallel and fail fast with a timeout?** Start each with `supplyAsync(..., executor)`, combine with `allOf` or `thenCombine`, and add `orTimeout` to the combined future.

## Try it

```java
var cf = CompletableFuture.supplyAsync(() -> Thread.currentThread().getName());
Thread.sleep(200);
System.out.println(cf.join());
cf.thenApply(x -> Thread.currentThread().getName()).thenAccept(System.out::println);
```

The first line shows a `ForkJoinPool.commonPool-worker-...` thread. The second prints `main`: `cf` was already complete, so `thenApply` ran on the caller's thread.
