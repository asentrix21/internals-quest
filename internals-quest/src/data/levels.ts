import type { Level, Track } from '../types.ts'
import { levels as dsBasics } from './ds/ds-basics.ts'
import { levels as dsArrays } from './ds/ds-arrays.ts'
import { levels as dsStack } from './ds/ds-stack.ts'
import { levels as dsSearch } from './ds/ds-search.ts'
import { levels as dsLinked } from './ds/ds-linked.ts'
import { levels as dsTrees } from './ds/ds-trees.ts'
import { levels as dsHeaps } from './ds/ds-heaps.ts'
import { levels as dsGraphs } from './ds/ds-graphs.ts'
import { levels as dsDp } from './ds/ds-dp.ts'
import { levels as dsPatterns } from './ds/ds-patterns.ts'
import { levels as dsDesign } from './ds/ds-design.ts'
import { levels as javaLang } from './java/java-lang.ts'
import { levels as javaStrings } from './java/java-strings.ts'
import { levels as javaOop } from './java/java-oop.ts'
import { levels as javaCollections } from './java/java-collections.ts'
import { levels as javaGenerics } from './java/java-generics.ts'
import { levels as javaFunctional } from './java/java-functional.ts'
import { levels as javaJvm } from './java/java-jvm.ts'
import { levels as javaConcurrency } from './java/java-concurrency.ts'
import { levels as javaModern } from './java/java-modern.ts'
import { levels as sdBasics } from './sd/sd-basics.ts'
import { levels as sdScale } from './sd/sd-scale.ts'
import { levels as sdData } from './sd/sd-data.ts'
import { levels as sdReliability } from './sd/sd-reliability.ts'
import { levels as sdAsync } from './sd/sd-async.ts'
import { levels as springCore } from './spring/spring-core.ts'
import { levels as springAop } from './spring/spring-aop.ts'
import { levels as springTx } from './spring/spring-tx.ts'
import { levels as springWeb } from './spring/spring-web.ts'
import { levels as springBoot } from './spring/spring-boot.ts'
import { levels as springSecurity } from './spring/spring-security.ts'
import { levels as springJpa } from './spring/spring-jpa.ts'
import { levels as springTesting } from './spring/spring-testing.ts'
import { levels as dbStorage } from './db/db-storage.ts'
import { levels as dbIndexing } from './db/db-indexing.ts'
import { levels as dbSql } from './db/db-sql.ts'
import { levels as dbTx } from './db/db-tx.ts'
import { levels as dbScale } from './db/db-scale.ts'
import { levels as dbApp } from './db/db-app.ts'

export const TRACKS: Track[] = [
  { id: 'java', title: 'Java Core & Internals', tagline: 'What the JVM is really doing', icon: '☕' },
  { id: 'spring', title: 'Spring & Hibernate', tagline: 'The framework behind most Java backends', icon: '🌱' },
  { id: 'ds', title: 'Data Structures & Algorithms', tagline: 'The patterns behind every coding round', icon: '🌳' },
  { id: 'db', title: 'Database Internals', tagline: 'Pages, indexes, logs and locks', icon: '🗄️' },
  { id: 'sd', title: 'System Design', tagline: 'Boss levels for the design round', icon: '🏗️' },
]

