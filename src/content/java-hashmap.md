## Why it exists

You have a million payments and you want the one with ID `pay_8f31`. Scanning a list checks up to a million items: **O(n)**. A sorted array with binary search gets you to about 20 comparisons: **O(log n)**. A hash map gets you there in **about one step, O(1)**, no matter how big it grows.

The trick: turn the key into a number, and use that number as an **array index**. Arrays are the one structure where "jump to position i" is instant.

## The idea in one picture

A `HashMap` is an array of **buckets**. Each bucket holds the entries whose keys map to that index.

```text
table (capacity 8)
 [0] → ("Aa", 1) → ("BB", 2)    ← collision: same bucket, told apart by equals()
 [1]
 [2] → ("invoice-42", …)
 [3]
 [4] → ("user-7", …)
 [5]
 [6] → ("pay_8f31", …)
 [7]
```

## How `put` works, step by step

Take `map.put("invoice-42", payment)`:

1. **Hash the key.** Call `"invoice-42".hashCode()`, which gives a 32-bit int, possibly negative.
2. **Spread the bits.** HashMap computes `h ^ (h >>> 16)`, mixing the high bits into the low bits. Small tables only look at the low bits, so without this, keys that differ only in their high bits would all collide.
3. **Pick the bucket.** `index = hash & (capacity - 1)`. With capacity 8 that keeps the lowest 3 bits, a number from 0 to 7.
4. **Walk the bucket.** For each entry already there, check `entry.hash == hash && entry.key.equals(key)`.
   - Found it: **replace the value** and return the old one.
   - Not found: **append a new entry**.
5. **Grow if needed.** If `size > capacity × 0.75`, double the table (see *Resizing* below).

`get` is the same walk without the insert. The hash picks the bucket; `equals` finds the exact key inside it.

## Build one yourself

This is the whole idea in about 40 lines: separate chaining, power-of-two capacity, and resizing.

```java
import java.util.Objects;

class MiniHashMap<K, V> {
    private static final float LOAD_FACTOR = 0.75f;

    private static class Node<K, V> {
        final int hash;
        final K key;
        V value;
        Node<K, V> next;
        Node(int hash, K key, V value, Node<K, V> next) {
            this.hash = hash; this.key = key; this.value = value; this.next = next;
        }
    }

    private Node<K, V>[] table = newTable(16);
    private int size;

    @SuppressWarnings("unchecked")
    private static <K, V> Node<K, V>[] newTable(int n) {
        return (Node<K, V>[]) new Node[n];
    }

    private static int hash(Object key) {
        int h = (key == null) ? 0 : key.hashCode();
        return h ^ (h >>> 16);                 // spread high bits into low bits
    }

    public V get(K key) {
        int h = hash(key);
        for (Node<K, V> n = table[h & (table.length - 1)]; n != null; n = n.next) {
            if (n.hash == h && Objects.equals(n.key, key)) return n.value;
        }
        return null;
    }

    public V put(K key, V value) {
        int h = hash(key);
        int i = h & (table.length - 1);
        for (Node<K, V> n = table[i]; n != null; n = n.next) {
            if (n.hash == h && Objects.equals(n.key, key)) {
                V old = n.value;
                n.value = value;                // same key: replace
                return old;
            }
        }
        table[i] = new Node<>(h, key, value, table[i]);
        if (++size > table.length * LOAD_FACTOR) resize();
        return null;
    }

    private void resize() {
        Node<K, V>[] old = table;
        table = newTable(old.length * 2);
        for (Node<K, V> head : old) {
            for (Node<K, V> n = head; n != null; ) {
                Node<K, V> next = n.next;
                int i = n.hash & (table.length - 1);   // recompute with the new mask
                n.next = table[i];
                table[i] = n;
                n = next;
            }
        }
    }
}
```

Notice we store each entry's `hash`. Comparing two ints first is much cheaper than calling `equals`, and resizing never has to call `hashCode()` again.

## Resizing

The **load factor** (0.75) is the trade-off between memory and speed. Fuller tables mean longer bucket chains; emptier tables waste memory.

- Default capacity is **16**, so the threshold is **12**. The **13th** entry triggers a resize to 32.
- Every resize is O(n): every entry is moved. It's rare enough that `put` is still **amortised O(1)**.
- **Why powers of two?** `hash & (capacity - 1)` is a single CPU instruction, while `hash % capacity` is a much slower division. It also makes resizing neat: when the table doubles, each entry either **stays at index `i`** or moves to **`i + oldCapacity`**, depending on one extra bit of its hash. The real JDK splits each bucket into those two lists without recomputing anything.
- If you know the size up front, presize: `HashMap.newHashMap(10_000)` (Java 19+). Careful: `new HashMap<>(10_000)` sets the *capacity*, so it still resizes at 7,500 entries.

## Collisions and tree bins

