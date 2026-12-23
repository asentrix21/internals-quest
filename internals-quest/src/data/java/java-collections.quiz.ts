import type { Question } from '../../types.ts'

// Quiz questions for java-collections, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'java-collections-tour': [
    {
      q: 'What does this print?',
      code: `List<String> roles = List.of("admin", "user");
System.out.println(roles.contains(null));`,
      options: ['false', 'true', 'It throws `NullPointerException`', 'Compile error'],
      answer: 2,
      explain: 'The immutable factory lists reject `null` everywhere, including `contains(null)`. An `ArrayList` would return `false` here.',
    },
    {
      q: 'What happens?',
      code: `List<String> ids = Arrays.asList("a", "b", "c");
ids.set(0, "z");
System.out.println(ids);
ids.add("d");`,
      options: [
        'Prints `[z, b, c]`, then `add` throws `UnsupportedOperationException`',
        'Prints `[z, b, c]`, then the list becomes `[z, b, c, d]`',
        '`set` throws `UnsupportedOperationException`',
        'Prints `[a, b, c]`, because `set` returns a copy',
      ],
      answer: 0,
      explain: '`Arrays.asList` is fixed-size, not immutable: `set` replaces in place, but anything that changes the size throws.',
    },
    {
      q: 'What does this print?',
      code: `int[] nums = {1, 2, 3};
System.out.println(Arrays.asList(nums).size());`,
      options: ['3', '0', 'Compile error', '1'],
      answer: 3,
      explain: 'Generics can’t hold primitives, so `T` is inferred as `int[]` and you get a `List<int[]>` with one element. Use `IntStream.of(nums).boxed().toList()` instead.',
    },
    {
      q: 'What does this print?',
      code: `String[] arr = {"x", "y"};
List<String> view = Arrays.asList(arr);
arr[0] = "z";
System.out.println(view);`,
      options: ['`[x, y]`', '`[z, y]`', 'It throws `ArrayStoreException`'],
      answer: 1,
      explain: 'The list wraps the original array without copying, so changes to the array show through the list and vice versa.',
    },
    {
      q: 'This config map is built at startup. What happens?',
      code: `Map<String, Integer> regionShards = Map.of(
    "eu", 1,
    "us", 2,
    "eu", 3);
System.out.println(regionShards);`,
      options: [
        'Prints `{eu=3, us=2}`: the last value wins',
        'Prints `{eu=1, us=2}`: the first value wins',
        'Compile error: duplicate key',
        'It throws `IllegalArgumentException: duplicate key: eu`',
      ],
      answer: 3,
      explain: '`Map.of` and `Set.of` check for duplicates at runtime and refuse them. A `HashMap` built with `put` would silently keep the last value.',
    },
    {
      q: 'A teammate changed `new ArrayList<>(List.of(...))` to plain `List.of(...)`. What breaks?',
      code: `List<String> names = List.of("cy", "al", "bo");
names.sort(Comparator.naturalOrder());
System.out.println(names);`,
      options: [
        'Nothing: `sort` returns a new list',
        '`sort` throws `UnsupportedOperationException`',
        'Compile error: immutable lists have no `sort` method',
        'It prints the names unsorted, because the call is ignored',
      ],
      answer: 1,
      explain: '`sort` is a mutator on `List`, so it compiles, but immutable lists throw at runtime. Sort a copy, or use `stream().sorted().toList()`.',
    },
    {
      q: 'What does this print?',
      code: `List<String> backing = new ArrayList<>(List.of("a"));
List<String> ro = Collections.unmodifiableList(backing);
List<String> copy = List.copyOf(backing);
backing.add("b");
System.out.println(ro.size() + " " + copy.size());`,
      options: ['1 1', '2 2', '2 1', '1 2'],
      answer: 2,
      explain: '`unmodifiableList` is a read-only **view** of `backing`, so it sees the new element. `List.copyOf` took a snapshot.',
    },
    {
      q: 'Why won’t a `HashMap` pass to a method that takes `Collection<?>`?',
      options: [
        '`Map` is a separate root interface; pass `keySet()`, `values()` or `entrySet()` instead',
        '`HashMap` isn’t generic enough to match `Collection<?>`',
        '`Collection` requires its elements to be `Comparable`',
        'It does pass: `HashMap` extends `AbstractCollection`',
      ],
      answer: 0,
      explain: 'A map stores pairs, so it doesn’t fit `Collection`’s `add(E)` model. Its views are the collections.',
    },
    {
      q: 'What is a `HashSet` underneath?',
      options: [
        'A sorted array searched with binary search',
        'An `ArrayList` that calls `contains` before each `add`',
        'A `HashMap` whose keys are the elements and whose values are one shared dummy object',
        'A red-black tree keyed by `hashCode()`',
      ],
      answer: 2,
      explain: 'That is why `HashSet` has the same O(1) costs and the same `equals`/`hashCode` contract as `HashMap`. `TreeSet` likewise wraps a `TreeMap`.',
    },
    {
      q: 'What does this print?',
      code: `List<Integer> fixed = List.of(1, 2);
List<Integer> mutable = new ArrayList<>(fixed);
System.out.println((List.copyOf(fixed) == fixed) + " " + (List.copyOf(mutable) == mutable));`,
      options: ['true false', 'false false', 'true true', 'false true'],
      answer: 0,
      explain: 'Copying an already-immutable list is pointless, so `List.copyOf` returns the same instance. A mutable source has to be copied.',
    },
    {
      q: 'Deduplicate a list of customer emails, keeping each one’s first-seen position. Best fit?',
      options: ['`HashSet`', '`TreeSet`', '`LinkedHashSet`', '`ArrayList` with a `contains` check before each `add`'],
      answer: 2,
      explain: '`LinkedHashSet` gives O(1) duplicate checks and keeps insertion order. `HashSet` loses the order, `TreeSet` sorts alphabetically, and the `contains` loop is O(n²).',
    },
    {
      q: 'You need a constant map with 12 entries. Which works?',
      options: [
        '`Map.of` with 12 key-value pairs',
        '`Map.ofEntries(Map.entry("k1", v1), ...)`',
        '`Collections.emptyMap()` followed by 12 `put` calls',
        '`Map.copyOf` with 12 arguments',
      ],
      answer: 1,
      explain: '`Map.of` has overloads for at most 10 pairs. `Map.ofEntries` takes varargs and has the same immutability and null rules.',
    },
    {
      q: 'An event bus exposes its listener list. Callers must not modify it, but should see listeners registered later. Best return value?',
      options: [
        '`List.copyOf(listeners)`',
        '`Collections.unmodifiableList(listeners)`',
        'The `listeners` field itself',
        '`new ArrayList<>(listeners)`',
      ],
      answer: 1,
      explain: 'A read-only view reflects later changes and blocks writes. Both copies are frozen at the moment of the call, and returning the field lets callers mutate it.',
    },
    {
      q: 'Why do `List.of`, `Set.of` and `Map.of` reject `null`?',
      options: [
        'The JVM can’t store `null` inside an array',
        '`null` has no `hashCode`, so the classes couldn’t compile',
        'It keeps serialized forms compatible with Java 8',
        '`null` makes results like `get(k) == null` ambiguous; failing at creation catches the bug where it starts',
      ],
      answer: 3,
      explain: 'Rejecting `null` up front removes the "absent or null value?" ambiguity and lets the implementations skip null checks.',
    },
    {
      q: 'Printing the same `Map.of(...)` shows a different key order on different JVM runs. Why?',
      options: [
        'The JDK salts the layout per JVM start, on purpose, so nobody depends on an unspecified order',
        'The garbage collector moves entries between runs',
        'It is a hash-collision bug fixed in later JDKs',
        'Thread scheduling decides which entry prints first',
      ],
      answer: 0,
      explain: 'The order was never part of the contract. Randomising it makes order-dependent code fail early; use `LinkedHashMap` or `TreeMap` when order matters.',
    },
  ],
  'java-arraylist': [
    {
      q: 'What does this print?',
      code: `List<Integer> ids = new ArrayList<>(List.of(10, 20, 1));
ids.remove(1);
System.out.println(ids);`,
      options: ['`[10, 20]`', '`[10, 1]`', '`[20, 1]`', 'It throws `IndexOutOfBoundsException`'],
      answer: 1,
      explain: '`remove(int)` is an exact match for the literal `1`, so it wins over `remove(Object)` and removes the element at index 1.',
    },
    {
      q: 'Same data, but the variable type changed. What does this print?',
      code: `Collection<Integer> ids = new ArrayList<>(List.of(10, 20, 1));
ids.remove(1);
System.out.println(ids);`,
      options: ['`[10, 1]`', '`[20, 1]`', '`[10, 20]`', 'Compile error'],
      answer: 2,
      explain: '`Collection` only has `remove(Object)`, so `1` is boxed and the value 1 is removed. Overloads are chosen from the static type at compile time.',
    },
    {
      q: 'What does this print?',
      code: `List<String> tags = new ArrayList<>(List.of("a", "b", "c"));
for (String t : tags) {
    if (t.equals("b")) tags.remove(t);
}
System.out.println(tags);`,
      options: ['It throws `ConcurrentModificationException`', '`[a]`', '`[a, b, c]`', '`[a, c]`'],
      answer: 3,
      explain: 'Removing the second-to-last element makes `size` equal the cursor, so `hasNext()` returns false and the loop ends without the CME check. `"c"` is silently never visited.',
    },
    {
      q: 'This is meant to remove all even numbers. What does it print?',
      code: `List<Integer> nums = new ArrayList<>(List.of(2, 4, 5));
for (int i = 0; i < nums.size(); i++) {
    if (nums.get(i) % 2 == 0) nums.remove(i);
}
System.out.println(nums);`,
      options: ['`[5]`', 'It throws `ConcurrentModificationException`', '`[4, 5]`', 'It throws `IndexOutOfBoundsException`'],
      answer: 2,
      explain: 'After removing index 0, the `4` slides into index 0 and `i++` skips it. No iterator is involved, so no CME. Fix: `nums.removeIf(n -> n % 2 == 0)`.',
    },
    {
      q: 'What does this print?',
      code: `List<String> l = new ArrayList<>(List.of("a", "b", "c"));
for (String s : l) {
    l.set(0, "z");
}
System.out.println(l);`,
      options: ['`[z, b, c]`', 'It throws `ConcurrentModificationException`', '`[a, b, c]`'],
      answer: 0,
      explain: '`set` replaces an element without changing the size, so it doesn’t touch `modCount`. Only structural changes trip the fail-fast check.',
    },
    {
      q: 'What happens on the last line?',
      code: `List<Integer> all = new ArrayList<>(List.of(1, 2, 3));
List<Integer> page = all.subList(0, 2);
all.add(4);
System.out.println(page.size());`,
      options: ['Prints 2', 'Prints 3', 'It throws `ConcurrentModificationException`', 'It throws `IndexOutOfBoundsException`'],
      answer: 2,
      explain: 'A `subList` is a view that checks the parent’s `modCount`. A structural change to the parent invalidates it. Copy the page with `List.copyOf` if you keep it.',
    },
    {
      q: 'Thread A loops over a `Collections.synchronizedList` while thread B calls `add`. A sometimes gets `ConcurrentModificationException`. What is missing?',
      options: [
        'Mark the list field `volatile`',
        'Wrap the whole loop in `synchronized (list) { ... }`',
        'Iterate with `list.stream().forEach` instead',
        'Nothing; `synchronizedList` makes iteration safe, so it is a JVM bug',
      ],
      answer: 1,
      explain: 'Each method call is locked, but a loop is many calls. The Javadoc requires you to hold the list’s own lock for the whole iteration.',
    },
    {
      q: '`new ArrayList<>()`, then 11 calls to `add`. How many backing arrays are allocated (not counting the shared empty array)?',
      options: ['2', '1', '11', '4'],
      answer: 0,
      explain: 'The first `add` allocates 10 slots; the 11th finds it full and grows it to 15 (`10 + (10 >> 1)`). Presizing with `new ArrayList<>(n)` avoids the regrowth.',
    },
    {
      q: 'How does a for-each loop over an `ArrayList` detect that the list changed?',
      options: [
        'It compares a snapshot copy of the contents on every step',
        'The JVM traps writes to the backing array',
        'It holds a lock on the list for the whole loop',
        'The iterator compares its `expectedModCount` with the list’s `modCount` in `next()`',
      ],
      answer: 3,
      explain: 'Every `add`, `remove` or `clear` increments `modCount`. A mismatch means someone other than the iterator changed the structure.',
    },
    {
      q: 'Which call does **not** increment `modCount`?',
      options: ['`add(x)`', '`remove(0)`', '`set(0, x)`', '`clear()`'],
      answer: 2,
      explain: '`modCount` counts structural changes (size changes). `set` replaces one slot in place.',
    },
    {
      q: 'Why is `list.removeIf(pred)` better than calling `list.remove(i)` for each match in a loop?',
      options: [
        '`removeIf` runs on multiple threads',
        '`removeIf` marks the matches and compacts the array in one O(n) pass; each `remove(i)` shifts the tail, so the loop is O(n²)',
        '`remove(i)` allocates a new array every time',
        '`removeIf` skips the `equals` calls that `remove(i)` makes',
      ],
      answer: 1,
      explain: 'Each `remove(i)` does an `arraycopy` of everything after `i`. `removeIf` moves each survivor at most once.',
    },
    {
      q: 'Delete the elements at indexes 100 to 199 of a large `ArrayList`, in place. Best call?',
      options: [
        '`list.subList(100, 200).clear()`',
        'Call `list.remove(100)` 100 times',
        'Loop `i` from 100 to 199 calling `list.remove(i)`',
        'Copy everything else into a new list and reassign it',
      ],
      answer: 0,
      explain: 'Clearing a `subList` view removes the range from the parent with one shift. Removing one at a time shifts the tail 100 times, and the `remove(i)` loop also skips every other element.',
    },
    {
      q: 'A list of listeners is read on every event, changed rarely, and a listener may unregister itself during the callback. Best type?',
      options: ['`ArrayList`', '`Collections.synchronizedList(new ArrayList<>())`', '`CopyOnWriteArrayList`', '`LinkedList`'],
      answer: 2,
      explain: 'Writes copy the array, so each iteration walks a stable snapshot and never throws CME. That costs a copy per write, which is fine when writes are rare.',
    },
    {
      q: 'You are loading exactly 2 million rows into a list. What is the cheapest change?',
      options: [
        'Use `new ArrayList<>(2_000_000)`',
        'Use a `LinkedList` so nothing is ever copied',
        'Call `trimToSize()` after every `add`',
        'Use `Arrays.asList` and add to it',
      ],
      answer: 0,
      explain: 'Presizing allocates once and skips about 30 grow-and-copy steps. `LinkedList` allocates a node per row, `trimToSize` per add makes it O(n²), and `Arrays.asList` can’t grow.',
    },
    {
      q: 'Why does `ArrayList` grow by a factor (1.5×) instead of adding a fixed 10 slots each time?',
      options: [
        'To keep the capacity a power of two',
        'Because 1.5 matches the JVM’s page size',
        'So that `get(i)` stays O(1)',
        'With fixed-size growth, n adds would copy O(n²) elements in total; geometric growth keeps `add` amortised O(1)',
      ],
      answer: 3,
      explain: 'Copies at 10, 15, 22, 33… form a geometric series whose sum is a constant times n. Fixed steps of 10 would copy roughly n²/20 elements.',
    },
  ],
  'java-deque': [
    {
      q: 'What does this print?',
      code: `Stack<Integer> s = new Stack<>();
Deque<Integer> d = new ArrayDeque<>();
for (int i = 1; i <= 3; i++) {
    s.push(i);
    d.push(i);
}
System.out.println(s + " " + d);`,
      options: ['`[1, 2, 3] [1, 2, 3]`', '`[3, 2, 1] [3, 2, 1]`', '`[1, 2, 3] [3, 2, 1]`', '`[3, 2, 1] [1, 2, 3]`'],
      answer: 2,
      explain: '`Stack` is a `Vector` that pushes onto the end, so it prints bottom-first. `ArrayDeque.push` adds at the head, so it prints top-first.',
    },
    {
      q: 'What does this print?',
      code: `Deque<Integer> d = new ArrayDeque<>();
d.push(1);
d.offer(2);
d.push(3);
System.out.println(d + " " + d.pollLast());`,
      options: ['`[3, 1, 2] 2`', '`[1, 2, 3] 3`', '`[3, 2, 1] 1`', '`[2, 1, 3] 3`'],
      answer: 0,
      explain: '`push` is `addFirst` and `offer` is `addLast`: [1], then [1, 2], then [3, 1, 2]. `pollLast` takes the tail, 2.',
    },
    {
      q: 'What happens?',
      code: `Deque<String> d = new ArrayDeque<>();
d.offer(null);
System.out.println("ok");`,
      options: ['Prints `ok`', 'It throws `NullPointerException`', '`offer` returns false and it prints `ok`', 'Compile error'],
      answer: 1,
      explain: '`ArrayDeque` forbids null elements, because `poll` and `peek` use `null` to mean "empty".',
    },
    {
      q: 'What does this print?',
      code: `Deque<String> d = new LinkedList<>();
d.offer(null);
d.offer("x");
System.out.println(d.poll() + " " + d.size());`,
      options: ['`x 1`', 'It throws `NullPointerException`', '`null 2`', '`null 1`'],
      answer: 3,
      explain: '`LinkedList` accepts null, so `poll` really removes and returns a null element. That makes "`poll() == null` means empty" unreliable.',
    },
    {
      q: 'This was meant to be a breadth-first traversal. What does it print?',
      code: `Map<String, List<String>> g = Map.of(
    "A", List.of("B", "C"), "B", List.of("D"),
    "C", List.of(), "D", List.of());
Deque<String> q = new ArrayDeque<>();
q.push("A");
List<String> order = new ArrayList<>();
while (!q.isEmpty()) {
    String n = q.poll();
    order.add(n);
    for (String nb : g.get(n)) q.push(nb);
}
System.out.println(order);`,
      options: ['`[A, B, C, D]`', '`[A, C, B, D]`', '`[A, B, D, C]`', '`[D, C, B, A]`'],
      answer: 1,
      explain: '`push` adds at the head and `poll` reads the head, so it behaves as a stack: depth-first order. Use `offer` to add at the tail.',
    },
    {
      q: 'What happens?',
      code: `Deque<Integer> stack = new ArrayDeque<>(List.of(1, 2));
int sum = 0;
while (true) {
    Integer x = stack.pop();
    if (x == null) break;
    sum += x;
}
System.out.println(sum);`,
      options: ['Prints 3', 'An infinite loop', 'It throws `NoSuchElementException`', 'It throws `NullPointerException`'],
      answer: 2,
      explain: '`pop` (like `remove`) throws on an empty deque; it never returns null. Use `poll()` for the null-returning version, or loop on `!stack.isEmpty()`.',
    },
    {
      q: 'This loop takes seconds for 100,000 orders. Why?',
      code: `List<Order> orders = new LinkedList<>(loadOrders());
long total = 0;
for (int i = 0; i < orders.size(); i++) {
    total += orders.get(i).amountCents();
}`,
      options: [
        '`size()` walks the whole list on every check',
        '`get(i)` walks node by node from the nearer end, so the loop is O(n²)',
        'Unboxing `amountCents()` on every step',
        '`LinkedList` methods are synchronized',
      ],
      answer: 1,
      explain: '`LinkedList` has no index, so each `get(i)` is O(n). `size()` is a stored field. Use for-each, or an `ArrayList`.',
    },
    {
      q: 'What does `ArrayDeque.addFirst(x)` do internally?',
      options: [
        'Shifts every element one slot to the right',
        'Allocates a node and links it in front of the head',
        'Moves `head` one slot left, wrapping round to the array’s end, and writes `x` there',
        'Copies the array into a new one every time',
      ],
      answer: 2,
      explain: 'It is a circular buffer: both ends move by adjusting an index, so nothing shifts. It copies only when the array is full.',
    },
    {
      q: 'On a 64-bit JVM with default compressed pointers, roughly what does each element cost in the collection’s own structure?',
      options: [
        'Both cost one 4-byte reference',
        '`LinkedList`: a 24-byte node; `ArrayDeque`: a 4-byte array slot',
        '`ArrayDeque` costs more, because it keeps a node per slot',
        '`LinkedList`: 4 bytes; `ArrayDeque`: 24 bytes',
      ],
      answer: 1,
      explain: 'A `LinkedList.Node` has a 12-byte header plus `item`, `prev` and `next` references. `ArrayDeque` only stores a reference in an array slot (plus some spare capacity).',
    },
    {
      q: 'Why does every `Stack.push` take a lock, even in single-threaded code?',
      options: [
        '`Stack` extends `Vector`, whose methods are `synchronized`',
        'The JVM locks every collection by default',
        '`push` calls `System.arraycopy`, which locks',
        'It doesn’t: only `pop` is synchronized',
      ],
      answer: 0,
      explain: 'It dates from Java 1.0, when thread safety was baked into each method. The JIT can sometimes elide the lock, but the design also leaks `Vector` methods like `get(i)`.',
    },
    {
      q: 'Web request threads hand jobs to one background worker thread, with at most 1,000 pending. Best fit?',
      options: ['`ArrayDeque`', '`LinkedList`', '`ArrayBlockingQueue`', '`Stack`'],
      answer: 2,
      explain: 'It is thread-safe, bounded, and lets the worker block on `take()` until work arrives. `ArrayDeque` and `LinkedList` are not thread-safe.',
    },
    {
      q: 'A single-threaded editor needs an undo stack. Best choice?',
      options: [
        '`ArrayDeque` used with `push`/`pop`',
        '`java.util.Stack`',
        '`LinkedList` used with `add` and `get(size() - 1)`',
        '`PriorityQueue`',
      ],
      answer: 0,
      explain: '`ArrayDeque` is the recommended stack: O(1) at the head, no locking, compact memory. `Stack` works but is legacy.',
    },
    {
      q: 'Which requirement is a real reason to pick `LinkedList` over `ArrayDeque`?',
      options: [
        'You want O(1) `offer` and `poll`',
        'You want faster iteration',
        'You want less memory per element',
        'The queue must hold `null` elements',
      ],
      answer: 3,
      explain: '`ArrayDeque` already gives O(1) at both ends, iterates faster and uses less memory. Allowing `null` is one of the few things only `LinkedList` offers.',
    },
    {
      q: 'Why does `ArrayDeque` refuse `null` elements?',
      options: [
        'Arrays in Java can’t contain null',
        'Its `hashCode` would fail on null',
        '`poll` and `peek` return `null` to mean "empty", so a null element would be indistinguishable from an empty deque',
        'For compatibility with `Stack`',
      ],
      answer: 2,
      explain: 'Banning null keeps the special return value unambiguous. Java arrays can hold null; it is a design choice, not a limitation.',
    },
    {
      q: 'A list gets frequent inserts at random positions. Why does `ArrayList` usually still beat `LinkedList`?',
      options: [
        '`LinkedList` re-sorts itself after each insert',
        '`ArrayList` inserts in the middle are O(1)',
        '`LinkedList` inserts are O(n log n)',
        '`LinkedList` must first walk O(n) nodes to reach the position, and pointer chasing is slower than `ArrayList`’s one contiguous `arraycopy` shift',
      ],
      answer: 3,
      explain: 'The O(1) relink only helps when you are already at the position, e.g. with a `ListIterator`. Finding it costs O(n) cache misses.',
    },
  ],
  'java-treemap': [
    {
      q: 'What does this print?',
      code: `TreeMap<Integer, String> m = new TreeMap<>(Map.of(10, "a", 20, "b", 30, "c"));
System.out.println(m.floorKey(20) + " " + m.lowerKey(20) + " "
    + m.ceilingKey(25) + " " + m.higherKey(30));`,
      options: ['`20 10 30 null`', '`10 10 30 30`', '`20 20 30 null`', '`10 null 20 30`'],
      answer: 0,
      explain: '`floor` and `ceiling` include the key itself; `lower` and `higher` are strict. Nothing is above 30, so `higherKey` returns null.',
    },
    {
      q: 'What does this print?',
      code: `TreeMap<Integer, String> m = new TreeMap<>(Map.of(10, "a", 20, "b", 30, "c"));
System.out.println(m.headMap(20) + " " + m.tailMap(20) + " " + m.subMap(10, 30));`,
      options: [
        '`{10=a, 20=b} {30=c} {10=a, 20=b, 30=c}`',
        '`{10=a} {20=b, 30=c} {10=a, 20=b}`',
        '`{10=a} {30=c} {20=b}`',
        '`{10=a, 20=b} {20=b, 30=c} {10=a, 20=b}`',
      ],
      answer: 1,
      explain: 'Like a Java range, the start is inclusive and the end exclusive: `headMap` excludes 20, `tailMap` includes it, `subMap(10, 30)` stops before 30.',
    },
    {
      q: 'What happens?',
      code: `TreeMap<Integer, String> m = new TreeMap<>(Map.of(10, "a", 20, "b", 30, "c"));
SortedMap<Integer, String> low = m.headMap(20);
m.put(5, "e");
System.out.println(low);
low.put(25, "x");`,
      options: [
        'Prints `{10=a}`, then the put succeeds',
        'Prints `{5=e, 10=a}`, then the put succeeds',
        'Prints `{10=a}`, then `IllegalArgumentException`',
        'Prints `{5=e, 10=a}`, then `IllegalArgumentException`',
      ],
      answer: 3,
      explain: 'The view is backed by the tree, so it sees 5. Writing 25 through a view that only covers keys below 20 throws "key out of range".',
    },
    {
      q: 'What does this print?',
      code: `Set<String> names = new TreeSet<>(Comparator.comparingInt(String::length));
names.add("bob");
names.add("amy");
names.add("al");
System.out.println(names + " " + names.size() + " " + names.contains("zed"));`,
      options: ['`[al, amy, bob] 3 false`', '`[al, bob] 2 false`', '`[al, bob] 2 true`', '`[al, amy, bob] 3 true`'],
      answer: 2,
      explain: 'The comparator says "amy" equals "bob" (same length), so the set treats it as a duplicate and drops it. `contains("zed")` also finds a 3-letter match.',
    },
    {
      q: 'What does this print?',
      code: `List<Integer> l = new ArrayList<>(List.of(1, Integer.MIN_VALUE, 0));
l.sort((x, y) -> x - y);
System.out.println(l);`,
      options: ['`[-2147483648, 0, 1]`', '`[0, 1, -2147483648]`', '`[1, 0, -2147483648]`', 'It throws `ArithmeticException`'],
      answer: 1,
      explain: '`1 - Integer.MIN_VALUE` overflows to a negative number, so the comparator claims 1 sorts before `MIN_VALUE`. Java int arithmetic wraps silently. Use `Integer::compare`.',
    },
    {
      q: 'What does this print?',
      code: `record User(String name, int age) {}
List<User> us = new ArrayList<>(List.of(
    new User("amy", 30), new User("bob", 30), new User("cat", 25)));
us.sort(Comparator.comparingInt(User::age)
    .thenComparing(User::name)
    .reversed());
System.out.println(us.stream().map(User::name).toList());`,
      options: ['`[amy, bob, cat]`', '`[cat, amy, bob]`', '`[cat, bob, amy]`', '`[bob, amy, cat]`'],
      answer: 3,
      explain: '`reversed()` flips the whole chain built so far, so both age and name are descending. For age-descending with names ascending, call `reversed()` before `thenComparing`.',
    },
    {
      q: 'Does this compile?',
      code: `record User(String name, int age) {}
List<User> users = new ArrayList<>();
users.sort(Comparator.comparing(u -> u.age()).reversed());`,
      options: [
        'Yes, and it sorts by age descending',
        'No: `u` is inferred as `Object`, so `u.age()` is not found',
        'Yes, but it throws `ClassCastException` at runtime',
        'No: `Comparator` has no `reversed()` method',
      ],
      answer: 1,
      explain: 'Java does not push the target type through the chained `.reversed()` call, so the lambda has no type to go on. Use `User::age` or `(User u) -> u.age()`.',
    },
    {
      q: 'What happens?',
      code: `record Order(long id) {}
Set<Order> orders = new TreeSet<>();
orders.add(new Order(1));
System.out.println(orders);`,
      options: [
        'Compile error: `Order` is not `Comparable`',
        'Prints `[Order[id=1]]`, sorted by the record components',
        'It throws `ClassCastException` on `add`',
        'Prints `[Order[id=1]]`, ordered by `hashCode`',
      ],
      answer: 2,
      explain: '`TreeSet<E>` doesn’t require `E extends Comparable` at compile time, because you might pass a comparator. With none, it casts the key to `Comparable` on the first add and fails.',
    },
    {
      q: 'What does this print?',
      code: `var hash = new HashSet<BigDecimal>();
var tree = new TreeSet<BigDecimal>();
for (String v : List.of("1.0", "1.00")) {
    hash.add(new BigDecimal(v));
    tree.add(new BigDecimal(v));
}
System.out.println(hash.size() + " " + tree.size());`,
      options: ['`1 1`', '`2 2`', '`1 2`', '`2 1`'],
      answer: 3,
      explain: '`BigDecimal.equals` compares scale too, so `1.0` and `1.00` are different to the `HashSet`. `compareTo` says they are equal, and the `TreeSet` only asks `compareTo`.',
    },
    {
      q: 'How does `TreeMap.get(k)` decide it has found the key?',
      options: [
        '`compareTo` (or the comparator) returns 0',
        '`equals` returns true',
        '`hashCode` and `equals` both match',
        'The two references are the same object',
      ],
      answer: 0,
      explain: 'It walks the tree using only the comparison result: negative goes left, positive goes right, zero is a match.',
    },
    {
      q: 'You insert keys 1 to 1,000,000 in ascending order. Why doesn’t `TreeMap` degrade into a linked list?',
      options: [
        'It buffers inserts and sorts them in batches',
        'It switches to a hash table above 64 keys',
        'Red-black rules, restored with recolouring and rotations after each insert, keep the height O(log n)',
        'It caches the most recent lookup',
      ],
      answer: 2,
      explain: 'A plain BST fed sorted keys becomes a chain of depth n. The red-black invariants bound the height at about 2 log₂ n.',
    },
    {
      q: 'What happens?',
      code: `TreeMap<String, Integer> m = new TreeMap<>();
m.put("a", null);
System.out.println(m);
m.put(null, 1);`,
      options: [
        'Prints `{a=null}`, then `NullPointerException`',
        '`NullPointerException` on the first `put`',
        'Prints `{a=null}`, then the map becomes `{null=1, a=null}`',
        'Prints `{}`: null values are dropped',
      ],
      answer: 0,
      explain: 'Values may be null. A null key can’t be compared with natural ordering, so `put(null, ...)` throws, even on an empty map. `Comparator.nullsFirst` allows it.',
    },
    {
      q: 'Jobs are stored by run time and never removed. Given any timestamp `t`, find the first job at or after `t`. Best fit?',
      options: [
        '`PriorityQueue<Job>` and `peek()`',
        '`HashMap<Instant, Job>` and `get(t)`',
        '`TreeMap<Instant, Job>` and `ceilingEntry(t)`',
        '`LinkedHashMap<Instant, Job>` in insertion order',
      ],
      answer: 2,
      explain: '`ceilingEntry` answers "least key ≥ t" in O(log n) for any `t`. A heap only gives the overall minimum, and `get` needs an exact match.',
    },
    {
      q: 'Many threads read and update a sorted price book and need `floorKey` lookups without one global lock. Best fit?',
      options: [
        '`Collections.synchronizedSortedMap(new TreeMap<>())`',
        '`ConcurrentHashMap`',
        '`ConcurrentSkipListMap`',
        '`TreeMap`',
      ],
      answer: 2,
      explain: 'A skip list gives sorted, navigable access with lock-free concurrent reads and writes. The synchronized wrapper works but serialises every call, and `ConcurrentHashMap` has no ordering.',
    },
    {
      q: 'Why does the `Comparable` Javadoc strongly recommend that `compareTo` be consistent with `equals`?',
      options: [
        'The compiler rejects classes where they disagree',
        '`HashSet` calls `compareTo` to find duplicates',
        '`List.sort` throws whenever they disagree',
        'Sorted sets and maps use only `compareTo`, so an inconsistent order silently merges distinct elements and breaks the `Set` contract',
      ],
      answer: 3,
      explain: 'A `TreeSet` that treats two unequal objects as one behaves differently from a `HashSet` holding the same objects. `BigDecimal` is the standard example.',
    },
  ],
}
