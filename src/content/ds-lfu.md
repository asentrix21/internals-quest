## The idea

An **LFU** (least frequently used) cache evicts the key with the **fewest accesses**. When several keys tie on count, it evicts the **least recently used** of them. The challenge is doing both `get` and `put` in O(1), with no heap and no scan.

The design is three maps and one integer:

- `values`: key → value.
- `freq`: key → how many times it has been used.
- `buckets`: count → the keys with that count, in a `LinkedHashSet` so iteration starts with the **oldest** key.
- `minFreq`: the smallest count that currently has any keys.

```text
capacity 3, after put(A) put(B) put(C) get(A) get(A) get(B)

freq:     A=3  B=2  C=1
buckets:  1 → [C]
          2 → [B]
          3 → [A]
minFreq = 1          → next eviction: first key in buckets[1] = C
```

Every access **moves a key up one bucket**: remove it from `buckets[f]`, add it to the end of `buckets[f + 1]`. Adding to the end of a `LinkedHashSet` keeps recency order within a bucket for free.

`minFreq` never needs a search. It changes in only two ways:

1. When a key in the `minFreq` bucket is used and that bucket becomes empty, the key moved to `minFreq + 1`, so `minFreq++`.
2. When a new key is inserted, its count is 1, so `minFreq = 1`.

LFU keeps hot keys even if a burst of one-off keys passes through, which LRU would let wipe the cache. Its weakness is the reverse: a key that was popular last week keeps a high count and lingers. Production caches such as Caffeine use **W-TinyLFU**, which estimates frequency with a small sketch and decays old counts.

## Spot it in a problem

- "Evict the least frequently used", "ties broken by least recently used".
- "O(1) get and put" plus a usage count.
- "Increment or decrement a key's count and return any max or min key in O(1)": the same idea of buckets by count.
- A scan of many one-off keys should not flush the popular ones: LFU or a frequency-aware policy over plain LRU.

## The template

```java
// Frequency buckets: each count maps to its keys, oldest first.
Map<Integer, Integer> freq = new HashMap<>();
Map<Integer, LinkedHashSet<Integer>> buckets = new HashMap<>();
int minFreq = 0;

void touch(int key) {                         // the key was used once more
    int f = freq.get(key);
    freq.put(key, f + 1);
    buckets.get(f).remove(key);
    if (f == minFreq && buckets.get(f).isEmpty()) minFreq++;
    buckets.computeIfAbsent(f + 1, x -> new LinkedHashSet<>()).add(key);
}

int victim() {                                // least frequent, then least recent
    return buckets.get(minFreq).iterator().next();
}
```

## Worked example

**LFU Cache.** Implement `get(key)`, which returns the value or -1, and `put(key, value)`, which inserts or updates and evicts the LFU key (LRU among ties) when the cache is full. Both in O(1) average time.

Reasoning:

1. `get`: if the key is missing return -1, otherwise `touch` it and return the value.
2. `put` on an existing key: update the value and `touch` it. An update counts as a use.
3. `put` on a new key when full: evict `victim()` from all three maps, then insert.
4. Insert: value, count 1, add to `buckets[1]`, set `minFreq = 1`.
5. Capacity 0 must be handled first, or eviction looks in an empty structure.

```java
class LFUCache {
    private final int capacity;
    private final Map<Integer, Integer> values = new HashMap<>();
    private final Map<Integer, Integer> freq = new HashMap<>();
    private final Map<Integer, LinkedHashSet<Integer>> buckets = new HashMap<>();
    private int minFreq = 0;

    public LFUCache(int capacity) { this.capacity = capacity; }

    public int get(int key) {
        if (!values.containsKey(key)) return -1;
        touch(key);
        return values.get(key);
    }

    public void put(int key, int value) {
        if (capacity == 0) return;
        if (values.containsKey(key)) {
            values.put(key, value);
            touch(key);
            return;
        }
        if (values.size() == capacity) {
            int victim = buckets.get(minFreq).iterator().next();
            buckets.get(minFreq).remove(victim);
            values.remove(victim);
            freq.remove(victim);
        }
        values.put(key, value);
        freq.put(key, 1);
        buckets.computeIfAbsent(1, x -> new LinkedHashSet<>()).add(key);
        minFreq = 1;
    }

    private void touch(int key) {
        int f = freq.get(key);
        freq.put(key, f + 1);
        buckets.get(f).remove(key);
        if (f == minFreq && buckets.get(f).isEmpty()) minFreq++;
        buckets.computeIfAbsent(f + 1, x -> new LinkedHashSet<>()).add(key);
    }
}
```

## Complexity

| Operation | LFU with buckets | LFU with a heap of (count, time) |
|---|---|---|
| `get` | O(1) | O(log n) |
| `put` | O(1) | O(log n) |
| Space | O(capacity) | O(capacity) |

- Every step is a hash map or `LinkedHashSet` operation, each O(1) on average.
- `minFreq` is updated in O(1), so finding the victim never scans.

## Common mistakes

- Using `HashSet` for the buckets. The tie-break is then arbitrary instead of least recently used.
- Forgetting `minFreq = 1` on insert. `minFreq` then points at a stale or missing bucket, so eviction removes a popular key or throws.
- Not incrementing `minFreq` when its bucket empties. `iterator().next()` on the empty set throws `NoSuchElementException`.
- Forgetting that `put` on an existing key is also a use and must call `touch`.
- Evicting from `values` but not from `freq`, so a re-inserted key starts with its old count.
- No guard for capacity 0.

## Interview tips

- Start by saying why LRU's design is not enough: one list orders by recency, but LFU needs order by count and then by recency.
- Draw the buckets before coding. The `minFreq` rules are clear from a picture.
- Mention the trade-off: LFU resists scans, but stale popular keys linger without aging.
- If asked about real systems: Caffeine (W-TinyLFU) in Java, and Redis's `allkeys-lfu` policy with a decaying counter.

## Practise it

Find it in the Problems tab:

- **LRU Cache**: do it first; LFU extends the same map-plus-ordering idea.

Not in the tracker list, on LeetCode:

- **LFU Cache**: the worked example.
- **All O'one Data Structure**: buckets by count with O(1) increment, decrement, max and min.