Two different keys can land in the same bucket: different hashes that share low bits, or the exact same `hashCode()`. `"Aa"` and `"BB"` are a classic pair; both hash to **2112**.

Since **Java 8**, when one bucket reaches **8 entries** (and the table has at least **64** buckets), that bucket turns from a linked list into a **red-black tree**. Worst-case lookup drops from O(n) to **O(log n)**. Below 64 buckets, HashMap resizes instead, since spreading entries out is the better fix.

This matters for security: an attacker who sends thousands of colliding keys (say, as JSON field names) used to be able to turn every lookup into a full scan, a **hash-flooding** denial of service. Tree bins blunt that.

## The equals / hashCode contract

HashMap only works if your key class keeps this promise:

> If `a.equals(b)`, then `a.hashCode() == b.hashCode()`.

Break it and things fail silently:

- **Override `equals` but not `hashCode`:** two "equal" keys usually land in different buckets. `get` returns `null` and the map holds duplicates.
- **Mutate a key after inserting it:** if the change affects `hashCode()`, the entry is stranded in its old bucket. You can't find it, and you can't remove it.

Good keys are **immutable**: `String`, `Long`, enums, and **records** (which generate a correct `equals` and `hashCode` for you). `String` even caches its hash after the first call.

## Cost at a glance

| Operation | Average | Worst case |
|---|---|---|
| `get` / `put` / `remove` / `containsKey` | O(1) | O(log n) with tree bins |
| Resize | O(n), rarely | |
| Iterate all entries | O(capacity + size) | |

## Which map should I use?

| Class | Ordering | Thread-safe | Use it when |
|---|---|---|---|
| `HashMap` | none | no | default choice |
| `LinkedHashMap` | insertion (or access) order | no | predictable order, LRU caches |
| `TreeMap` | sorted by key | no | ranges, floor/ceiling lookups |
| `ConcurrentHashMap` | none | yes | shared between threads |

## Pitfalls in production

- **Sharing a HashMap between threads.** Concurrent `put`s can lose entries or corrupt the table. (In Java 7, a concurrent resize could even create a cycle and hang `get` forever at 100% CPU.) Use `ConcurrentHashMap`, or don't share.
- **`map.get(k) == null` is ambiguous.** It could mean "absent" or "present with a null value". Use `containsKey`, or avoid null values.
- **Check-then-put races.** `if (!map.containsKey(k)) map.put(k, v)` isn't atomic even on a `ConcurrentHashMap`. Use `putIfAbsent`, `computeIfAbsent` or `merge`.
- **A bad `hashCode()`** (say, `return 1;`) still works, but turns your O(1) map into one long chain.

## Interview questions

- **Two keys have the same hashCode. What happens?** Same bucket. HashMap compares them with `equals` and keeps both if they're not equal.
- **Why override hashCode when you override equals?** Lookups pick the bucket by hash before calling `equals`. Equal objects with different hashes are never compared.
- **Why is the capacity a power of two?** Fast bit-mask indexing, and resizing that splits each bucket into exactly two.
- **What changed in Java 8?** Tree bins for big buckets, tail insertion, and the lo/hi split on resize.
- **Is HashMap thread-safe? What do you use instead?** No. Use `ConcurrentHashMap`, which allows no null keys or values and has atomic `compute`/`merge`.
- **Why is String a good key?** It's immutable, its `hashCode` is cached, and its `equals` is well defined.

## Try it in jshell

Open a terminal, run `jshell`, and paste these one at a time:

```java
"Aa".hashCode()                     // 2112
"BB".hashCode()                     // 2112: a real collision

record BadKey(int id) {
    @Override public int hashCode() { return 1; }  // every key collides
}

var bad = new HashMap<BadKey, Integer>();
for (int i = 0; i < 10_000; i++) bad.put(new BadKey(i), i);

long t = System.nanoTime();
for (int i = 0; i < 10_000; i++) bad.get(new BadKey(i));
System.out.println((System.nanoTime() - t) / 1_000_000 + " ms");
```

Then delete the `hashCode` override, run it again, and compare the times. With every key in one bucket, each lookup has to search all 10,000 entries. The bucket does become a tree, but when every hash is identical and the keys aren't `Comparable`, the tree can't tell which way to go, so it still searches everything. A good `hashCode()` matters more than any clever fallback.

## Coming from Rails

Ruby's `Hash` is also a hash table, built on the same `eql?` + `hash` contract you implement for custom keys. Two differences: Ruby hashes **keep insertion order** (Java's equivalent is `LinkedHashMap`), and since Ruby 2.4 they use **open addressing** instead of chaining.

## Go deeper

- [OpenJDK `HashMap.java` source](https://github.com/openjdk/jdk/blob/master/src/java.base/share/classes/java/util/HashMap.java): the "Implementation notes" comment near the top is very readable.