const CORE: Level[] = [
  // ───────────── Java internals ─────────────
  {
    id: 'java-equality',
    track: 'java',
    module: 'java-lang',
    title: 'Equality & the String pool',
    blurb: '== vs equals, interned strings, the Integer cache',
    lesson: [
      'In Java, `==` on objects asks *is this the same object in memory?*, not *do they hold the same value?*',
      '- String literals like `"pay"` are stored once in the **string pool**, so two identical literals are the same object.',
      '- `new String("pay")` always creates a fresh object on the heap.',
      '- Autoboxing calls `Integer.valueOf`, which caches -128 to 127. Two boxed `1000`s are different objects.',
      '- Rule: compare objects with `.equals()`; use `==` only for primitives and enums.',
    ],
    rails: 'Ruby is the other way round: `==` compares values and `equal?` compares identity.',
    quiz: [
      {
        q: 'What does this print?',
        code: `String a = "pay";
String b = new String("pay");
System.out.println(a == b);`,
        options: ['true', 'false', 'Compile error', 'It depends on the JVM'],
        answer: 1,
        explain: '`new String` makes a separate object, so the references differ. `a.equals(b)` would be true.',
      },
      {
        q: 'What does this print?',
        code: `Integer a = 127, b = 127;
Integer c = 128, d = 128;
System.out.println((a == b) + " " + (c == d));`,
        options: ['true true', 'true false', 'false false', 'false true'],
        answer: 1,
        explain: '127 comes from the Integer cache (same object); 128 is boxed twice into two objects. This is why `==` on IDs passes tests and fails in production.',
      },
      {
        q: 'Correct way to compare two `Long` account IDs loaded from the database?',
        options: ['`a == b`', '`a.equals(b)` (or `Objects.equals(a, b)`)', '`a.hashCode() == b.hashCode()`', '`a.compareTo(b) == 1`'],
        answer: 1,
        explain: '`equals` compares values; `Objects.equals` also handles nulls.',
      },
      {
        q: 'What does `System.out.println(\'a\' + \'b\');` print?',
        options: ['ab', '195', 'a b', 'Compile error'],
        answer: 1,
        explain: '`char` is numeric: 97 + 98 = 195. `"" + \'a\' + \'b\'` would give "ab".',
      },
    ],
  },
  {
    id: 'java-memory',
    track: 'java',
    module: 'java-jvm',
    title: 'Stack, heap & pass-by-value',
    blurb: 'Where things live and what methods really receive',
    lesson: [
      'Every thread has its own **stack**: one frame per method call, holding local primitives and *references*.',
      '- Every object lives on the shared **heap**, managed by the garbage collector.',
      '- Java is always **pass-by-value**. For objects, the value copied is the reference: a method can mutate the object, but can’t make the caller’s variable point somewhere else.',
      '- Recursion too deep → `StackOverflowError`. Too many live objects → `OutOfMemoryError`.',
    ],
    rails: 'Ruby works the same way: methods get a copy of the reference.',
    quiz: [
      {
        q: 'What does this print?',
        code: `static void change(StringBuilder sb, int n) {
    sb.append("!");
    sb = new StringBuilder("new");
    n = 99;
}
StringBuilder s = new StringBuilder("hi");
int x = 1;
change(s, x);
System.out.println(s + " " + x);`,
        options: ['new 99', 'hi! 1', 'hi 1', 'hi! 99'],
        answer: 1,
        explain: 'The append mutates the shared object. Reassigning `sb` and `n` only changes the method’s local copies.',
      },
      {
        q: 'Where does an object created with `new Payment()` inside a method live?',
        options: ['On that method’s stack frame', 'On the heap; the stack holds only the reference', 'In the string pool', 'In a CPU register'],
        answer: 1,
        explain: 'Objects are on the heap. When the method returns, the reference disappears and the object becomes collectable if nothing else points to it.',
      },
      {
        q: 'A recursive DFS over a 1,000,000-node chain crashes. Most likely error?',
        options: ['OutOfMemoryError', 'StackOverflowError', 'NullPointerException', 'ConcurrentModificationException'],
        answer: 1,
        explain: 'Each call adds a stack frame. Rewrite with an explicit `ArrayDeque` as the stack.',
      },
    ],
  },
  {
    id: 'java-gc',
    track: 'java',
    module: 'java-jvm',
    title: 'Garbage collection',
    blurb: 'Reachability, generations, and how Java still leaks',
    lesson: [
      'The GC frees objects that can’t be reached from **GC roots**: thread stacks, static fields, and a few JVM internals.',
      '- **Generational hypothesis:** most objects die young. New objects start in *eden*; survivors are copied to *survivor* spaces and eventually *promoted* to the old generation.',
      '- Young collections are frequent and cheap (little survives, so little is copied). Old-generation collections are rarer and costlier.',
      '- **G1** is the default collector since Java 9. **ZGC** targets sub-millisecond pauses on big heaps.',
      '- Java can still leak: anything that stays reachable stays alive, such as a `static Map` cache that never evicts.',
    ],
    quiz: [
      {
        q: 'Which object can be garbage collected?',
        options: [
          'An object referenced from a static field',
          'An object referenced only by a local variable of a method that has returned',
          'An object stored in a ThreadLocal of a pooled thread',
          'An object referenced by a live object',
        ],
        answer: 1,
        explain: 'Once the frame is gone, nothing reachable points to it.',
      },
      {
        q: 'Why are young-generation collections cheap?',
        options: ['They run on a separate CPU', 'Most young objects are already dead, so little has to be copied', 'They skip reference checking', 'They only run when idle'],
        answer: 1,
        explain: 'Copying collectors pay for live objects, not dead ones.',
      },
      {
        q: 'Heap grows until OOM. The heap dump shows a giant `static HashMap<String, Session>`. Fix?',
        options: ['Call System.gc() more often', 'Raise -Xmx', 'Use a bounded cache with eviction or a TTL (e.g. Caffeine)', 'Switch to ZGC'],
        answer: 2,
        explain: 'Everything in the map stays reachable forever. A bigger heap only delays the crash.',
      },
    ],
  },
  {
    id: 'java-hashmap',
    track: 'java',
    module: 'java-collections',
    title: 'HashMap internals',
    blurb: 'Buckets, collisions and resizing, live',
    sim: 'hashmap',
    mission: 'Insert keys until the map resizes. Bonus: add "Aa" and "BB" and watch them collide.',
    lesson: [
      'A `HashMap` is an array of **buckets**.',
      '- The key’s `hashCode()` is mixed (`h ^ (h >>> 16)`) and masked with `capacity - 1` to pick a bucket.',
      '- Two keys in one bucket is a **collision**. They chain in a list, which becomes a red-black tree once a bucket reaches 8 entries (and the table is at least 64).',
      '- When size exceeds capacity × **load factor 0.75**, the table doubles and every entry is re-bucketed.',
      '- So `get`/`put` are O(1) on average, and a bad `hashCode()` ruins performance.',
    ],
    rails: 'Ruby’s Hash is also a hash table but keeps insertion order. Java’s equivalent is `LinkedHashMap`.',
    quiz: [
      {
        q: 'Default capacity 16, load factor 0.75. Which insert triggers the first resize?',
        options: ['The 12th', 'The 13th', 'The 16th', 'The 17th'],
        answer: 1,
        explain: 'Threshold = 16 × 0.75 = 12. It resizes when size goes *above* 12, so on the 13th entry.',
      },
      {
        q: 'You override `equals()` but not `hashCode()` on a key class. What happens?',
        options: ['Compile error', 'Lookups with an equal key usually miss, because it lands in a different bucket', 'HashMap compares every entry with equals()', 'Nothing, it works'],
        answer: 1,
        explain: 'The default hashCode is identity-based. Equal objects must have equal hash codes.',
      },
      {
        q: '`"Aa".hashCode() == "BB".hashCode()` is true. What does HashMap do with both keys?',
        options: ['BB overwrites Aa', 'It throws', 'Stores both in the same bucket and uses equals() to tell them apart', 'Rehashes the table'],
        answer: 2,
        explain: 'Same hash → same bucket. `equals` decides whether it’s the same key.',
      },
    ],
  },
  {
    id: 'java-concurrency',
    track: 'java',
    module: 'java-concurrency',
    title: 'Race conditions & locks',
    blurb: 'Make count++ lose an update with your own hands',
    sim: 'race',
    mission: 'Interleave the two threads so an update is lost. Then turn on synchronized and try again.',
    lesson: [
      '`count++` looks like one step but is three: **read**, **add**, **write**.',
      '- Two threads can both read 0 and both write 1. One increment vanishes: a *lost update*.',
      '- `synchronized` makes the three steps a critical section: one thread holds the lock at a time, and its writes are visible to the next holder.',
      '- `volatile` gives visibility, **not** atomicity. For counters use `AtomicInteger` or `LongAdder`.',
      '- `ConcurrentHashMap.merge()` and `computeIfAbsent()` are atomic per key. `if (!map.containsKey(k)) map.put(k, v)` is a race.',
    ],
    rails: 'MRI’s GVL hides many races in Ruby. Java threads truly run in parallel, so races show up fast.',
    quiz: [
      {
        q: '`volatile int count;` and two threads each run `count++` 1000 times. Result?',
        options: ['Always 2000', 'Possibly less than 2000', 'Always 1000', 'Compile error'],
        answer: 1,
        explain: 'volatile makes writes visible but read-add-write is still three steps that can interleave.',
      },
      {
        q: 'Best fit for a hot counter hit by many threads?',
        options: ['synchronized on every method', 'volatile', 'LongAdder', 'Thread.sleep between increments'],
        answer: 2,
        explain: '`LongAdder` spreads updates over cells, which beats a single AtomicLong under heavy contention.',
      },
      {
        q: 'Thread 1 locks A then B; thread 2 locks B then A. Risk?',
        options: ['Livelock', 'Deadlock', 'Only starvation', 'None'],
        answer: 1,
        explain: 'Each holds one lock and waits forever for the other. Always take locks in one global order.',
      },
    ],
  },
  {
    id: 'java-modern',
    track: 'java',
    module: 'java-modern',
    title: 'Modern Java (17–21)',
    blurb: 'Records, sealed types, pattern switch, virtual threads',
    lesson: [
      '- **Records**: `record Money(BigDecimal amount, String currency) {}` gives a constructor, accessors (`amount()`), `equals`, `hashCode` and `toString`. Immutable.',
      '- **Sealed types**: `sealed interface PaymentMethod permits Card, ECheck {}` fixes the set of subtypes.',
      '- **Pattern-matching switch** (Java 21): `case Card c -> ...` with no `default`, and the compiler checks every subtype is handled.',
      '- **Virtual threads** (Java 21): millions of cheap threads for blocking I/O via `Executors.newVirtualThreadPerTaskExecutor()`.',
      '- **var**: local type inference. Still statically typed.',
    ],
    rails: 'Records ≈ Ruby 3.2 `Data.define`. Pattern switch ≈ `case/in`, plus a compile-time completeness check.',
    quiz: [
      {
        q: 'Record `Money(BigDecimal amount, String currency)`: how do you read the amount?',
        options: ['`m.getAmount()`', '`m.amount`', '`m.amount()`', '`Money.amount(m)`'],
        answer: 2,
        explain: 'Record accessors are named after the component, without `get`.',
      },
      {
        q: 'You add `Wallet` to a sealed `PaymentMethod`. What happens to a pattern `switch` over it with no default?',
        options: ['Nothing until runtime', 'It stops compiling until Wallet is handled', 'It throws at startup', 'Wallet falls into the first case'],
        answer: 1,
        explain: 'That compile error is the point: you can’t forget a case.',
      },
      {
        q: 'Virtual threads help most with…',
        options: ['CPU-heavy number crunching', 'Many tasks blocked on I/O (HTTP calls, DB queries)', 'Reducing object memory', 'Making synchronized faster'],
        answer: 1,
        explain: 'A blocked virtual thread frees its carrier thread to run another one.',
      },
    ],
  },

  // ───────────── Data structures ─────────────
  {
    id: 'ds-bigo',
    track: 'ds',
    module: 'ds-basics',
    title: 'Big-O, arrays & lists',
    blurb: 'How cost grows, and which list to pick',
    lesson: [
      'Big-O describes how cost grows as the input size n grows.',
      '- O(1) array index · O(log n) binary search, balanced trees · O(n) scan · O(n log n) good sorts · O(n²) nested loops.',
      '- `ArrayList`: contiguous array. O(1) `get(i)`, amortised O(1) append, O(n) insert in the middle.',
      '- `LinkedList`: O(1) insert only when you’re already at the node, O(n) `get(i)`, poor cache locality. Default to `ArrayList`.',
      '- For a stack or a queue use `ArrayDeque`.',
    ],
    quiz: [
      {
        q: 'Calling `list.contains(x)` for every item of the same n-item list costs…',
        options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(1)'],
        answer: 2,
        explain: 'n items × an O(n) scan each. Put them in a `HashSet` first for O(n) total.',
      },
      {
        q: 'Which is O(log n)?',
        options: ['Finding an item in an unsorted array', 'Binary search in a sorted array', 'Printing every element', 'Bubble sort'],
        answer: 1,
        explain: 'Each step halves the search space.',
      },
      {
        q: 'Best Java class for a BFS queue?',
        options: ['Stack', 'Vector', 'ArrayDeque', 'TreeSet'],
        answer: 2,
        explain: '`offer`/`poll` on an `ArrayDeque` are O(1) and cache-friendly.',
      },
    ],
  },
  {
    id: 'ds-heap',
    track: 'ds',
    module: 'ds-heaps',
    title: 'Heaps & priority queues',
    blurb: 'Sift up, sift down, watch it happen',
    sim: 'heap',
    mission: 'Grow the heap to at least 5 numbers, then poll() the minimum 3 times.',
    lesson: [
      'A **binary heap** is a complete tree stored in an array: the children of index i are at 2i+1 and 2i+2.',
      '- Min-heap rule: every parent ≤ its children, so the minimum is always at index 0.',
      '- **Insert**: add at the end, then *sift up* while smaller than the parent. O(log n).',
      '- **Poll**: move the last item to the root, then *sift down* by swapping with the smaller child. O(log n).',
      '- Java: `new PriorityQueue<>()` is a min-heap; `new PriorityQueue<>(Comparator.reverseOrder())` is a max-heap.',
      '- Uses: top-k, Dijkstra, merging k sorted lists, schedulers.',
    ],
    quiz: [
      {
        q: 'In a heap array, the parent of index 6 is…',
        options: ['3', '2', '1', '5'],
        answer: 1,
        explain: 'parent = (i - 1) / 2 = 5 / 2 = 2 (integer division).',
      },
      {
        q: 'Top 10 largest of 1,000,000 numbers, efficiently?',
        options: ['Sort everything, take 10', 'A min-heap of size 10: push each, evict the smallest when over 10', 'A max-heap of all 1M', 'A HashMap'],
        answer: 1,
        explain: 'O(n log k) with k = 10, and only 10 items in memory.',
      },
      {
        q: 'Iterating a `PriorityQueue` with for-each gives…',
        options: ['Sorted order', 'Insertion order', 'The heap array’s order (not sorted)', 'Reverse order'],
        answer: 2,
        explain: 'Only repeated `poll()` returns items in priority order.',
      },
    ],
  },
  {
    id: 'ds-lru',
    track: 'ds',
    module: 'ds-design',
    title: 'LRU cache',
    blurb: 'HashMap + linked list = O(1) eviction',
    sim: 'lru',
    mission: 'Get 3 cache hits and cause at least one eviction.',
    lesson: [
      'An **LRU** cache evicts the *least recently used* entry when it’s full.',
      '- O(1) design: a **HashMap** for lookup plus a **doubly linked list** for recency. On access, move the node to the front; on overflow, drop the tail.',
      '- Java shortcut: `new LinkedHashMap<>(16, 0.75f, true)` (access order) and override `removeEldestEntry`.',
      '- In production, use Caffeine in-process or Redis with `maxmemory-policy allkeys-lru`.',
    ],
    quiz: [
      {
        q: 'Capacity 2. Access A, B, A, C. Which key is evicted?',
        options: ['A', 'B', 'C', 'Nothing'],
        answer: 1,
        explain: 'After A, B, A the order is A (recent), B (oldest). C pushes out B.',
      },
      {
        q: 'Why a *doubly* linked list?',
        options: ['Less memory', 'To unlink a node in O(1) given only the node', 'Java requires it', 'To keep keys sorted'],
        answer: 1,
        explain: 'You need the previous pointer to unlink without walking the list.',
      },
      {
        q: 'In `new LinkedHashMap<>(16, 0.75f, true)` the `true` means…',
        options: ['thread-safe', 'access order (get moves the entry to the end)', 'sorted keys', 'allow null keys'],
        answer: 1,
        explain: 'Access order + `removeEldestEntry` is a complete LRU in about 10 lines.',
      },
    ],
  },
  {
    id: 'ds-trees',
    track: 'ds',
    module: 'ds-trees',
    title: 'Trees, BSTs & tries',
    blurb: 'Why balance matters and when to use a trie',
    lesson: [
      '- **BST**: left < node < right. O(log n) when balanced, O(n) when it degenerates into a line (insert sorted data and watch).',
      '- **Balanced trees** (red-black, AVL) prevent that. Java’s `TreeMap` and `TreeSet` are red-black trees with `floorKey`, `ceilingKey` and range views.',
      '- **B-trees** are wide and shallow, built for disk pages rather than RAM. You’ll build one in the Database track.',
      '- **Trie**: a tree of characters for prefix search (autocomplete).',
      '- DFS uses a stack (or recursion); BFS uses a queue.',
    ],
    quiz: [
      {
        q: 'Insert 1, 2, 3, 4, 5 in that order into a plain (unbalanced) BST. How many levels deep is it?',
        options: ['3', '5', '2', '1'],
        answer: 1,
        explain: 'Each key goes to the right of the previous one: a linked list in disguise.',
      },
      {
        q: 'Pricing tiers start at 0, 500 and 1000. Which `TreeMap` call finds the tier for 750?',
        options: ['`ceilingKey(750)`', '`floorKey(750)`', '`higherKey(750)`', '`get(750)`'],
        answer: 1,
        explain: '`floorKey` = the greatest key ≤ 750, which is 500.',
      },
      {
        q: 'Autocomplete for "pay…" across 1M words. Best fit?',
        options: ['HashMap', 'Trie', 'Stack', 'Heap'],
        answer: 1,
        explain: 'Walk to the "pay" node, then everything below it matches.',
      },
    ],
  },

  // ───────────── Database internals ─────────────
  {
    id: 'db-pages',
    track: 'db',
    module: 'db-storage',
    title: 'How a database stores rows',
    blurb: 'Pages, the buffer pool, clustered indexes',
    lesson: [
      'Databases don’t read rows, they read **pages** (InnoDB 16 KB, PostgreSQL 8 KB).',
      '- A page holds many rows. Reading one row from disk loads its whole page into the **buffer pool**, an in-memory cache of pages.',
      '- So the real cost of a query is roughly how many pages it touches.',
      '- InnoDB stores the table itself as a B+ tree ordered by primary key (a *clustered index*). Secondary indexes store the indexed value plus the primary key.',
      '- PostgreSQL keeps rows in a *heap* file wherever there’s room, and indexes point at their location.',
    ],
    quiz: [
      {
        q: 'About 100 rows fit in a page. A full scan of 10M rows reads roughly how many pages?',
        options: ['100', '10,000', '100,000', '10,000,000'],
        answer: 2,
        explain: '10,000,000 / 100 = 100,000 pages.',
      },
      {
        q: 'In InnoDB, a secondary index on `email` stores…',
        options: ['the full row', 'the email plus the primary key', 'only a row count', 'a hash of the row'],
        answer: 1,
        explain: 'A lookup by email finds the primary key, then reads the row from the clustered index. A *covering* index avoids that second step.',
      },
      {
        q: 'Why is the second run of the same query often much faster?',
        options: ['The SQL got compiled', 'Its pages are now in the buffer pool (RAM)', 'The database cached the SQL text', 'Indexes were rebuilt'],
        answer: 1,
        explain: 'RAM reads are orders of magnitude faster than disk reads.',
      },
    ],
  },
  {
    id: 'db-index',
    track: 'db',
    module: 'db-indexing',
    title: 'Indexes vs full scans',
    blurb: 'Turn a 100,000-page scan into a 4-page seek',
    sim: 'index',
    mission: 'Query the 10,000,000-row table while reading fewer than 10 pages.',
    lesson: [
      'Without a usable index the database must read every page: a **full table scan**, O(n).',
      '- A B+ tree index turns a lookup into a few page reads. Each index page holds hundreds of keys, so even 10M rows is only 3 or 4 levels.',
      '- An index only helps if the query can **seek** into its sorted order. `LIKE \'%1234\'` (leading wildcard) or `WHERE LOWER(email) = ...` on a plain index can’t.',
      '- Fix: store a **normalized** column (digits-only phone, lower-cased email), index it, and query it with `=`.',
      '- Check with `EXPLAIN`: `type: ALL` (MySQL) or `Seq Scan` (Postgres) means a full scan.',
    ],
    rails: 'Same in Rails: `add_index :staff, :phone_normalized`. `where("phone LIKE ?", "%#{x}")` can’t use it.',
    quiz: [
      {
        q: 'There’s an index on `phone`. Which query can seek with it?',
        options: ["`WHERE phone LIKE '%4567'`", "`WHERE phone LIKE '555%'`", "`WHERE REPLACE(phone, '-', '') = '5551234'`", '`WHERE phone + 0 = 5551234`'],
        answer: 1,
        explain: 'A fixed prefix maps to a contiguous range of the sorted index. Functions on the column and leading wildcards don’t.',
      },
      {
        q: 'Composite index on `(client_id, created_at)`. Which query benefits most?',
        options: ['`WHERE created_at > ?`', '`WHERE client_id = ? AND created_at > ?`', '`WHERE status = ?`', '`ORDER BY created_at` alone'],
        answer: 1,
        explain: 'Leftmost-prefix rule: the index is sorted by client_id first, then created_at within it.',
      },
      {
        q: 'What does an extra index cost?',
        options: ['Nothing', 'Slower writes and more storage, since every insert/update maintains it', 'Slower reads', 'A permanent table lock'],
        answer: 1,
        explain: 'Index the queries you actually run, not every column.',
      },
    ],
  },
  {
    id: 'db-btree',
    track: 'db',
    module: 'db-indexing',
    title: 'B+ trees',
    blurb: 'Build the index yourself and watch pages split',
    sim: 'btree',
    mission: 'Insert keys until the tree is 3 levels tall, then search for a key.',
    lesson: [
      'A **B+ tree** is the data structure behind almost every database index.',
      '- Each node is a page of sorted keys. Internal nodes hold *separator* keys that route a search; **all the values live in the leaves**.',
      '- Leaves are linked left to right, so range scans (`BETWEEN`, `ORDER BY`) just walk along the leaves.',
      '- Inserting into a full leaf **splits** it in two and pushes a separator up. If the parent overflows, it splits too. The tree only gets taller when the **root** splits, so it stays perfectly balanced.',
      '- With about 500 keys per page, 3 levels can index 125 million rows.',
    ],
    quiz: [
      {
        q: 'Why are database indexes B+ trees and not binary trees?',
        options: ['Binary trees can’t stay sorted', 'Wide nodes mean few levels, so few disk page reads', 'B+ trees use less CPU', 'Binary trees don’t allow duplicates'],
        answer: 1,
        explain: 'A binary tree over 10M keys is ~24 levels deep (24 page reads); a B+ tree is 3.',
      },
      {
        q: 'When does a B+ tree get taller?',
        options: ['On every insert', 'Whenever a leaf splits', 'Only when the root splits', 'On deletes'],
        answer: 2,
        explain: 'Growth happens at the top, which keeps all leaves at the same depth.',
      },
      {
        q: 'Why are the leaves linked?',
        options: ['Crash recovery', 'Fast range scans in key order', 'To save space', 'Locking'],
        answer: 1,
        explain: 'Find the start of the range once, then follow the links.',
      },
    ],
  },
  {
    id: 'db-wal',
    track: 'db',
    module: 'db-tx',
    title: 'Write-ahead log & crash recovery',
    blurb: 'Pull the plug mid-transfer and keep the money',
    sim: 'wal',
    mission: 'With the WAL on, crash in the middle of a transfer, recover, and keep A + B = 200.',
    lesson: [
      'Writing data pages directly is dangerous: crash between two writes and the change is half-done.',
      '- **Write-ahead logging:** first append the change to a sequential **log** and `fsync` it. Only then is the commit acknowledged. Data pages are written later.',
      '- On restart, **recovery** replays the log: it *redoes* committed transactions and *undoes* (or ignores) uncommitted ones.',
      '- Sequential log appends are fast; the random page writes are batched at checkpoints.',
      '- This gives the **D** (durability) and part of the **A** (atomicity) in ACID. Postgres calls it the WAL; InnoDB calls it the redo log.',
      'Try it with the WAL off first, crash between the two page writes, and see what happens to the money.',
    ],
    quiz: [
      {
        q: 'When is it safe to tell the client "payment committed"?',
        options: ['After updating the page in memory', 'After the COMMIT record is fsynced to the log', 'After the next checkpoint', 'When the transaction begins'],
        answer: 1,
        explain: 'Once COMMIT is durable, recovery can always rebuild the change.',
      },
      {
        q: 'During recovery, a transaction has log records but no COMMIT. What happens?',
        options: ['It is redone', 'It is rolled back / ignored', 'Recovery fails', 'It commits with a warning'],
        answer: 1,
        explain: 'No COMMIT means the client was never told it succeeded.',
      },
      {
        q: 'Why is appending to a log faster than updating data pages in place?',
        options: ['Logs are compressed', 'Sequential writes instead of random writes', 'Logs skip fsync', 'Logs live only in RAM'],
        answer: 1,
        explain: 'Disks (even SSDs) handle sequential writes far better than scattered ones.',
      },
    ],
  },
  {
    id: 'db-tx',
    track: 'db',
    module: 'db-tx',
    title: 'Transactions & isolation',
    blurb: 'ACID, anomalies, MVCC, lost updates',
    lesson: [
      '**ACID**: Atomicity, Consistency, Isolation, Durability.',
      '- Anomalies: **dirty read** (seeing uncommitted data), **non-repeatable read** (a row changes between two reads), **phantom** (new rows appear in a range), **lost update** (two read-modify-writes overwrite each other).',
      '- Levels: READ UNCOMMITTED < READ COMMITTED (Postgres default) < REPEATABLE READ (MySQL InnoDB default) < SERIALIZABLE.',
      '- **MVCC**: writers create new row versions, and readers see a consistent *snapshot* without blocking writers.',
      '- Lost updates need more: `SELECT ... FOR UPDATE`, optimistic locking with a `version` column, or one atomic `UPDATE ... SET balance = balance - 30 WHERE balance >= 30`.',
    ],
    rails: 'Optimistic locking is Rails’ `lock_version` column; `Payment.lock.find(id)` is `SELECT ... FOR UPDATE`.',
    quiz: [
      {
        q: 'Two staff save the same payment plan; the second silently overwrites the first. Which anomaly?',
        options: ['Dirty read', 'Phantom', 'Lost update', 'Deadlock'],
        answer: 2,
        explain: 'A `@Version` / `lock_version` column turns it into a detectable conflict.',
      },
      {
        q: 'MVCC lets readers…',
        options: ['skip indexes', 'read a consistent snapshot without blocking writers', 'write without locks', 'avoid the WAL'],
        answer: 1,
        explain: 'Each transaction sees the versions that were committed when its snapshot was taken.',
      },
      {
        q: 'Safest way to deduct 30 from a balance without it going negative under concurrency?',
        options: [
          'Read the balance in the app, check it, then UPDATE',
          '`UPDATE accounts SET balance = balance - 30 WHERE id = ? AND balance >= 30`, then check rows affected',
          'Use READ UNCOMMITTED',
          'Retry until it works',
        ],
        answer: 1,
        explain: 'Check and change happen in one atomic statement. 0 rows affected = insufficient funds.',
      },
    ],
  },
  {
    id: 'db-orm',
    track: 'db',
    module: 'db-app',
    title: 'ORMs, N+1 & pagination',
    blurb: 'What Hibernate and ActiveRecord do behind your back',
    lesson: [
      '- **N+1**: one query loads N parents, then touching an association in a loop fires N more.',
      '- Fixes: a join fetch (one query with a JOIN), batch loading (`WHERE parent_id IN (...)`), or a DTO query selecting only what the screen needs.',
      '- Hibernate `JOIN FETCH` / `@EntityGraph` ≈ Rails `eager_load`; `@BatchSize` ≈ `preload`.',
      '- `LazyInitializationException`: a lazy association was touched after the Hibernate session closed. Fetch what you need inside the transaction.',
      '- **Pagination**: `OFFSET 100000` still reads and throws away 100k rows. **Keyset** pagination (`WHERE id > :last ORDER BY id LIMIT 500`) costs the same at any depth.',
    ],
    rails: '`includes` picks preload or eager_load for you; `find_each` is keyset pagination.',
    quiz: [
      {
        q: '100 invoices loaded, then `invoice.getLineItems()` accessed lazily in a loop. How many queries?',
        options: ['1', '2', '101', '100'],
        answer: 2,
        explain: '1 for the invoices + 1 per invoice.',
      },
      {
        q: 'Page 2,000 of a listing with OFFSET is slow. Fix?',
        options: ['A bigger LIMIT', 'Keyset pagination on an indexed column', 'More RAM', 'SELECT *'],
        answer: 1,
        explain: 'Seek straight to the last seen key instead of skipping rows.',
      },
      {
        q: '`LazyInitializationException` means…',
        options: ['The database is down', 'A lazy association was accessed after the session/transaction closed', 'Too many joins', 'The entity has no id'],
        answer: 1,
        explain: 'Use JOIN FETCH / @EntityGraph, or do the work inside the @Transactional method and return a DTO.',
      },
    ],
  },

  // ───────────── System design ─────────────
  {
    id: 'sd-cache',
    track: 'sd',
    module: 'sd-scale',
    title: 'Caching',
    blurb: 'Cache-aside, invalidation, stampedes',
    lesson: [
      '- **Cache-aside** (most common): read from the cache; on a miss, read the DB and store the result with a TTL. On write, update the DB, then **delete** the cache key.',
      '- **Write-through**: write to cache and DB together. **Write-behind**: write to the cache and flush to the DB later (fast, riskier).',
      '- The hard parts: invalidation, stale reads, and the **stampede** (a hot key expires and 1,000 requests hit the DB at once; fix with request coalescing or jittered TTLs).',
      '- Cache what’s read often and changes rarely. Never cache card data or secrets.',
    ],
    quiz: [
      {
        q: 'In cache-aside, after updating a user’s address in the DB you should…',
        options: ['Do nothing', 'Delete the cached key', 'Extend the TTL', 'Flush the whole cache'],
        answer: 1,
        explain: 'The next read misses and loads the fresh value.',
      },
      {
        q: 'A popular key expires and the DB receives 5,000 identical queries. Name and fix?',
        options: ['Cache stampede; single-flight locking or jittered TTLs', 'Deadlock; restart', 'N+1; join fetch', 'Split brain; quorum'],
        answer: 0,
        explain: 'Let one request rebuild the value while the rest wait or serve the stale copy.',
      },
      {
        q: 'Worst caching candidate?',
        options: ['Product catalog', 'Currency list', 'An account balance used to approve a payment', 'Country codes'],
        answer: 2,
        explain: 'A stale balance can approve money that isn’t there. Read it from the source of truth.',
      },
    ],
  },
  {
    id: 'sd-ratelimit',
    track: 'sd',
    module: 'sd-reliability',
    title: 'Rate limiting',
    blurb: 'Token bucket in real time',
    sim: 'bucket',
    mission: 'Get rate-limited (429), wait for tokens to refill, then get through again.',
    lesson: [
      'Rate limiting protects your service and stops abuse such as card testing and brute-force logins.',
      '- **Token bucket**: holds up to *capacity* tokens and refills at *r* per second. Each request spends a token; an empty bucket returns HTTP **429 Too Many Requests**. Short bursts are allowed.',
      '- **Fixed window** (N per minute) is simple but allows double bursts at window edges; **sliding window** smooths that.',
      '- Across many servers, keep counters in **Redis** (atomic `INCR` + `EXPIRE`, or a Lua script).',
      '- Send a `Retry-After` header so well-behaved clients back off.',
    ],
    quiz: [
      {
        q: 'Capacity 5, refill 1/s, bucket full. A client sends 8 requests at once. How many succeed?',
        options: ['1', '5', '8', '0'],
        answer: 1,
        explain: 'Five tokens, five requests. The other three get 429.',
      },
      {
        q: 'Why keep rate-limit counters in Redis when you run 10 app servers?',
        options: ['It’s faster than local RAM', 'All servers must share the same counters', 'Redis encrypts requests', 'HTTP requires it'],
        answer: 1,
        explain: 'Otherwise each server allows the full limit and the real limit is 10×.',
      },
      {
        q: 'Weakness of fixed-window limiting?',
        options: ['Too much memory', 'Bursts at window boundaries can double the allowed rate', 'It can’t return 429', 'It needs a database'],
        answer: 1,
        explain: '100 requests at 0:59 and 100 more at 1:00 both pass.',
      },
    ],
  },
  {
    id: 'sd-sharding',
    track: 'sd',
    module: 'sd-scale',
    title: 'Sharding & consistent hashing',
    blurb: 'Add a server without reshuffling everything',
    sim: 'ring',
    mission: 'Add or remove a server and see consistent hashing move fewer keys than hash % N.',
    lesson: [
      'When one database can’t hold the data, **shard** it: split rows across servers by a key such as `client_id`.',
      '- Naive routing `hash(key) % N` breaks when N changes: almost every key moves.',
      '- **Consistent hashing** puts servers and keys on a ring; a key belongs to the next server clockwise. A new server only takes keys from its neighbour, about 1/N of them.',
      '- **Virtual nodes** (many points per server) even out the load. Toggle them and compare the key counts.',
      '- The cost: cross-shard queries and transactions get hard, so pick a shard key that keeps related data together.',
    ],
    quiz: [
      {
        q: 'With `hash % N`, going from 4 to 5 servers moves about…',
        options: ['20% of keys', '80% of keys', '0%', '50%'],
        answer: 1,
        explain: 'A key stays only if hash % 4 == hash % 5, which holds for about 1 in 5 keys.',
      },
      {
        q: 'Why virtual nodes?',
        options: ['Encryption', 'To spread each server’s share more evenly around the ring', 'To need fewer servers', 'Faster hashing'],
        answer: 1,
        explain: 'With one point each, the gaps between servers, and so their loads, vary wildly.',
      },
      {
        q: 'Payments sharded by `client_id`. Which query gets hard?',
        options: ['One client’s payments for a month', 'A report across all clients', 'One payment by id + client_id', 'Inserting a payment'],
        answer: 1,
        explain: 'It has to fan out to every shard and merge, so run it on a warehouse instead.',
      },
    ],
  },
  {
    id: 'sd-idempotency',
    track: 'sd',
    module: 'sd-reliability',
    title: 'Idempotency & retries',
    blurb: 'Retry safely without charging twice',
    lesson: [
      'Networks fail *after* the server did the work. If a client retries a charge, it must not be charged twice.',
      '- The client sends an **Idempotency-Key** header: one UUID per logical operation.',
      '- The server stores key → result (a unique index in the DB, or Redis `SET key NX` with a TTL). Same key again → return the stored result without re-executing.',
      '- Store the key in the **same transaction** as the payment, so one can’t exist without the other.',
      '- Retries: exponential backoff + jitter, a maximum attempt count, and retry only *safe* failures (timeouts, 503), never 400s.',
    ],
    quiz: [
      {
        q: 'The client timed out after the gateway charged the card, and retries with the same Idempotency-Key. The server should…',
        options: ['Charge again', 'Return the original result', 'Return 409 and do nothing', 'Refund'],
        answer: 1,
        explain: 'Same key = same operation = same answer.',
      },
      {
        q: 'Why add jitter to retry backoff?',
        options: ['Security', 'So thousands of clients don’t retry at the same instant', 'Faster retries', 'HTTP requires it'],
        answer: 1,
        explain: 'Synchronised retries hit a recovering service like a second outage.',
      },
      {
        q: 'Which operation is naturally idempotent?',
        options: ['POST /charges', 'PUT /plans/42 with the full new state', 'Incrementing a counter', 'Sending an email'],
        answer: 1,
        explain: 'Setting the same state twice leaves the same result.',
      },
    ],
  },
  {
    id: 'sd-queues',
    track: 'sd',
    module: 'sd-async',
    title: 'Queues, async work & the outbox',
    blurb: 'At-least-once delivery and the dual-write trap',
    lesson: [
      '- Move slow or flaky work (emails, webhooks, reports) off the request path into a **queue** (RabbitMQ, SQS, Kafka) processed by workers.',
      '- Most queues deliver **at least once**, so a message can arrive twice and consumers must be idempotent.',
      '- Failing messages retry, then land in a **dead-letter queue** for inspection.',
      '- **Dual-write problem**: saving to the DB and publishing to the queue are two systems, and one can fail. The **outbox pattern** writes the event to an `outbox` table in the same DB transaction, and a relay publishes it afterwards.',
    ],
    rails: 'Sidekiq is this pattern: a Redis queue, workers, retries and a dead set.',
    quiz: [
      {
        q: 'A consumer crashes after processing but before acking. With at-least-once delivery…',
        options: ['The message is lost', 'It is redelivered, so processing must be idempotent', 'The queue deletes it', 'The producer is notified'],
        answer: 1,
        explain: 'No ack = not done, as far as the broker knows.',
      },
      {
        q: 'The payment saved, but publishing "payment.settled" failed. Which pattern prevents this?',
        options: ['Two-phase commit everywhere', 'Transactional outbox', 'A bigger queue', 'Retrying the DB write'],
        answer: 1,
        explain: 'Event and payment commit together; publishing becomes a retryable background job.',
      },
      {
        q: 'Where do messages go after exhausting their retries?',
        options: ['They are dropped', 'A dead-letter queue', 'Back to the producer', 'The WAL'],
        answer: 1,
        explain: 'Alert on DLQ depth so failures don’t pile up silently.',
      },
    ],
  },
  {
    id: 'sd-boss',
    track: 'sd',
    module: 'sd-cases',
    title: 'Boss: design a payment API',
    quizSize: 5,
    blurb: 'Put every level together in one answer',
    lesson: [
      'Interviews reward a clear structure. For *design a payment API*:',
      '- **1. Requirements**: create a charge, refund, check status; ~100 req/s with 10× spikes; never double-charge; audit everything.',
      '- **2. API**: `POST /payments` (with Idempotency-Key), `GET /payments/{id}`, `POST /payments/{id}/refunds`, plus webhooks from the gateway.',
      '- **3. Data**: `payments` (id, client_id, amount as DECIMAL, currency, status, gateway_ref, version), `idempotency_keys`, `outbox`. Store gateway tokens, never raw card numbers.',
      '- **4. Flow**: validate → save PENDING + idempotency key in one transaction → call the gateway with a timeout → update status → outbox event → notification workers.',
      '- **5. Failures**: on a gateway timeout mark it UNKNOWN and reconcile with the gateway’s status API; retry with backoff; rate-limit per client.',
      '- **6. Scale & ops**: stateless app servers behind a load balancer, read replicas for reporting, keyset pagination, metrics and alerts on error rates.',
    ],
    quiz: [
      {
        q: 'The gateway call times out and you don’t know whether the card was charged. Best move?',
        options: ['Mark FAILED and let the user retry', 'Mark UNKNOWN/PENDING and reconcile with the gateway before any retry', 'Charge again', 'Refund blindly'],
        answer: 1,
        explain: 'Guessing either way risks a double charge or a lost payment.',
      },
      {
        q: 'Store money amounts as…',
        options: ['FLOAT', 'DOUBLE', 'DECIMAL (or integer minor units such as cents)', 'VARCHAR'],
        answer: 2,
        explain: 'Binary floating point can’t represent 0.1 exactly. In Java use `BigDecimal`.',
      },
      {
        q: 'Where should card numbers live in your database?',
        options: ['An encrypted column', 'Nowhere: store the gateway’s token', 'A hashed column', 'In logs, for debugging'],
        answer: 1,
        explain: 'Tokenization keeps raw card data off your systems and shrinks PCI scope.',
      },
      {
        q: 'Finance wants a heavy daily report. Where should it run?',
        options: ['The primary DB at peak time', 'A read replica or a data warehouse', 'Inside the request path', 'Redis'],
        answer: 1,
        explain: 'Keep heavy reads away from the database that takes payments.',
      },
    ],
  },
]

// Levels are grouped by module wherever they're shown, so order here only matters
// within a module: the original levels come first, then the newer batches in learning order.
export const LEVELS: Level[] = [
  ...CORE,
  ...dsBasics,
  ...dsArrays,
  ...dsStack,
  ...dsSearch,
  ...dsLinked,
  ...dsTrees,
  ...dsHeaps,
  ...dsGraphs,
  ...dsDp,
  ...dsPatterns,
  ...dsDesign,
  ...javaLang,
  ...javaStrings,
  ...javaOop,
  ...javaCollections,
  ...javaGenerics,
  ...javaFunctional,
  ...javaJvm,
  ...javaConcurrency,
  ...javaModern,
  ...sdBasics,
  ...sdScale,
  ...sdData,
  ...sdReliability,
  ...sdAsync,
  ...springCore,
  ...springAop,
  ...springTx,
  ...springWeb,
  ...springBoot,
  ...springSecurity,
  ...springJpa,
  ...springTesting,
  ...dbStorage,
  ...dbIndexing,
  ...dbSql,
  ...dbTx,
  ...dbScale,
  ...dbApp,
]
