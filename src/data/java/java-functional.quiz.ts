import type { Question } from '../../types.ts'

// Quiz questions for java-functional, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'java-lambdas': [
    {
      q: 'Does this compile?',
      code: `int count = 0;
List.of("a", "b").forEach(s -> count++);
System.out.println(count);`,
      options: [
        'Yes, it prints 2',
        'Yes, it prints 0 because the lambda changes a copy',
        'No: `count` must be final or effectively final',
        'No: `forEach` needs a `Function`, not a lambda',
      ],
      answer: 2,
      explain: 'Captured locals cannot be reassigned, inside or outside the lambda. Use `list.size()`, a stream `count()`, or an `AtomicInteger`.',
    },
    {
      q: 'What does `new Outer().go()` print?',
      code: `class Outer {
  public String toString() { return "Outer"; }
  void go() {
    Runnable lam = () -> System.out.println(this);
    Runnable anon = new Runnable() {
      public void run() { System.out.println(this); }
      public String toString() { return "Anon"; }
    };
    lam.run();
    anon.run();
  }
}`,
      options: ['Outer then Anon', 'Outer then Outer', 'Anon then Anon', 'A lambda class name, then Anon'],
      answer: 0,
      explain: 'A lambda does not introduce a new `this`, so it sees the enclosing `Outer`. Inside an anonymous class, `this` is the anonymous object.',
    },
    {
      q: 'What does this print?',
      code: `Function<Integer, Integer> plus1 = x -> x + 1;
Function<Integer, Integer> times2 = x -> x * 2;
System.out.println(plus1.andThen(times2).apply(3) + " "
    + plus1.compose(times2).apply(3));`,
      options: ['7 8', '8 8', '8 7', '7 7'],
      answer: 2,
      explain: '`andThen` runs `plus1` first: (3 + 1) × 2 = 8. `compose` runs its argument first: 3 × 2 + 1 = 7.',
    },
    {
      q: 'What does this print?',
      code: `String name = null;
Supplier<Integer> a = () -> name.length();
System.out.println("a ok");
Supplier<Integer> b = name::length;
System.out.println("b ok");`,
      options: [
        'a ok, then b ok',
        'a ok, then a NullPointerException',
        'A NullPointerException before anything prints',
        'It does not compile: `name` is null',
      ],
      answer: 1,
      explain: 'A bound method reference evaluates its receiver when it is created, so `name::length` throws at once. The lambda only dereferences `name` when `get()` runs.',
    },
    {
      q: 'Why does this not compile?',
      code: `List<String> bodies = paths.stream()
    .map(p -> Files.readString(p))
    .toList();`,
      options: [
        '`Files.readString` throws `IOException`, and `Function.apply` declares no checked exceptions',
        '`map` cannot take a lambda that calls a static method',
        '`toList()` needs a `Collectors` argument',
        '`p` is not effectively final',
      ],
      answer: 0,
      explain: 'Lambdas can only throw the checked exceptions the functional method declares. Catch and wrap in `UncheckedIOException`, or define your own interface with `throws IOException`.',
    },
    {
      q: 'What is wrong with this local variable?',
      code: `Function<Integer, Integer> fact =
    n -> n <= 1 ? 1 : n * fact.apply(n - 1);
System.out.println(fact.apply(5));`,
      options: [
        'Nothing: it prints 120',
        'It overflows the stack for 5',
        'It compiles but `fact` is null inside the lambda, so it throws',
        'It does not compile: `fact` might not have been initialized',
      ],
      answer: 3,
      explain: 'A local is not definitely assigned inside its own initializer, so the lambda cannot read it. Write a normal recursive method, or use a field.',
    },
    {
      q: 'What does `javac` produce for a lambda like `o -> o.paid()`?',
      options: [
        'A separate `Outer$1.class` file, like an anonymous class',
        'A private synthetic method plus an `invokedynamic` call site bootstrapped by `LambdaMetafactory`',
        'A `java.lang.reflect.Proxy` created on each call',
        'Bytecode copied inline into every place the lambda is used',
      ],
      answer: 1,
      explain: 'The body moves to a method like `lambda$main$0`. The first time the call site runs, `LambdaMetafactory` spins a hidden class that implements the interface and calls that method.',
    },
    {
      q: 'On JDK 21 with default settings, what does this print?',
      code: `static Runnable make() { return () -> {}; }
static Runnable make(int n) { return () -> System.out.println(n); }

System.out.println(make() == make());
System.out.println(make(1) == make(1));`,
      options: ['true then false', 'false then false', 'true then true', 'false then true'],
      answer: 0,
      explain: 'A non-capturing lambda is linked once and the same instance is reused. A capturing lambda creates a new object holding `n` each time. The spec does not promise either, so never rely on lambda identity.',
    },
    {
      q: '`Comparator<T>` declares two abstract methods, `compare` and `equals`. Why is it still a functional interface?',
      options: [
        'Because it is annotated with `@FunctionalInterface`',
        'Because `equals` is a default method in `Comparator`',
        'Abstract methods that match public `Object` methods do not count; only `compare` does',
        'Functional interfaces may have up to two abstract methods',
      ],
      answer: 2,
      explain: 'Every implementation inherits `equals` from `Object`, so it is not really abstract. The annotation only asks the compiler to check the rule; it does not create it.',
    },
    {
      q: 'What does this print?',
      code: `BiFunction<String, String, Boolean> f = String::startsWith;
System.out.println(f.apply("order-1", "order"));`,
      options: ['false', 'true', 'It does not compile: `startsWith` takes one argument', 'It throws at runtime'],
      answer: 1,
      explain: 'An unbound instance method reference uses its first argument as the receiver: `(a, b) -> a.startsWith(b)`, so `"order-1".startsWith("order")`.',
    },
    {
      q: 'A hot path sums the item count of millions of orders through a helper that takes a function. Which parameter type avoids boxing each result?',
      options: ['`Function<Order, Integer>`', '`Supplier<Integer>`', '`ToIntFunction<Order>`', '`UnaryOperator<Order>`'],
      answer: 2,
      explain: '`ToIntFunction.applyAsInt` returns a primitive `int`. `Function<Order, Integer>` boxes every value into an `Integer`.',
    },
    {
      q: 'A logging helper should build its expensive message only when debug logging is on. What should the message parameter be?',
      options: ['`String`', '`Supplier<String>`', '`Consumer<String>`', '`Predicate<String>`'],
      answer: 1,
      explain: 'A `Supplier` defers the work: the helper calls `get()` only after checking the level. A `String` argument is built before the call, every time.',
    },
    {
      q: 'Your retry helper takes a lambda that calls a client method throwing the checked `IOException`. What fits best?',
      options: [
        'Use `Function<T, R>` and add `throws IOException` to the lambda',
        'Use `Runnable`, which allows checked exceptions',
        'Declare `@FunctionalInterface interface IoCall<T> { T call() throws IOException; }`',
        'Catch `Exception` in the helper; the compiler then allows it',
      ],
      answer: 2,
      explain: 'A lambda may throw only what the target method declares, so declare your own interface. (`Callable<T>` also works, but it throws the broader `Exception`.) Lambdas cannot have a `throws` clause.',
    },
    {
      q: 'Why must variables captured by a lambda be effectively final?',
      options: [
        'The lambda stores a copy of the value, so allowing writes would let the copy and the variable silently disagree',
        'Lambdas run on a separate thread by default',
        'Locals are stored on the heap, and the GC needs them to be final',
        'It lets the compiler inline the lambda body',
      ],
      answer: 0,
      explain: 'Captured values are passed into the lambda object and kept in final fields. The lambda may run after the method returns, when the original stack slot no longer exists.',
    },
    {
      q: 'Why did Java 8 compile lambdas with `invokedynamic` instead of generating anonymous inner classes?',
      options: [
        'Inner classes cannot implement generic interfaces',
        'It keeps the translation strategy in the runtime, so the JDK can improve it without recompiling code, and avoids a class file per lambda',
        'It makes lambdas run on virtual threads',
        'It was required for lambdas to be serializable',
      ],
      answer: 1,
      explain: 'The bytecode only says "give me a Predicate here". How that object is produced is decided by the bootstrap method at runtime, which also means smaller jars and less class loading at startup.',
    },
  ],
  'java-streams': [
    {
      q: 'What does this print?',
      code: `Stream.of("a", "b", "c")
    .peek(s -> System.out.print("P" + s + " "))
    .map(String::toUpperCase)
    .peek(s -> System.out.print("M" + s + " "))
    .findFirst();`,
      options: ['Pa Pb Pc MA MB MC', 'Pa MA', 'Pa Pb Pc MA', 'Nothing'],
      answer: 1,
      explain: 'Each element goes through every stage before the next one is pulled, and `findFirst` stops after the first result. `b` and `c` are never read.',
    },
    {
      q: 'What does this print?',
      code: `List<String> seen = new ArrayList<>();
Stream.of(1, 2, 3).map(n -> { seen.add("x" + n); return n; });
System.out.println(seen.size());`,
      options: ['3', '1', '0', 'It throws `IllegalStateException`'],
      answer: 2,
      explain: 'There is no terminal operation, so the pipeline is only described, never run. The lambda is not called.',
    },
    {
      q: 'What does this print?',
      code: `Stream.of(3, 1, 2)
    .peek(n -> System.out.print("a" + n + " "))
    .sorted()
    .peek(n -> System.out.print("b" + n + " "))
    .findFirst();`,
      options: ['a3 b3', 'a3 a1 a2 b1 b2 b3', 'a1 b1', 'a3 a1 a2 b1'],
      answer: 3,
      explain: '`sorted` is stateful: it must see all elements before it can emit the smallest. After that, `findFirst` takes one element and stops.',
    },
    {
      q: 'On JDK 21, what does this print?',
      code: `long c = List.of(1, 2, 3).stream()
    .peek(System.out::println)
    .count();
System.out.println(c);`,
      options: ['Only 3', '1, 2, 3, then 3', '1, 2, 3, then 0', 'Only 0'],
      answer: 0,
      explain: 'The source is `SIZED` and nothing changes the count, so since JDK 9 `count()` returns the size without traversing. The `peek` never runs. Add a `filter` and it would.',
    },
    {
      q: 'What is the bug?',
      code: `Stream<String> names = users.stream().map(User::name);
long total = names.count();
boolean hasAnn = names.anyMatch(n -> n.equals("ann"));`,
      options: [
        '`anyMatch` throws `IllegalStateException`: the stream was already consumed by `count`',
        '`count` returns an `int`, not a `long`',
        '`hasAnn` is always false because `count` moved the cursor to the end',
        'Nothing: streams can be traversed many times',
      ],
      answer: 0,
      explain: 'A stream is single use. Keep the `List`, or create a new stream for each terminal operation.',
    },
    {
      q: 'What goes wrong here?',
      code: `List<Integer> out = new ArrayList<>();
IntStream.range(0, 10_000).parallel().forEach(out::add);
System.out.println(out.size());`,
      options: [
        'Nothing: it prints 10000, possibly out of order',
        'It does not compile: `out::add` returns a boolean',
        'It always prints 10000 because `forEach` on a parallel stream is synchronized',
        '`ArrayList` is not thread-safe: the size is often below 10000, or it throws',
      ],
      answer: 3,
      explain: 'Several worker threads call `add` at once and race on the internal array. Collect instead: `IntStream.range(0, 10_000).boxed().toList()`.',
    },
    {
      q: 'What happens?',
      code: `Stream.iterate(0, i -> (i + 1) % 3)
    .distinct()
    .limit(5)
    .forEach(i -> System.out.print(i + " "));`,
      options: [
        'It prints 0 1 2 0 1',
        'It throws `OutOfMemoryError` before printing anything',
        'It prints 0 1 2 and ends',
        'It prints 0 1 2 and then never finishes',
      ],
      answer: 3,
      explain: 'Only three distinct values exist, so `limit(5)` keeps waiting for two more from an infinite source. Put `limit` before `distinct`, or bound the source.',
    },
    {
      q: 'When are the stages of a stream pipeline actually connected and run?',
      options: [
        'When the terminal operation is called: the stages are linked into a chain of sinks and elements are pushed through one at a time',
        'Each intermediate call runs immediately and stores its results in a list',
        'On a background thread as soon as the stream is created',
        'When the garbage collector finalises the stream',
      ],
      answer: 0,
      explain: 'Intermediate calls only build pipeline objects. The terminal operation wraps them into sinks and drives the source through its `Spliterator`.',
    },
    {
      q: 'Which threads run a parallel stream by default?',
      options: [
        'A new thread per element',
        'A new fixed pool created for each stream',
        'The JVM-wide `ForkJoinPool.commonPool()` plus the calling thread',
        'Virtual threads, on JDK 21',
      ],
      answer: 2,
      explain: 'The common pool is shared by every parallel stream (and by default `CompletableFuture` async methods) in the JVM. Blocking it in one place slows all the others.',
    },
    {
      q: 'Why does `list.parallelStream()` usually scale better on an `ArrayList` than on a `LinkedList`?',
      options: [
        '`ArrayList` is thread-safe',
        '`ArrayList` elements are stored as primitives',
        '`LinkedList` streams cannot be parallel',
        'The `ArrayList` spliterator can split its index range in half in O(1); a linked list must be walked to split',
      ],
      answer: 3,
      explain: 'Parallelism depends on `trySplit()` producing balanced chunks cheaply. Arrays, `ArrayList` and `IntStream.range` split well; `LinkedList` and `Stream.iterate` do not.',
    },
    {
      q: 'You need the total quantity across a million line items. Which is best?',
      options: [
        '`items.stream().mapToInt(LineItem::qty).sum()`',
        '`items.stream().map(LineItem::qty).reduce(0, Integer::sum)`',
        '`items.stream().collect(Collectors.toList()).size()`',
        '`items.parallelStream().forEach(i -> total += i.qty())`',
      ],
      answer: 0,
      explain: '`mapToInt` gives an `IntStream` of primitives, so there is no boxing. The `reduce` version boxes every value and sum. The `forEach` version races on `total` (and does not compile if `total` is a local).',
    },
    {
      q: 'An endpoint must call a slow remote API once for each of 200 user IDs. How should you run the calls concurrently?',
      options: [
        '`ids.parallelStream().map(client::fetch).toList()`',
        '`ids.stream().sorted().map(client::fetch).toList()`',
        'Submit the calls to an executor, for example `Executors.newVirtualThreadPerTaskExecutor()`, and collect the futures',
        'Call `.parallel()` twice to double the threads',
      ],
      answer: 2,
      explain: 'Parallel streams are for CPU work. Blocking I/O would tie up the small shared common pool. An executor with virtual threads gives each blocked call its own cheap thread.',
    },
    {
      q: 'You only need to know whether any order is over 10,000. Which is best?',
      options: [
        '`orders.stream().filter(o -> o.cents() > 10_000).count() > 0`',
        '`orders.stream().sorted().findFirst()`',
        '`orders.stream().filter(o -> o.cents() > 10_000).toList().isEmpty() == false`',
        '`orders.stream().anyMatch(o -> o.cents() > 10_000)`',
      ],
      answer: 3,
      explain: '`anyMatch` short-circuits at the first match. `count` and `toList` must visit every element.',
    },
    {
      q: 'Why are streams single use instead of re-runnable like a Ruby array?',
      options: [
        'To save memory by deleting the source after use',
        'Because the JVM cannot run the same lambda twice',
        'A stream is a one-pass pipeline over a source that may itself be one-shot (an iterator, file lines, a socket); it holds no data to replay',
        'To make streams thread-safe',
      ],
      answer: 2,
      explain: 'Re-running would require buffering or re-reading the source, which may be impossible. If you need it twice, keep the collection, or pass a `Supplier<Stream<T>>`.',
    },
    {
      q: 'Why can `findAny()` be faster than `findFirst()` on a parallel stream?',
      options: [
        '`findFirst` must respect encounter order, so it waits for earlier chunks; `findAny` can return whichever thread finds a match first',
        '`findAny` skips the `filter` stages',
        '`findAny` runs sequentially',
        '`findFirst` sorts the stream first',
      ],
      answer: 0,
      explain: 'Ordering constraints cost coordination in parallel. When order does not matter, `findAny`, `unordered()` and `forEach` over `forEachOrdered` all remove that cost.',
    },
  ],
  'java-collectors': [
    {
      q: 'What happens?',
      code: `record User(String email, String name) {}
var users = List.of(new User("a@x.io", "Ann"),
                    new User("a@x.io", "Anna"));
Map<String, String> m = users.stream()
    .collect(Collectors.toMap(User::email, User::name));
System.out.println(m);`,
      options: [
        'It prints `{a@x.io=Anna}`',
        'It prints `{a@x.io=Ann}`',
        'It throws `IllegalStateException: Duplicate key a@x.io`',
        'It prints `{a@x.io=[Ann, Anna]}`',
      ],
      answer: 2,
      explain: 'Two-argument `toMap` has no merge policy, so a second value for a key throws. Pass a third argument such as `(a, b) -> b` to keep the latest.',
    },
    {
      q: 'What does this print?',
      code: `var byLetter = Stream.of("apple", "avocado", "banana", "blueberry", "cherry")
    .collect(groupingBy(s -> s.charAt(0), TreeMap::new, counting()));
System.out.println(byLetter);`,
      options: ['{a=2, b=2, c=1}', '{a=[apple, avocado], b=[banana, blueberry], c=[cherry]}', '{c=1, b=2, a=2}', '{a=1, b=1, c=1}'],
      answer: 0,
      explain: 'The map factory `TreeMap::new` sorts the keys, and the downstream `counting()` replaces each group list with its size.',
    },
    {
      q: 'What does this print?',
      code: `System.out.println(Stream.of(1, 3, 5)
    .collect(partitioningBy(n -> n % 2 == 0)));`,
      options: ['{false=[1, 3, 5]}', '{false=[1, 3, 5], true=[]}', '{true=[], false=[1, 3, 5]}', '{}'],
      answer: 1,
      explain: '`partitioningBy` always holds both keys, printed `false` first. `groupingBy` with the same predicate would only contain `false`.',
    },
    {
      q: 'What does this print?',
      code: `var avg = Stream.of(4, 9, 2).collect(teeing(
    counting(),
    summingInt(i -> i),
    (n, sum) -> sum / n));
System.out.println(avg);`,
      options: ['5', '5.0', 'It does not compile: `Long` and `Integer` cannot be divided', '3'],
      answer: 0,
      explain: '`teeing` runs both collectors in one pass: count 3 (a `Long`) and sum 15 (an `Integer`). Unboxing gives `15 / 3` in `long` arithmetic, which is 5, with no decimals.',
    },
    {
      q: 'What does this print?',
      code: `System.out.println(Stream.of("a", null).toList().size());`,
      options: ['1', 'It throws `NullPointerException`, like `List.of`', '2', 'It does not compile'],
      answer: 2,
      explain: '`Stream.toList()` returns an unmodifiable list that does allow nulls, unlike `List.of("a", null)`, which throws.',
    },
    {
      q: 'What is the bug?',
      code: `List<String> ids = orders.stream()
    .map(Order::id)
    .toList();
ids.add("manual-adjustment");`,
      options: [
        '`toList()` returns an unmodifiable list, so `add` throws `UnsupportedOperationException`',
        '`toList()` needs `Collectors` as an argument',
        '`add` only works on a `LinkedList`',
        'The list is empty because `map` is lazy',
      ],
      answer: 0,
      explain: 'Use `collect(Collectors.toCollection(ArrayList::new))` when you need a mutable result. `Collectors.toList()` happens to give an `ArrayList` today but does not promise it.',
    },
    {
      q: 'What breaks this when some accounts have no nickname?',
      code: `record Account(long id, String nickname) {}
Map<Long, String> names = accounts.stream()
    .collect(toMap(Account::id, Account::nickname));`,
      options: [
        'Nothing: the map stores `null` for those ids',
        'Those accounts are silently skipped',
        'It throws `NullPointerException` because `toMap` uses `HashMap.merge`, which rejects null values',
        'It throws `IllegalStateException: Duplicate key`',
      ],
      answer: 2,
      explain: 'A plain `HashMap.put` would accept null, but `toMap` accumulates with `merge`. Map nulls to a default, filter them out, or build the map in a loop.',
    },
    {
      q: 'Does this compile?',
      code: `Map<String, Integer> counts = statuses.stream()
    .collect(Collectors.groupingBy(s -> s, Collectors.counting()));`,
      options: [
        'Yes',
        'Yes, but it throws `ClassCastException` at runtime',
        'No: `groupingBy` needs a map factory when a downstream is given',
        'No: `counting()` produces `Long`, so the map is `Map<String, Long>`',
      ],
      answer: 3,
      explain: 'Generics are invariant: a `Map<String, Long>` is not a `Map<String, Integer>`. Change the type, or use `collectingAndThen(counting(), Long::intValue)`.',
    },
    {
      q: 'When does a collector\'s **combiner** function run?',
      options: [
        'After every element, to merge it into the container',
        'Only when the stream is parallel, to merge partial results from different chunks',
        'Once at the end of every stream, before the finisher',
        'Only when `toMap` finds a duplicate key',
      ],
      answer: 1,
      explain: 'Sequential streams use one container, so they never combine. Parallel streams give each chunk its own container and merge them with the combiner.',
    },
    {
      q: 'With no downstream and no map factory, what does `groupingBy(Order::customer)` produce on JDK 21?',
      options: [
        'A `TreeMap` of `Set`s',
        'A `HashMap` of `ArrayList`s, with no promise about key order',
        'A `LinkedHashMap` in first-seen order',
        'An unmodifiable map',
      ],
      answer: 1,
      explain: 'Neither the map type nor the list type is guaranteed by the spec, and key order follows hashing. Pass `TreeMap::new` or `LinkedHashMap::new` if you need order.',
    },
    {
      q: 'You need a map from customer to the **set of order IDs** they placed. Which collector?',
      options: [
        '`groupingBy(Order::customer, mapping(Order::id, toSet()))`',
        '`toMap(Order::customer, Order::id)`',
        '`partitioningBy(o -> o.customer() != null)`',
        '`groupingBy(Order::id, counting())`',
      ],
      answer: 0,
      explain: '`mapping` transforms each element before handing it to the downstream `toSet()`. `toMap` would throw as soon as a customer has two orders.',
    },
    {
      q: 'You index events by ID; a retried event may appear twice and the **later** one should win, keeping first-seen key order. Which call?',
      options: [
        '`toMap(Event::id, e -> e)`',
        '`toMap(Event::id, e -> e, (a, b) -> b, LinkedHashMap::new)`',
        '`groupingBy(Event::id)`',
        '`toMap(Event::id, e -> e, (a, b) -> a, TreeMap::new)`',
      ],
      answer: 1,
      explain: 'The merge function `(a, b) -> b` keeps the newer value, and the four-argument form lets you choose `LinkedHashMap` for insertion order.',
    },
    {
      q: 'You need both the cheapest and the most expensive order from one pass over a large stream. What fits best?',
      options: [
        'Sort the stream and take the first and last elements',
        'Run two separate streams, one with `min` and one with `max`',
        '`teeing(minBy(byPrice), maxBy(byPrice), Range::new)`',
        '`partitioningBy` on price',
      ],
      answer: 2,
      explain: '`teeing` (Java 12) feeds each element to two collectors and merges their results, so the source is read once and nothing is sorted.',
    },
    {
      q: 'Why does `toMap` throw on a duplicate key instead of keeping the last value, like Ruby\'s `index_by`?',
      options: [
        'Because `HashMap` cannot hold duplicate keys',
        'Silent overwrite loses data, and which value survives would depend on encounter order; the API makes you state a merge policy',
        'To make `toMap` faster than `groupingBy`',
        'Because keys must be `Comparable`',
      ],
      answer: 1,
      explain: 'Duplicates usually mean either a data bug or a missing rule. Throwing surfaces the first, and the merge function encodes the second.',
    },
    {
      q: 'On a large parallel stream, why might `groupingByConcurrent` beat `groupingBy`?',
      options: [
        'It returns a sorted map',
        'All threads accumulate into one `ConcurrentMap`, avoiding the costly merge of per-chunk maps; the price is losing encounter order inside groups',
        'It uses virtual threads',
        'It skips the classifier function',
      ],
      answer: 1,
      explain: '`groupingBy` builds one map per chunk and merges them key by key in the combiner. The concurrent version is `UNORDERED`, so element order inside each group is not kept.',
    },
  ],
  'java-optional': [
    {
      q: 'What does this print?',
      code: `static String load() { System.out.print("load "); return "db"; }

Optional<String> cached = Optional.of("cache");
System.out.print(cached.orElse(load()) + " ");
System.out.print(cached.orElseGet(() -> load()));`,
      options: ['cache cache', 'load cache cache', 'load cache load cache', 'load db cache'],
      answer: 1,
      explain: 'The argument to `orElse` is evaluated before the call, so `load()` runs even though a value is present. `orElseGet` only calls its supplier when empty.',
    },
    {
      q: 'What does this print?',
      code: `System.out.println(
    Optional.of("x").map(s -> (String) null).isPresent());`,
      options: ['false', 'true', 'It throws `NullPointerException`', 'It does not compile'],
      answer: 0,
      explain: '`map` wraps the result with `Optional.ofNullable`, so a null result becomes an empty Optional.',
    },
    {
      q: 'What does this print?',
      code: `String r = Optional.of(17)
    .filter(age -> age >= 18)
    .map(age -> "adult")
    .orElse("minor");
System.out.println(r);`,
      options: ['adult', 'Optional.empty', '17', 'minor'],
      answer: 3,
      explain: '`filter` turns the Optional empty because 17 fails the test, so `map` is skipped and `orElse` supplies the default.',
    },
    {
      q: 'What does this print?',
      code: `Optional<String> none = Optional.empty();
System.out.println(none
    .or(() -> Optional.of("fallback"))
    .map(String::length)
    .orElse(0));`,
      options: ['0', 'fallback', '8', 'It throws `NoSuchElementException`'],
      answer: 2,
      explain: '`or` (Java 9) supplies another Optional when empty. `"fallback"` has 8 characters, so `map` gives 8 and `orElse` is not used.',
    },
    {
      q: 'What is the bug when the user has no middle name?',
      code: `record User(String first, String middle) {}

Optional<String> middleName(User u) {
    return Optional.of(u.middle());
}`,
      options: [
        '`Optional.of` throws `NullPointerException` for a null value; use `Optional.ofNullable`',
        'It returns `Optional[null]`',
        'It returns `Optional.empty()` correctly',
        'Records cannot return `Optional`',
      ],
      answer: 0,
      explain: '`Optional.of` is for values you know are non-null. `ofNullable` maps null to the empty Optional.',
    },
    {
      q: 'Why does this not compile?',
      code: `Optional<User> findUser(long id) { ... }
Optional<String> findEmail(User u) { ... }

Optional<String> email = findUser(42).map(this::findEmail);`,
      options: [
        '`map` cannot take a method reference',
        '`findUser` must return `User`, not `Optional<User>`',
        '`findEmail` must be static',
        '`map` wraps the result again, giving `Optional<Optional<String>>`; use `flatMap`',
      ],
      answer: 3,
      explain: 'Use `flatMap` when the function already returns an `Optional`. It returns that Optional directly instead of wrapping it.',
    },
    {
      q: 'What is wrong with this code?',
      code: `Optional<Order> order = repo.findById(id);
if (order != null) {
    ship(order.get());
}`,
      options: [
        'Nothing: the null check makes `get()` safe',
        '`ship` must take an `Optional<Order>`',
        '`findById` cannot return null, and `get()` throws `NoSuchElementException` when the Optional is empty',
        '`get()` returns null when empty, so `ship` gets null',
      ],
      answer: 2,
      explain: 'The check tests the wrong thing: the Optional is never null, but it can be empty. Write `repo.findById(id).ifPresent(this::ship)`, or `orElseThrow` if absence is an error.',
    },
    {
      q: '`Optional` is a **value-based class**. What does that mean for your code?',
      options: [
        'It is stored on the stack instead of the heap',
        'It is a primitive type',
        'Its identity has no meaning: never compare Optionals with `==` or `synchronized` on them; use `equals`',
        'It is copied every time it is passed to a method',
      ],
      answer: 2,
      explain: 'Value-based classes may share or recreate instances freely, and future JDKs may flatten them. Identity-sensitive code can break without notice.',
    },
    {
      q: 'Why do many teams forbid `Optional` as an entity or DTO field?',
      options: [
        'It is slower to read than a null check',
        'The compiler rejects `Optional` fields',
        'Fields of type `Optional` are always null',
        'It does not implement `Serializable`, frameworks such as JPA and many JSON mappers do not map it naturally, and it adds an object per field',
      ],
      answer: 3,
      explain: 'It was designed as a return type. Keep the field nullable and expose `Optional<T> getMiddleName()` if you want the signal for callers.',
    },
    {
      q: 'What does `IntStream.of().max()` return?',
      options: ['0', '`Integer.MIN_VALUE`', 'An empty `OptionalInt`', 'It throws `NoSuchElementException`'],
      answer: 2,
      explain: 'An empty stream has no max, so it returns an empty `OptionalInt`, the primitive version that avoids boxing. `orElse(-1)` would give -1.',
    },
    {
      q: 'A REST controller should return 404 when `repo.findById(id)` finds nothing. Which line fits best?',
      options: [
        '`repo.findById(id).get()`',
        '`repo.findById(id).orElse(null)`',
        '`repo.findById(id).orElseThrow(() -> new OrderNotFound(id))`',
        '`repo.findById(id).isPresent()`',
      ],
      answer: 2,
      explain: 'A domain exception names the problem and can be mapped to 404 in one place. `get()` throws a generic `NoSuchElementException`, and `orElse(null)` brings the null back.',
    },
    {
      q: 'A finder can match zero or more orders. What should it return?',
      options: ['`List<Order>`, empty when there are no matches', '`Optional<List<Order>>`', '`List<Optional<Order>>`', '`Optional<Order[]>`'],
      answer: 0,
      explain: 'A collection already has a natural "nothing": empty. Wrapping it in Optional gives callers two ways to say the same thing.',
    },
    {
      q: 'You have a `List<Optional<String>>` of looked-up emails and want just the present ones. Which is cleanest?',
      options: [
        '`list.stream().map(Optional::get).toList()`',
        '`list.stream().map(o -> o.orElse(null)).toList()`',
        '`list.stream().filter(o -> o != null).toList()`',
        '`list.stream().flatMap(Optional::stream).toList()`',
      ],
      answer: 3,
      explain: '`Optional.stream()` (Java 9) yields zero or one element, so `flatMap` drops the empties. `map(Optional::get)` throws on the first empty.',
    },
    {
      q: 'Why is `void search(Optional<String> filter)` a poor signature?',
      options: [
        'Optional parameters do not compile',
        'Callers can still pass `null`, every caller must wrap its argument, and an overload or nullable parameter says the same more simply',
        'Optional is slower as a parameter than as a return type',
        'Spring cannot inject Optional parameters',
      ],
      answer: 1,
      explain: 'Optional adds safety only where the caller receives it. As a parameter it adds a third state (null, empty, present) instead of removing one.',
    },
    {
      q: 'When should `orElse` be preferred over `orElseGet`?',
      options: [
        'When the default is a constant or already-computed value, since it is cheap and reads more simply',
        'When the default calls the database',
        'Never: `orElseGet` is always better',
        'When the Optional is usually empty',
      ],
      answer: 0,
      explain: '`orElse("unknown")` costs nothing extra. Reach for `orElseGet` only when building the default is expensive or has side effects.',
    },
  ],
}
