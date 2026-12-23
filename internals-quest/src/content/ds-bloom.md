## The idea

A **Bloom filter** answers "have I seen this item?" using a few bits per item instead of storing the items. It can say **"definitely not"** or **"probably yes"**. It never says "no" for something you added.

It is an array of `m` bits, all 0 at the start, plus `k` hash functions.

- **Add**: hash the item `k` ways and set those `k` bits to 1.
- **Query**: hash the same `k` ways. If any bit is 0, the item was never added. If all are 1, it was probably added, or other items happened to set those bits.

```text
m = 16 bits, k = 3

add "cat"  → bits 2, 7, 11
add "dog"  → bits 4, 7, 13

 0 0 1 0 1 0 0 1 0 0 0 1 0 1 0 0
     ^   ^     ^       ^   ^

query "cow" → bits 2, 4, 13 → all 1 → "probably yes"   (false positive)
query "fox" → bits 3, 7, 11 → bit 3 is 0 → "definitely not"
```

**No false negatives**, because adding only sets bits and nothing clears them. **False positives** grow as the array fills up. That is also why a plain Bloom filter cannot delete: clearing a bit might erase evidence of another item. A **counting Bloom filter** stores small counters instead of bits to allow deletes.

**Sizing intuition.** For `n` items and a target false-positive rate `p`:

- Bits needed: `m ≈ -n · ln p / (ln 2)²`. For 1% that is about **9.6 bits per item**; each extra ~4.8 bits per item cuts the rate by 10×.
- Best number of hashes: `k ≈ (m / n) · ln 2`. At 9.6 bits per item, about **7**.
- False-positive rate: `p ≈ (1 - e^(-kn/m))^k`. Too few hashes give weak evidence; too many fill the array faster.

You do not need `k` independent hash functions. **Double hashing**, `h1 + i·h2` for `i = 0..k-1`, works as well in practice. Guava's `BloomFilter` does this with a 128-bit Murmur3 hash.

Where they are used:

- **LSM-tree databases** (Cassandra, RocksDB, HBase) keep a filter per SSTable file, so a read skips files that cannot contain the key and avoids disk reads.
- **Caches and CDNs** avoid caching "one-hit wonders": only cache an object the second time it is requested.
- **Web crawlers** skip URLs they have already fetched.

## Spot it in a problem

- "Billions of items", "fits in memory", "a small error rate is acceptable".
- An expensive lookup (disk, network) that usually misses: check a filter first.
- "Have we seen this before?" where an occasional wrong "yes" only costs a little.
- Not a Bloom filter: exact answers, deletes, or counting. Those need a `HashSet`, a counting filter, or a count-min sketch. "How many distinct?" is HyperLogLog.

## The template

```java
class BloomFilter {
    private final BitSet bits;
    private final int m, k;

    BloomFilter(int m, int k) {
        this.bits = new BitSet(m);
        this.m = m;
        this.k = k;
    }

    void add(String item) {
        int h1 = item.hashCode(), h2 = second(h1);
        for (int i = 0; i < k; i++) bits.set(index(h1, h2, i));
    }

    boolean mightContain(String item) {
        int h1 = item.hashCode(), h2 = second(h1);
        for (int i = 0; i < k; i++) {
            if (!bits.get(index(h1, h2, i))) return false;   // definitely absent
        }
        return true;                                          // probably present
    }

    private int index(int h1, int h2, int i) {
        return Math.floorMod(h1 + i * h2, m);                 // never negative
    }

    private static int second(int h) {                        // a different mix of the bits
        h ^= h >>> 16;
        h *= 0x85ebca6b;
        h ^= h >>> 13;
        return h | 1;                                         // odd, so never 0
    }
}
```

## Worked example

**Crawler deduplication.** A crawler will see about 10 million URLs. It must skip URLs it already fetched, and missing about 1% of new pages is acceptable. A `HashSet<String>` of 10 million URLs would take around a gigabyte.

Reasoning:

1. A false positive means "skip a page we never fetched". That costs a little coverage, which the problem allows. A false negative would mean fetching twice, which a Bloom filter never does.
2. Size it: `m = -10,000,000 · ln 0.01 / (ln 2)² ≈ 96 million bits ≈ 12 MB`. Then `k = 9.6 · ln 2 ≈ 7`.
3. For each URL: if the filter says "maybe seen", skip it. Otherwise add it and fetch.

```java
static int optimalBits(long n, double p) {
    return (int) Math.ceil(-n * Math.log(p) / (Math.log(2) * Math.log(2)));
}

static int optimalHashes(long n, int m) {
    return Math.max(1, (int) Math.round((double) m / n * Math.log(2)));
}

class Crawler {
    private final BloomFilter seen;

    Crawler(long expectedUrls, double fpRate) {
        int m = optimalBits(expectedUrls, fpRate);
        seen = new BloomFilter(m, optimalHashes(expectedUrls, m));
    }

    boolean shouldVisit(String url) {
        if (seen.mightContain(url)) return false;   // seen, or a rare false positive
        seen.add(url);
        return true;
    }
}
```

That is about 12 MB instead of about 1 GB. If the crawler grows well past 10 million URLs, the false-positive rate climbs, so size for the real maximum or rebuild a larger filter.

## Complexity

| Operation | Time | Space |
|---|---|---|
| `add`, `mightContain` | O(k) | |
| Whole filter | | O(m) bits, about 9.6 bits per item at 1% |
| `HashSet` for comparison | O(1) average per op | the full items plus per-entry overhead |

- Each operation computes `k` positions, independent of how many items are stored.
- Memory does not depend on item size: a 2 KB URL costs the same bits as a 10-byte one.

## Common mistakes

- `Math.abs(hash) % m` for the index. `Math.abs(Integer.MIN_VALUE)` is still negative, so `BitSet.set` throws. Use `Math.floorMod`.
- "Deleting" by clearing an item's bits, which creates false negatives for other items sharing those bits.
- Reusing the same position for all `k` hashes (forgetting `i`), so the filter behaves as if `k = 1`.
- Sizing for today's volume and then adding ten times as many items. Past its design size, the filter answers "yes" to almost everything.
- Using one for a decision where a false positive is costly, like "this payment was already processed".

## Interview tips

- Lead with the guarantee: "no false negatives, tunable false positives".
- Show the sizing rule of thumb: about 10 bits per item for 1%, `k` around 7.
- Say what a false positive costs in this system and why it is acceptable.
- Expect follow-ups on deletion (counting Bloom filter, or a cuckoo filter) and on growth (scalable Bloom filters chain new, larger filters).

## Practise it

There are no Bloom filter problems in the tracker list. To practise the hashing and bit-array mechanics, try these on LeetCode (not in the tracker list):

- **Design HashSet**: the exact structure a Bloom filter approximates.
- **Design HashMap**: buckets and hashing, as in the Java HashMap level.

From the tracker, **Contains Duplicate** (find it in the Problems tab) is the exact-answer version of "have I seen this before?".
