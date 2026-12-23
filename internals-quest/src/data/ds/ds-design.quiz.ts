import type { Question } from '../../types.ts'

// Quiz questions for ds-design, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'ds-lfu': [
    {
      q: 'A cache must evict the key used the fewest times, breaking ties by evicting the one used longest ago, with O(1) `get` and `put`. Which design fits?',
      options: [
        'Maps of key → value and key → count, plus count → `LinkedHashSet` of keys and a `minFreq` variable',
        'A `LinkedHashMap` in access order',
        'A min-heap of (count, last-used time)',
        'A `TreeMap` of count → key',
      ],
      answer: 0,
      explain: 'Buckets by count give the frequency order, and the `LinkedHashSet` gives recency within a bucket. The heap is correct but O(log n).',
    },
    {
      q: 'A nightly report reads 10 million keys once each and flushes your product-page cache every night. Which eviction policy resists this best?',
      options: ['LFU (frequency-based)', 'LRU', 'FIFO', 'Random eviction'],
      answer: 0,
      explain: 'Each report key is used once, so it never outranks the popular pages. Under LRU the scan makes every popular page look old.',
    },
    {
      q: 'Design a structure with O(1) `inc(key)`, `dec(key)`, `getMaxKey()` and `getMinKey()`. Which idea carries over from LFU?',
      options: [
        'Buckets of keys grouped by count, kept in count order',
        'A max-heap and a min-heap of counts',
        'A sorted array of counts',
        'A trie of keys',
      ],
      answer: 0,
      explain: 'A count changes by one at a time, so a key only moves to a neighbouring bucket. That is what keeps every step O(1).',
    },
    {
      q: 'With frequency buckets and `minFreq`, `get` and `put` cost…',
      options: ['O(1) each, on average', 'O(log n) each', 'O(n) for put, O(1) for get', 'O(capacity) each'],
      answer: 0,
      explain: 'They are only hash map and `LinkedHashSet` operations, and `minFreq` is updated without a search.',
    },
    {
      q: 'An LFU built on a `PriorityQueue` ordered by (count, last-used time) costs per operation…',
      options: ['O(log n)', 'O(1)', 'O(n)', 'O(n log n)'],
      answer: 0,
      explain: 'Every use changes a key’s priority, which means a remove and re-insert: O(log n) at best, and `PriorityQueue.remove(Object)` is O(n) unless you track positions.',
    },
    {
      q: 'Space used by an LFU cache of capacity c (ignoring empty buckets)?',
      options: ['O(c)', 'O(c²)', 'O(1)', 'O(total number of accesses)'],
      answer: 0,
      explain: 'Each stored key appears once in each map and once in one bucket. Counts are numbers, not lists of accesses.',
    },
    {
      q: 'Using the lesson’s `LFUCache`, what does this print?',
      code: `LFUCache c = new LFUCache(2);
c.put(1, 1);
c.put(2, 2);
c.get(1);
c.put(3, 3);
System.out.println(c.get(2) + " " + c.get(3));`,
      options: ['-1 3', '2 3', '2 -1', '-1 -1'],
      answer: 0,
      explain: 'Key 1 has count 2 and key 2 has count 1, so 2 is evicted when 3 arrives.',
    },
    {
      q: 'Using the lesson’s `LFUCache`, what does this print?',
      code: `LFUCache c = new LFUCache(2);
c.put(1, 1);
c.put(2, 2);
c.get(1);
c.get(2);
c.put(3, 3);
System.out.println(c.get(1) + " " + c.get(2));`,
      options: ['-1 2', '1 -1', '1 2', '-1 -1'],
      answer: 0,
      explain: 'Both keys have count 2. Key 1 entered bucket 2 first, so it is the least recently used of the tie and is evicted.',
    },
    {
      q: 'Using the lesson’s `LFUCache` with capacity 3, what is `minFreq` after these calls?',
      code: `c.put(1, 1);
c.put(2, 2);
c.get(1);
c.get(1);
c.get(2);`,
      options: ['2', '1', '3', '0'],
      answer: 0,
      explain: 'Counts are 1 → 3 and 2 → 2. When key 2 left bucket 1 it emptied it, so `minFreq` moved to 2.',
    },
    {
      q: 'Capacity 1. After `put(1, 1)`, `get(1)`, `put(2, 2)`, this version throws `NoSuchElementException`. Why?',
      code: `private void touch(int key) {
    int f = freq.get(key);
    freq.put(key, f + 1);
    buckets.get(f).remove(key);
    buckets.computeIfAbsent(f + 1, x -> new LinkedHashSet<>()).add(key);
}`,
      options: [
        'It never increments `minFreq` when that bucket empties, so eviction calls `iterator().next()` on an empty set',
        'It should add the key before removing it',
        '`freq.get(key)` returns null',
        'The bucket for `f + 1` is never created',
      ],
      answer: 0,
      explain: 'Key 1 moved to bucket 2, but `minFreq` still says 1. Add `if (f == minFreq && buckets.get(f).isEmpty()) minFreq++;`.',
    },
    {
      q: 'This `put` leaves out `minFreq = 1;` at the end (and `minFreq` starts at 0). With capacity 2, what happens on `put(1,1)`, `get(1)`, `put(2,2)`, `put(3,3)`?',
      options: [
        'The last `put` throws a `NullPointerException`: there is no bucket for count 0',
        'Key 1 is evicted',
        'Key 2 is evicted',
        'Nothing is evicted and the cache grows to 3',
      ],
      answer: 0,
      explain: '`minFreq` never leaves 0, so `buckets.get(0)` is null when the cache is full. Every insert must set `minFreq = 1`.',
    },
    {
      q: 'The buckets are `Map<Integer, HashSet<Integer>>` instead of `LinkedHashSet`. What breaks?',
      options: [
        'Ties between keys with the same count are broken arbitrarily instead of by least recent use',
        'Lookups become O(n)',
        'Counts stop increasing',
        'The cache can exceed its capacity',
      ],
      answer: 0,
      explain: '`HashSet` iteration order follows hash buckets, so `iterator().next()` is not the oldest key. Everything else still works.',
    },
    {
      q: 'Why does `minFreq` never need to be found by scanning the buckets?',
      options: [
        'A use moves a key up by exactly one, and an insert always has count 1, so `minFreq` can only become `minFreq + 1` or 1',
        'Because `HashMap` keeps keys sorted',
        'Because eviction always removes the most recent key',
        'Because counts are capped at the capacity',
      ],
      answer: 0,
      explain: 'Those are the only two events that can change the minimum, and both give the new value directly.',
    },
    {
      q: 'Why is `put` on an **existing** key treated as a use (it calls `touch`)?',
      options: [
        'Writing a key is an access, so its count rises; LeetCode’s LFU and most real caches count it',
        'To free the old value’s memory',
        'Because `put` must evict first',
        'To reset the key’s count to 1',
      ],
      answer: 0,
      explain: 'If updates did not count, a key written constantly but never read would look unused and be evicted.',
    },
    {
      q: 'What is the main weakness of plain LFU in a long-running service?',
      options: [
        'Keys that were popular long ago keep high counts and are hard to evict, even when nobody uses them now',
        'It cannot run in O(1)',
        'It evicts popular keys during a scan',
        'It needs a lock for every read, unlike LRU',
      ],
      answer: 0,
      explain: 'Counts only grow. Real systems decay or age them, as Caffeine’s W-TinyLFU and Redis’s `lfu-decay-time` do.',
    },
  ],
  'ds-bloom': [
    {
      q: 'An LSM-tree database has 40 SSTable files on disk. A read for a key that is in none of them should avoid touching disk. What does each file keep in memory to make that possible?',
      options: ['A Bloom filter of its keys', 'A full `HashSet` of its keys', 'A min-heap of its keys', 'A count-min sketch of its keys'],
      answer: 0,
      explain: 'A “definitely not” answer lets the read skip the file. Cassandra, RocksDB and HBase all do this. A full set of keys would not fit in memory.',
    },
    {
      q: 'A payments service must never process the same payment ID twice. Is a Bloom filter alone enough?',
      options: [
        'No: a false positive would reject a new payment; use an exact store such as a unique index',
        'Yes: Bloom filters have no false positives',
        'Yes, as long as k is at least 7',
        'No: Bloom filters cannot store strings',
      ],
      answer: 0,
      explain: 'It can say “seen” for a new ID. It is fine as a fast pre-check in front of an exact lookup, not instead of one.',
    },
    {
      q: 'You need to estimate the **number of distinct** visitors per day across billions of events, using a few kilobytes. Which structure fits?',
      options: ['HyperLogLog', 'Bloom filter', 'Ring buffer', 'Skip list'],
      answer: 0,
      explain: 'A Bloom filter answers membership, not cardinality. HyperLogLog estimates distinct counts in fixed small memory.',
    },
    {
      q: 'Time of `mightContain` on a Bloom filter with k hash functions holding n items?',
      options: ['O(k), independent of n', 'O(log n)', 'O(n)', 'O(n·k)'],
      answer: 0,
      explain: 'It computes k positions and reads k bits, whatever the number of items stored.',
    },
    {
      q: 'Roughly how much memory does a Bloom filter need for 1 billion items at a 1% false-positive rate?',
      options: ['About 1.2 GB', 'About 12 MB', 'About 120 GB', 'About 1.2 TB'],
      answer: 0,
      explain: 'About 9.6 bits per item: 9.6 × 10⁹ bits ≈ 1.2 GB. A set of the items themselves would be many times larger.',
    },
    {
      q: 'You give the filter 10 bits per item (m / n = 10). About how many hash functions minimise false positives?',
      options: ['7', '1', '10', '20'],
      answer: 0,
      explain: '`k = (m / n) · ln 2 ≈ 10 × 0.69 ≈ 7`. Fewer hashes give weak evidence; more fill the array faster.',
    },
    {
      q: 'A toy filter uses the last digit and the tens digit as its two hashes. What does this print?',
      code: `BitSet bits = new BitSet(10);
for (int x : new int[]{15, 23}) {
    bits.set(x % 10);
    bits.set(x / 10 % 10);
}
int y = 53;
System.out.println(bits.get(y % 10) && bits.get(y / 10 % 10));`,
      options: ['true', 'false', 'It throws an exception', '53'],
      answer: 0,
      explain: '15 set bits 5 and 1; 23 set bits 3 and 2. 53 checks bits 3 and 5, both set by other items: a false positive.',
    },
    {
      q: 'Same toy hashes (last digit, tens digit). What does this print?',
      code: `BitSet bits = new BitSet(10);
for (int x : new int[]{15, 23, 51}) {
    bits.set(x % 10);
    bits.set(x / 10 % 10);
}
System.out.println(bits.cardinality());`,
      options: ['4', '6', '3', '5'],
      answer: 0,
      explain: '15 → {5, 1}, 23 → {3, 2}, 51 → {1, 5}. 51 sets nothing new, so 4 bits are on.',
    },
    {
      q: 'After adding 15 and 23 with the same toy hashes, what does `bits.get(41 % 10) && bits.get(41 / 10 % 10)` return?',
      options: ['false', 'true', 'It throws an exception', 'It depends on insertion order'],
      answer: 0,
      explain: 'Bit 1 is set (by 15), but bit 4 is not. One zero bit is enough for “definitely not”.',
    },
    {
      q: 'What can go wrong with this index calculation?',
      code: `int index(String item) {
    return Math.abs(item.hashCode()) % m;
}`,
      options: [
        'If `hashCode()` is `Integer.MIN_VALUE`, `Math.abs` stays negative and `BitSet.set` throws',
        'It is too slow for large m',
        'It never returns 0',
        'Strings cannot be hashed',
      ],
      answer: 0,
      explain: '`Math.abs(Integer.MIN_VALUE)` overflows back to `Integer.MIN_VALUE`. `Math.floorMod(h, m)` always returns 0 to m - 1.',
    },
    {
      q: 'Toy hashes again. 15 and 51 were both added. To “remove” 15, the code clears its bits. What does `mightContain(51)` return now?',
      code: `bits.clear(15 % 10);       // bit 5
bits.clear(15 / 10 % 10);  // bit 1`,
      options: ['false: a false negative', 'true', 'It throws an exception', 'true, but only with k = 1'],
      answer: 0,
      explain: '51 used the same bits 5 and 1. Clearing them breaks the no-false-negative guarantee. Deleting needs counters instead of bits.',
    },
    {
      q: 'This filter is configured with k = 7 but has a much higher false-positive rate than expected. Why?',
      code: `void add(String item) {
    int h = item.hashCode();
    for (int i = 0; i < k; i++) {
        bits.set(Math.floorMod(h, m));
    }
}`,
      options: [
        'Every iteration sets the same bit, so it behaves like a filter with k = 1',
        '`floorMod` returns negative numbers',
        'The loop should run m times',
        '`BitSet` cannot hold more than 64 bits',
      ],
      answer: 0,
      explain: 'The position never depends on `i`. Use double hashing, `h1 + i * h2`, to get k different positions.',
    },
    {
      q: 'Why can a Bloom filter never give a false negative?',
      options: [
        'Adding an item sets all its bits, and no operation ever clears a bit',
        'Because the hash functions never collide',
        'Because it stores the items as well',
        'Because m is always larger than n',
      ],
      answer: 0,
      explain: 'When you query an added item, the bits it set are still 1. Collisions only ever add 1s, which cause false positives.',
    },
    {
      q: 'A filter sized for 1 million items now holds 10 million. What happens?',
      options: [
        'Most bits are 1, so it answers “probably yes” for almost everything',
        'It starts giving false negatives',
        'It resizes itself automatically',
        'Queries become O(n)',
      ],
      answer: 0,
      explain: 'The false-positive rate rises towards 100% as the array fills. Size for the real maximum, or chain a new larger filter.',
    },
    {
      q: 'Why do CDNs use a Bloom filter to cache an object only on its second request?',
      options: [
        'Most objects are requested once; the filter cheaply remembers “seen once” so those one-hit wonders do not evict useful entries',
        'To make the first request faster',
        'Because the cache cannot store new objects',
        'To count exactly how many times each object was requested',
      ],
      answer: 0,
      explain: 'A few bits per URL is far cheaper than caching the object. A rare false positive only caches something one request early.',
    },
  ],
  'ds-skip-list': [
    {
      q: 'Many threads insert and read price levels concurrently, and you need range queries like “all prices between 100 and 120”. Which Java class fits best?',
      options: [
        '`ConcurrentSkipListMap`',
        '`ConcurrentHashMap`',
        '`Collections.synchronizedSortedMap(new TreeMap<>())`',
        '`LinkedHashMap`',
      ],
      answer: 0,
      explain: 'It is sorted, supports `subMap` ranges, and allows concurrent access without one global lock. `ConcurrentHashMap` has no order; the synchronized `TreeMap` serialises every call.',
    },
    {
      q: 'A game leaderboard must update a player’s score, return a player’s rank and list the top 100, for millions of players. Which ready-made structure fits?',
      options: ['A Redis sorted set (`ZADD`, `ZRANK`, `ZREVRANGE`)', 'A Redis list', 'A Redis hash', 'A Bloom filter'],
      answer: 0,
      explain: 'Sorted sets keep members ordered by score in a skip list, with spans that make rank queries O(log n).',
    },
    {
      q: 'LevelDB and RocksDB buffer recent writes in memory, sorted by key, before flushing them to disk. Which structure do they use for that memtable by default?',
      options: ['A skip list', 'A hash table', 'A min-heap', 'A ring buffer'],
      answer: 0,
      explain: 'The memtable must be sorted for the flush and allow concurrent inserts. A skip list gives both with simple code.',
    },
    {
      q: 'Search, insert and delete in a skip list cost…',
      options: ['Expected O(log n), worst case O(n)', 'O(log n) guaranteed', 'O(1) average', 'O(√n) expected'],
      answer: 0,
      explain: 'The heights are random, so the bound holds in expectation. A very unlucky run of coin flips could give a flat list.',
    },
    {
      q: 'With promotion probability 1/2, about how many levels does a skip list of 1,000,000 nodes have?',
      options: ['About 20', 'About 1,000', 'About 2', 'About 500,000'],
      answer: 0,
      explain: 'Each level holds about half the nodes of the one below, so there are about log₂ 1,000,000 ≈ 20 levels.',
    },
    {
      q: 'With promotion probability 1/2, how many forward pointers does a node have on average?',
      options: ['About 2', 'About log₂ n', 'Exactly 1', 'About n / 2'],
      answer: 0,
      explain: '1 + 1/2 + 1/4 + … ≈ 2, so total space is O(n). Redis uses p = 1/4, which gives about 1.33.',
    },
    {
      q: 'What does this print?',
      code: `boolean[] flips = {true, true, false, true};
int i = 0, lvl = 1;
while (lvl < 16 && flips[i++]) lvl++;
System.out.println(lvl);`,
      options: ['3', '4', '2', '1'],
      answer: 0,
      explain: 'Two heads raise the level from 1 to 3; the first tails stops the loop. Later flips are never read.',
    },
    {
      q: 'Levels: L3 = {30}, L2 = {10, 30, 50}, L1 = {5, 10, 20, 30, 40, 50}. Searching for 45 with the lesson’s `predecessors`, which nodes does `cur` move onto, in order?',
      options: ['30, 40', '5, 10, 20, 30, 40', '10, 30, 40', '30, 50'],
      answer: 0,
      explain: 'L3: head → 30. L2: next is 50, which is not < 45, so drop. L1: 30 → 40, then 50 stops it. 45 is not `40.next[0]`, so it is absent.',
    },
    {
      q: 'What does this print?',
      code: `var m = new ConcurrentSkipListMap<Integer, String>();
for (int k : new int[]{40, 10, 30, 20}) m.put(k, "v" + k);
System.out.println(m.headMap(30).size() + " " + m.ceilingKey(25)
    + " " + m.firstKey());`,
      options: ['2 30 10', '3 30 10', '2 20 40', '2 30 40'],
      answer: 0,
      explain: '`headMap(30)` holds keys strictly below 30: 10 and 20. The smallest key ≥ 25 is 30, and the keys are kept sorted, so the first is 10.',
    },
    {
      q: 'This `predecessors` loop uses `<=`. After adding 10, 20 and 30, what does `search(30)` return?',
      code: `while (cur.next[i] != null && cur.next[i].val <= target) {
    cur = cur.next[i];
}
update[i] = cur;
// search: next = update[0].next[0]; return next != null && next.val == target;`,
      options: ['false', 'true', 'It throws a `NullPointerException`', 'It loops forever'],
      answer: 0,
      explain: 'The walk steps onto 30 itself, so `update[0].next[0]` is the node after it (null). Existing values are reported missing.',
    },
    {
      q: '`add` picks a height of 3 while the list only uses 1 level, and it throws a `NullPointerException`. Which line is missing?',
      code: `Node[] update = predecessors(num);   // fills update[0 .. level-1]
int lvl = randomLevel();
level = Math.max(level, lvl);
Node node = new Node(num, lvl);
for (int i = 0; i < lvl; i++) {
    node.next[i] = update[i].next[i];
    update[i].next[i] = node;
}`,
      options: [
        '`for (int i = level; i < lvl; i++) update[i] = head;` before `level` is updated',
        '`lvl = Math.min(lvl, level);`',
        '`node.next[i] = head;`',
        '`update = predecessors(lvl);`',
      ],
      answer: 0,
      explain: 'The new top levels have no predecessor yet, so `update[1]` and `update[2]` are null. Their predecessor is the head.',
    },
    {
      q: 'What can go wrong with this `randomLevel`, given node arrays of size `MAX_LEVEL = 16`?',
      code: `int randomLevel() {
    int lvl = 1;
    while (random.nextBoolean()) lvl++;
    return lvl;
}`,
      options: [
        'Rarely it returns more than 16, and splicing then throws `ArrayIndexOutOfBoundsException`',
        'It always returns 1',
        'It returns 0 half of the time',
        'It makes search O(n) every time',
      ],
      answer: 0,
      explain: 'Sixteen heads in a row is rare (about 1 in 65,000 nodes) but will happen at scale. Cap it: `while (lvl < MAX_LEVEL && …)`.',
    },
    {
      q: 'Why choose node heights by coin flips instead of promoting exactly every second node?',
      options: [
        'A strict pattern would need restructuring after every insert or delete; random heights keep the expected balance using only local changes',
        'Coin flips make searches O(1)',
        'Strict patterns use more memory',
        'Random heights guarantee O(log n) in the worst case',
      ],
      answer: 0,
      explain: 'Inserting one node into a perfect every-other layout shifts which nodes should be promoted everywhere after it. Randomness avoids that.',
    },
    {
      q: 'Why does Redis use a skip list rather than a balanced tree for sorted sets?',
      options: [
        'It is simpler to implement, range scans walk the bottom level, rank comes from spans, and memory is tunable with p',
        'Balanced trees cannot store duplicate scores',
        'Skip lists guarantee O(log n) in the worst case',
        'Balanced trees cannot do range queries',
      ],
      answer: 0,
      explain: 'Performance is similar; the benefits are simplicity and cheap range and rank operations. Balanced trees can do ranges too.',
    },
    {
      q: 'Why is a lock-free skip list practical while a lock-free red-black tree is not?',
      options: [
        'An insert changes a few next pointers that can be set with compare-and-swap; a rotation changes several nodes at once',
        'Skip lists never need memory allocation',
        'Red-black trees cannot be used from more than one thread',
        'Skip lists are always shorter than trees',
      ],
      answer: 0,
      explain: 'Splicing into a linked list is a single-pointer update per level. Rebalancing a tree must change several links atomically.',
    },
  ],
  'ds-ring-buffer': [
    {
      q: 'A service should keep the last 1,000 log lines in memory and dump them when it crashes. Older lines can be dropped. Best structure?',
      options: [
        'A ring buffer of 1,000 slots that overwrites the oldest line',
        'An `ArrayList` that removes index 0 when it reaches 1,000',
        'A `HashMap` of line number → line',
        'A min-heap of timestamps',
      ],
      answer: 0,
      explain: 'Fixed memory and O(1) per line. `ArrayList.remove(0)` shifts 999 elements on every new line.',
    },
    {
      q: 'Producer threads hand jobs to consumer threads. Memory must stay bounded, and producers should wait when the queue is full. Which JDK class fits?',
      options: ['`ArrayBlockingQueue`', '`ConcurrentLinkedQueue`', '`ArrayDeque`', '`PriorityQueue`'],
      answer: 0,
      explain: 'It is a fixed-size ring buffer whose `put` blocks when full. `ConcurrentLinkedQueue` is unbounded and `ArrayDeque` is neither bounded nor thread-safe.',
    },
    {
      q: 'Return the average of the last k values of a stream after each new value. Which approach fits?',
      options: [
        'A ring buffer of size k plus a running sum: add the new value, subtract the one it overwrites',
        'Store all values and re-sum the last k each time',
        'A max-heap of size k',
        'A `TreeMap` of value → count',
      ],
      answer: 0,
      explain: 'Each step is O(1). Re-summing is O(k) per value, and a heap tracks order, not the window.',
    },
    {
      q: 'Cost of `offer` and `poll` on a ring buffer?',
      options: ['O(1) each', 'O(1) offer, O(n) poll', 'O(log n) each', 'O(n) offer, O(1) poll'],
      answer: 0,
      explain: 'Only an index moves. Nothing is shifted, copied or allocated.',
    },
    {
      q: 'Using an `ArrayList` as a FIFO queue with `add` and `remove(0)`, what does each `remove(0)` cost?',
      options: ['O(n)', 'O(1)', 'O(log n)', 'O(1) amortised'],
      answer: 0,
      explain: 'Every remaining element shifts one slot left. A ring buffer moves `head` instead.',
    },
    {
      q: 'Moving average over a window of k with a ring buffer and a running sum. Time per new value, and space?',
      options: ['O(1) time, O(k) space', 'O(k) time, O(k) space', 'O(1) time, O(n) space', 'O(log k) time, O(1) space'],
      answer: 0,
      explain: 'One add and one subtract per value; the buffer only ever holds the window.',
    },
    {
      q: 'Using the lesson’s `MyCircularQueue`, what are `Front()` and `Rear()` at the end?',
      code: `MyCircularQueue q = new MyCircularQueue(3);
q.enQueue(1);
q.enQueue(2);
q.enQueue(3);
q.deQueue();
q.enQueue(4);`,
      options: ['Front 2, Rear 4', 'Front 1, Rear 4', 'Front 2, Rear 3', 'Front 4, Rear 2'],
      answer: 0,
      explain: '`deQueue` moves `head` to slot 1 (value 2). 4 wraps around into slot 0, which is now the last written slot.',
    },
    {
      q: 'A ring has capacity 8 and uses ever-growing sequence numbers. Which slot does sequence 13 use?',
      code: `int slot = (int) (13L & (8 - 1));`,
      options: ['5', '1', '13', '6'],
      answer: 0,
      explain: '13 is `1101` in binary; masking with `0111` keeps the low three bits, `101` = 5. Same as 13 % 8.',
    },
    {
      q: 'This ring wastes one slot to tell full from empty. What does it print?',
      code: `int[] a = new int[4];
int head = 0, tail = 0, count = 0;
while ((tail + 1) % a.length != head) {
    a[tail] = count++;
    tail = (tail + 1) % a.length;
}
System.out.println(count);`,
      options: ['3', '4', '5', '0'],
      answer: 0,
      explain: 'It stops when the next write would make `tail == head`, so one of the 4 slots stays empty.',
    },
    {
      q: 'This queue tracks `tail` (next write slot). After enqueuing 3 items into capacity 3, `Rear()` throws. Why?',
      code: `int Rear() {
    if (size == 0) return -1;
    return items[(tail - 1) % items.length];
}`,
      options: [
        '`tail` has wrapped to 0, and in Java `-1 % 3` is `-1`, so the index is out of bounds',
        '`size` is wrong after three enqueues',
        '`Rear` should read `items[tail]`',
        'The array was never allocated',
      ],
      answer: 0,
      explain: 'Java’s `%` keeps the sign of the left operand. Use `(tail - 1 + items.length) % items.length`.',
    },
    {
      q: 'A ring buffer keeps only `head` and `tail` (no count, no spare slot). After filling all of its slots, what does this return?',
      code: `boolean isEmpty() {
    return head == tail;
}`,
      options: ['true', 'false', 'It throws an exception', 'It depends on the capacity'],
      answer: 0,
      explain: 'Filling every slot wraps `tail` back round to `head`, which is the same state as empty. Add a count or keep one slot free.',
    },
    {
      q: 'Capacity is 10 and the code maps sequences to slots with `seq & (capacity - 1)`. What does this print?',
      code: `StringBuilder sb = new StringBuilder();
for (int seq = 0; seq < 6; seq++) {
    sb.append(seq & 9).append(' ');
}
System.out.println(sb.toString().trim());`,
      options: ['0 1 0 1 0 1', '0 1 2 3 4 5', '0 9 0 9 0 9', '1 2 3 4 5 6'],
      answer: 0,
      explain: '9 is `1001` in binary, so only bits 0 and 3 survive and most slots are never used. The mask trick needs a power-of-two capacity.',
    },
    {
      q: 'Why do high-performance rings (the LMAX Disruptor, kernel and network-card rings) use power-of-two capacities?',
      options: [
        'The slot is `seq & (capacity - 1)`, a cheap mask, and ever-growing counters map to slots correctly',
        'Power-of-two arrays use less memory',
        'Java requires array sizes to be powers of two',
        'It makes the buffer resizable',
      ],
      answer: 0,
      explain: 'A bitwise AND is cheaper than a division. With `long` counters, `tail - head` is the size, so full and empty are never ambiguous.',
    },
    {
      q: 'Why can a fixed ring buffer beat a `LinkedList` queue in a hot path, even though both are O(1)?',
      options: [
        'No allocation per item and a contiguous array: less garbage collection and better CPU cache use',
        'A ring buffer has better big-O complexity',
        'A `LinkedList` cannot be used as a queue',
        'A ring buffer can grow without limit',
      ],
      answer: 0,
      explain: 'Each `LinkedList` node is a separate object scattered in memory. The ring reuses the same slots forever.',
    },
    {
      q: 'When should a full ring buffer overwrite the oldest item instead of rejecting the new one?',
      options: [
        'When recent data matters more than complete data, such as debug logs or metrics samples',
        'When every item must be processed exactly once, such as payment jobs',
        'When the producer is slower than the consumer',
        'Whenever the capacity is a power of two',
      ],
      answer: 0,
      explain: 'Overwriting silently drops data. For work that must not be lost, reject or block so the producer feels backpressure.',
    },
  ],
}
