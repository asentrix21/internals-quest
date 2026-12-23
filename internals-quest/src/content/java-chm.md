## The idea

`ConcurrentHashMap` (CHM) is the map you share between threads. The *HashMap* level covers buckets, hashing and tree bins; CHM uses the same table layout. What it adds is a way for many threads to read and write at once **without one big lock**, plus atomic per-key operations like `compute` and `merge`.

The older options were `Hashtable` and `Collections.synchronizedMap`, which lock the whole map on every call. Under load every thread queues on that one lock. CHM lets reads run with no lock at all and lets writes to different buckets proceed in parallel.

## How it works inside

Since Java 8, CHM is an array of bins (`volatile` reads via `VarHandle`/`Unsafe`), with no segments. A `put` goes like this:

```text
hash = spread(key.hashCode())       (high bits mixed in, sign bit cleared)
bin  = table[hash & (n - 1)]
├─ bin is empty     → CAS a new node into the slot. No lock.
├─ bin is MOVED     → a resize is running: help transfer, then retry
└─ bin has nodes    → synchronized (first node of the bin) {
                         walk the list or tree, replace or append
                      }
```

- **Empty bin: CAS.** Most inserts into a sparse table never lock.
- **Occupied bin: lock the head node.** Only that bin is locked, so writes to other bins continue. Contention is per bucket, not per map.
- **Reads take no lock.** `get` reads the bin with volatile semantics and walks it. Node `val` and `next` fields are `volatile`, so a reader sees a fully published node.
- **Resizing is cooperative.** The table is split into stripes; any thread that hits a `ForwardingNode` (hash `MOVED`) helps copy a stripe before retrying.

**Size** isn't one counter. That would become a hot spot. CHM uses the same trick as `LongAdder`: a `baseCount` plus an array of `CounterCell`s. `size()` sums them, so under concurrent writes it is an estimate. Use `mappingCount()` for a `long`.

**No null keys or values.** In a plain `HashMap`, `get(k) == null` is ambiguous but you can follow up with `containsKey(k)`. In a concurrent map, another thread can change the map between the two calls, so the ambiguity can't be resolved. Banning `null` makes `null` from `get` always mean "absent". It also lets CHM use `null` internally as "no value yet".

**compute / merge are atomic per key.** `compute`, `computeIfAbsent`, `computeIfPresent` and `merge` run your function while holding the bin's lock. No other writer to that bin can interleave. The cost: the function must be short, and it must not touch the map, because other keys in the same bin are blocked too.

**Iterators are weakly consistent.** They never throw `ConcurrentModificationException`. They reflect the map at some point at or after creation, may or may not show later changes, and never return an element twice.

## Code you will write

```java
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.LongAdder;

class EndpointMetrics {
    private final ConcurrentHashMap<String, LongAdder> hits = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Long> bytes = new ConcurrentHashMap<>();

    void record(String path, long size) {
        hits.computeIfAbsent(path, p -> new LongAdder()).increment();   // create once, then lock-free adds
        bytes.merge(path, size, Long::sum);                             // atomic read-add-write per key
    }
}

class SessionCache {
    private final ConcurrentHashMap<String, Session> sessions = new ConcurrentHashMap<>();

    // BUG: two threads can both see "absent" and both create a session.
    Session getBroken(String id) {
        if (!sessions.containsKey(id)) sessions.put(id, Session.create(id));
        return sessions.get(id);
    }

    // FIX: one atomic call. Session.create runs at most once per id.
    Session get(String id) {
        return sessions.computeIfAbsent(id, Session::create);
    }
}
```

Each call on CHM is thread-safe. A **sequence** of calls is not. Every check-then-act (`containsKey` then `put`, `get` then `put(v + 1)`) needs a single atomic method instead: `putIfAbsent`, `computeIfAbsent`, `merge`, `replace(k, old, new)`.

## Coming from Rails

- `Rails.cache.fetch(key) { ... }` is the same idea as `computeIfAbsent`, but most cache stores don't guarantee the block runs once under a race. CHM does, per key.
- Ruby's `Hash` allows `nil` keys and values; CHM throws `NullPointerException`. Use `Optional` or a sentinel record if "known absent" matters.
- `concurrent-ruby`'s `Concurrent::Map` is the Ruby port of CHM, with `compute_if_absent` and friends.
- Redis `INCRBY` is to a Rails counter what `merge(k, n, Long::sum)` is to an in-process one: one atomic server-side step, not read-then-write.

## Gotchas

- **Check-then-act.** `if (!map.containsKey(k)) map.put(k, v)` races. Fix: `putIfAbsent` or `computeIfAbsent`.
- **`get` then `put` to increment.** `map.put(k, map.get(k) + 1)` loses updates. Fix: `merge(k, 1, Integer::sum)`.
- **Slow work inside `computeIfAbsent`.** An HTTP call in the function holds the bin lock and blocks other keys in that bin. Fix: store a `CompletableFuture` and do the work outside the lock.
- **Modifying the map inside `compute`.** Recursive updates can throw `IllegalStateException("Recursive update")` or deadlock. Fix: never touch the same map from the mapping function.
- **Trusting `size()` for decisions.** It is approximate under concurrent writes. Fix: use it only for monitoring.
- **Putting `null`.** Throws `NullPointerException`. Fix: skip the entry or store a sentinel.

## Interview questions

- **How does ConcurrentHashMap achieve concurrency in Java 8+?** CAS to insert into an empty bin, `synchronized` on the bin's first node otherwise, lock-free volatile reads, and cooperative resizing. Contention is per bin.
- **Why doesn't CHM allow null keys or values?** In a concurrent map you can't follow `get` returning `null` with `containsKey` reliably, so `null` must mean only "absent".
- **Is `map.containsKey(k)` followed by `map.put(k, v)` safe on CHM?** No. Each call is atomic but the pair isn't; use `putIfAbsent` or `computeIfAbsent`.
- **What does weakly consistent iteration mean?** No `ConcurrentModificationException`; each element is returned at most once; changes made during iteration may or may not appear.
- **How is size() computed?** By summing a base count and striped counter cells, like `LongAdder`, so it's an estimate while writers are active.

## Try it

```java
import java.util.concurrent.*;
var map = new ConcurrentHashMap<String, Integer>(Map.of("a", 1, "b", 2, "c", 3));
for (var k : map.keySet()) map.put(k.toUpperCase(), 0);   // modify during iteration
System.out.println(map.size());
try { map.put("x", null); } catch (NullPointerException e) { System.out.println("NPE"); }
```

It prints `6`, with no `ConcurrentModificationException`: the loop may or may not visit the new uppercase keys, but re-putting `"A"` changes nothing. Try the same loop with a `HashMap` and it throws. The `null` put prints `NPE`.
