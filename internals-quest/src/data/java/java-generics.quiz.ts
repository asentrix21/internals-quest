import type { Question } from '../../types.ts'

// Quiz questions for java-generics, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'java-type-erasure': [
    {
      q: 'What does this print?',
      code: `List<String> a = new ArrayList<>();
List<Integer> b = new ArrayList<>();
System.out.println(a.getClass() == b.getClass());`,
      options: ['`false`, the classes differ by type argument', '`true`', 'Compile error: incomparable types', 'It depends on the JIT'],
      answer: 1,
      explain: 'Type arguments are erased, so both objects are plain `java.util.ArrayList` at runtime. There is one `Class` object for all parameterizations.',
    },
    {
      q: 'Does this compile?',
      code: `class Factory {
    static <T> T make() {
        return new T();
    }
}`,
      options: ['Yes, `T` is inferred from the call site', 'Yes, but it throws `InstantiationException` at runtime', 'No: `T` is erased, so there is no type to construct', 'Only if `T` has a bound like `T extends Object`'],
      answer: 2,
      explain: 'javac reports `unexpected type`. After erasure there is no `T` at runtime to call a constructor on. Pass a `Supplier<T>` or `Class<T>` instead.',
    },
    {
      q: 'On JDK 21, which of these compiles?',
      options: ['`Object o = ...; boolean b = o instanceof List<String>;`', '`Collection<String> c = ...; boolean b = c instanceof List<String>;`', '`Object o = ...; boolean b = o instanceof T;` inside `class Box<T>`', '`Object o = ...; List<String> l = (List<String>) o instanceof List;`'],
      answer: 1,
      explain: 'Since Java 16, `instanceof` with a type argument compiles when the check is provably safe: a `Collection<String>` that is a `List` must be a `List<String>`. From `Object` the runtime cannot verify `<String>`, so javac rejects it.',
    },
    {
      q: 'Where does this code throw?',
      code: `List<String> names = new ArrayList<>();
List raw = names;           // line 2
raw.add(42);                // line 3
System.out.println(names.size());   // line 4
String first = names.get(0);        // line 5`,
      options: ['Line 3, when the `Integer` is added', 'Line 2, when the raw alias is created', 'Line 4, `size()` sees a corrupted list', 'Line 5, at the cast the compiler inserted'],
      answer: 3,
      explain: 'The raw `add` succeeds (only a warning) and line 4 prints `1`. The `ClassCastException` comes at line 5, where the compiler inserted `(String)`. This is heap pollution: the failure is far from the bug.',
    },
    {
      q: '`class ByTotal implements Comparator<Order>` declares one `compare(Order, Order)`. How many `compare` methods does `ByTotal.class.getDeclaredMethods()` return?',
      options: ['One', 'Two: yours plus a synthetic bridge `compare(Object, Object)`', 'Three: one per erasure level', 'Zero: interface methods are not declared methods'],
      answer: 1,
      explain: 'The interface method erases to `compare(Object, Object)`, which yours does not override. The compiler generates a bridge with that signature that casts and calls yours; `isBridge()` returns true for it.',
    },
    {
      q: 'What is wrong with this class?',
      code: `class Importer {
    void process(List<String> names) { }
    void process(List<Integer> ids) { }
}`,
      options: ['Nothing; overload resolution picks by type argument', 'It compiles, but every call goes to the first method', 'It compiles, but calls are ambiguous at runtime', 'It does not compile: both methods have the same erasure, `process(List)`'],
      answer: 3,
      explain: 'javac reports a name clash because both erase to `process(List)` and the class file cannot hold two such methods. Rename one, for example `processIds`.',
    },
    {
      q: 'What does `T` erase to in `static <T extends Comparable<T>> T max(List<T> list)`?',
      options: ['`Object`', '`Comparable`', '`List`', 'Nothing; bounded type variables are kept at runtime'],
      answer: 1,
      explain: 'A type variable erases to its leftmost bound. That is why `max` can call `compareTo` in the bytecode without a cast.',
    },
    {
      q: 'What happens when `main` runs?',
      code: `static <T> T[] arr(T... xs) { return xs; }
static <T> T[] pair(T a, T b) { return arr(a, b); }

public static void main(String[] args) {
    String[] s = pair("a", "b");
    System.out.println(s.length);
}`,
      options: ['Prints `2`', 'Compile error: generic array creation', '`ClassCastException`: an `Object[]` cannot be cast to `String[]`', '`ArrayStoreException` inside `arr`'],
      answer: 2,
      explain: 'Inside `pair`, `T` is erased, so the varargs array created for `arr(a, b)` is an `Object[]`. The caller’s inserted cast to `String[]` fails. Return a `List<T>` instead.',
    },
    {
      q: 'A generic `Pool<T>` must create new `T` instances when empty. Best design?',
      options: ['Take a `Supplier<T>` in the constructor and call `get()`', 'Call `new T()` inside a `try`/`catch`', 'Cast `new Object()` to `T`', 'Read `T` from `getClass().getTypeParameters()` and instantiate it'],
      answer: 0,
      explain: 'A factory such as `StringBuilder::new` carries the construction logic the erased `T` cannot. `getTypeParameters()` only returns the variable name `T`, not the argument.',
    },
    {
      q: 'Why did Java implement generics with erasure instead of keeping type arguments at runtime?',
      options: ['Reified generics would make `ArrayList` slower', 'Migration compatibility: pre-Java-5 code using raw collections had to keep working with generic code', 'The JVM cannot store type information in objects', 'To allow primitives like `List<int>`'],
      answer: 1,
      explain: 'Erasure let generic and legacy code share the same classes and libraries without a new bytecode format. Erasure is the reason `List<int>` is not allowed.',
    },
    {
      q: 'What does this print?',
      code: `class Box<T> {
    static int count;
    Box() { count++; }
}

new Box<String>();
new Box<Integer>();
System.out.println(Box.count);`,
      options: ['`1`', '`2`', 'Compile error: static field in a generic class', '`0`'],
      answer: 1,
      explain: 'There is only one `Box` class after erasure, so there is one `count` field shared by every parameterization.',
    },
    {
      q: 'Inside `class Cache<T>`, which declaration compiles?',
      options: ['`private static T instance;`', '`private T[] items = new T[10];`', '`private final List<T> items = new ArrayList<>();`', '`boolean has(Object o) { return o instanceof T; }`'],
      answer: 2,
      explain: 'A `List<T>` needs no runtime knowledge of `T`. The others fail: static context cannot see `T`, generic array creation is illegal, and `instanceof T` cannot be checked.',
    },
    {
      q: 'What does this print?',
      code: `@SuppressWarnings("unchecked")
static <T> T cast(Object o) { return (T) o; }

public static void main(String[] args) {
    Object o = Main.<String>cast(42);
    System.out.println(o);
}`,
      options: ['`42`', '`ClassCastException` inside `cast`', '`ClassCastException` at the assignment in `main`', 'Compile error: `Integer` is not a `String`'],
      answer: 0,
      explain: 'The cast `(T) o` erases to `(Object) o` and checks nothing. Because the caller stores the result as `Object`, no cast is inserted, so the lie is never caught. `String s = cast(42)` would throw.',
    },
    {
      q: 'What does this print?',
      code: `class Order {}
abstract class Base<T> {}
class OrderRepo extends Base<Order> {}

Type t = ((ParameterizedType) OrderRepo.class.getGenericSuperclass())
        .getActualTypeArguments()[0];
System.out.println(t);`,
      options: ['`T`', '`class java.lang.Object`', '`class Order`', '`ClassCastException`: the superclass is a plain `Class`'],
      answer: 2,
      explain: 'Erasure removes type arguments from objects, not from declarations. The `extends Base<Order>` signature is stored in the class file, which is how `TypeReference` in Jackson recovers generic types.',
    },
    {
      q: 'A legacy library writes into your `List<String>` through raw types, and you keep getting `ClassCastException` far from the cause. What finds the bad insert fastest?',
      options: ['Catch `ClassCastException` around every `get`', 'Pass `Collections.checkedList(list, String.class)` to the library', 'Change the list to `List<Object>`', 'Add `@SuppressWarnings("unchecked")` at the call'],
      answer: 1,
      explain: 'A checked list verifies every insert at runtime, so the exception is thrown at the offending `add` with a clear message. The other options hide the symptom.',
    },
  ],
  'java-wildcards': [
    {
      q: 'Does this compile?',
      code: `List<Integer> ids = new ArrayList<>();
List<Number> nums = ids;`,
      options: ['Yes, `Integer` is a subtype of `Number`', 'Yes, with an unchecked warning', 'No: `List<Integer>` cannot be converted to `List<Number>`', 'No, because `Number` is abstract'],
      answer: 2,
      explain: 'Generics are invariant. If the assignment were allowed, `nums.add(2.5)` would put a `Double` into `ids`. `List<? extends Number> nums = ids` compiles.',
    },
    {
      q: 'What happens?',
      code: `static void fill(Number[] slots) { slots[0] = 2.5; }

Integer[] counts = new Integer[3];
fill(counts);`,
      options: ['Compile error: `Integer[]` is not a `Number[]`', '`ArrayStoreException: java.lang.Double`', '`counts[0]` holds `2`', '`ClassCastException` when reading `counts[0]`'],
      answer: 1,
      explain: 'Arrays are covariant, so the call compiles. Every array knows its component type, and the JVM checks each store, so putting a `Double` into an `Integer[]` throws at runtime.',
    },
    {
      q: 'Which line fails to compile?',
      code: `List<? extends Number> nums = new ArrayList<Integer>(List.of(1, 2)); // A
Number first = nums.get(0);                                           // B
Object any = nums.get(1);                                             // C
nums.add(3);                                                          // D`,
      options: ['A', 'B', 'C', 'D'],
      answer: 3,
      explain: 'The list holds some unknown subtype of `Number` (shown as `CAP#1`). Reading as `Number` is safe, but adding an `Integer` is not, since the list might be a `List<Double>`.',
    },
    {
      q: 'Which line fails to compile?',
      code: `List<? super Integer> sink = new ArrayList<Number>(); // A
sink.add(1);                                           // B
Object o = sink.get(0);                                // C
Integer i = sink.get(0);                               // D`,
      options: ['D', 'A', 'B', 'C'],
      answer: 0,
      explain: 'A `? super Integer` list accepts `Integer` writes, but its element type could be `Number` or `Object`, so reads come back only as `Object`.',
    },
    {
      q: 'Why is the signature `Collections.copy(List<? super T> dest, List<? extends T> src)` and not `copy(List<T> dest, List<T> src)`?',
      options: ['So `copy(List<Number>, List<Integer>)` compiles: `dest` consumes `T`, `src` produces `T`', 'Wildcards make the copy faster at runtime', 'To allow `dest` and `src` to be the same list', 'Because `List<T>` cannot be erased'],
      answer: 0,
      explain: 'With plain `List<T>` both lists would need identical element types. PECS lets a list of supertypes receive elements from a list of subtypes.',
    },
    {
      q: 'You need `double total(...)` that sums amounts from a `List<Integer>`, a `List<Long>` or a `List<BigDecimal>`. Which parameter type?',
      options: ['`List<Number>`', '`List<? super Number>`', '`List<Object>`', '`Collection<? extends Number>`'],
      answer: 3,
      explain: 'The method only reads numbers out, so the parameter is a producer: `? extends Number`. `List<Number>` would reject a `List<Integer>`.',
    },
    {
      q: 'What does this print?',
      code: `Comparator<Object> byText = Comparator.comparing(Object::toString);
List<Integer> xs = new ArrayList<>(List.of(10, 9, 100));
xs.sort(byText);
System.out.println(xs);`,
      options: ['`[9, 10, 100]`', '`[10, 100, 9]`', 'Compile error: `Comparator<Object>` is not a `Comparator<Integer>`', '`[100, 10, 9]`'],
      answer: 1,
      explain: '`List.sort` takes `Comparator<? super E>`, so a `Comparator<Object>` is accepted. It compares the strings `"10"`, `"9"`, `"100"`, giving lexicographic order.',
    },
    {
      q: 'Why does `latest(List.of(LocalDate.now()))` fail to compile?',
      code: `static <T extends Comparable<T>> T latest(List<T> items) {
    return Collections.max(items);
}`,
      options: ['`LocalDate` is not `Comparable`', '`LocalDate` implements `Comparable<ChronoLocalDate>`, not `Comparable<LocalDate>`; the bound should be `Comparable<? super T>`', '`List.of` returns an immutable list', '`Collections.max` needs a `Comparator`'],
      answer: 1,
      explain: 'The bound `T extends Comparable<T>` demands exactly `Comparable<LocalDate>`. Loosening it to `Comparable<? super T>` accepts types that inherit `compareTo` from a supertype, which is how the JDK declares `Collections.max`.',
    },
    {
      q: 'What is wrong with this method?',
      code: `static void swap(List<?> list, int i, int j) {
    Object tmp = list.get(i);
    list.set(i, list.get(j));
    list.set(j, tmp);
}`,
      options: ['It fails at runtime for immutable lists only', 'It does not compile: you cannot `set` anything but `null` on a `List<?>`', 'It compiles, but `tmp` loses its type', 'Nothing; `List<?>` behaves like `List<Object>`'],
      answer: 1,
      explain: 'The element type is an unknown capture, so `set` rejects even values read from the same list. Delegate to a private `<T> void swapHelper(List<T> list, ...)` and let the compiler capture the wildcard.',
    },
    {
      q: 'Why are arrays covariant while generics are invariant?',
      options: ['Arrays are reified and check every store at runtime; erased generics cannot, so the compiler forbids the unsafe conversion', 'Arrays are older, and covariance was a mistake that generics fixed for performance', 'Arrays only hold primitives', 'Generics are covariant too, but only with `var`'],
      answer: 0,
      explain: 'An array knows its component type and throws `ArrayStoreException` on a bad store. A `List` has no element type at runtime, so safety must be enforced at compile time.',
    },
    {
      q: 'A logging helper should print the elements of any list: `List<String>`, `List<Order>`, and so on. Best signature?',
      options: ['`void print(List<Object> items)`', '`void print(List items)`', '`void print(List<?> items)`', '`void print(List<? super Object> items)`'],
      answer: 2,
      explain: '`List<?>` accepts a list of any element type and keeps type checking on. `List<Object>` rejects `List<String>`, and the raw type disables checks.',
    },
    {
      q: 'What does this print?',
      code: `List<?> list = new ArrayList<>(List.of("a"));
list.add(null);
System.out.println(list.size());`,
      options: ['`1`', 'Compile error: cannot add to `List<?>`', '`2`', '`NullPointerException`'],
      answer: 2,
      explain: '`null` belongs to every reference type, so it is the one value you can add to a `List<?>` or `List<? extends X>`. `ArrayList` accepts nulls, so the size is 2.',
    },
    {
      q: 'Why should a public method avoid returning `List<? extends Number>`?',
      options: ['It is slower than returning `List<Number>`', 'It does not compile in Java 21', 'It forces every caller to work with a wildcard type they cannot add to', 'The JVM cannot erase a wildcard return type'],
      answer: 2,
      explain: 'Wildcards make parameters flexible for callers. In a return type they push the restriction onto callers instead. Return a concrete type such as `List<Integer>` or `List<Number>`.',
    },
    {
      q: 'Does this compile, and what does it print?',
      code: `Function<Object, String> label = o -> "#" + o;
Stream<CharSequence> s = Stream.of(1, 2).map(label);
System.out.println(s.toList());`,
      options: ['Compile error: the function takes `Object`, not `Integer`', 'Compile error: `map` returns `Stream<String>`, not `Stream<CharSequence>`', 'It compiles but throws `ClassCastException`', 'It compiles and prints `[#1, #2]`'],
      answer: 3,
      explain: '`map` is declared `<R> Stream<R> map(Function<? super T, ? extends R>)`. `Object` is a supertype of `Integer` and `String` is a subtype of `CharSequence`, so `R` is inferred as `CharSequence`.',
    },
    {
      q: '`copyInto(numbers, ints)` with `List<Number> numbers` and `List<Integer> ints` fails to compile. Which signature fixes it?',
      code: `static <T> void copyInto(List<T> dst, List<T> src) {
    dst.addAll(src);
}`,
      options: ['`static <T> void copyInto(List<? extends T> dst, List<? super T> src)`', '`static <T> void copyInto(List<? super T> dst, List<? extends T> src)`', '`static void copyInto(List<Object> dst, List<Object> src)`', '`static <T extends Number> void copyInto(List<T> dst, List<T> src)`'],
      answer: 1,
      explain: '`dst` consumes `T` (`super`) and `src` produces `T` (`extends`). With `T = Integer`, a `List<Number>` can receive and a `List<Integer>` can supply. The reversed version cannot call `addAll` at all.',
    },
  ],
  'java-exceptions': [
    {
      q: 'Which of these is an **unchecked** exception?',
      options: ['`IOException`', '`InterruptedException`', '`IllegalStateException`', '`SQLException`'],
      answer: 2,
      explain: '`IllegalStateException` extends `RuntimeException`. The other three extend `Exception` directly or via `IOException`, so the compiler makes you handle them.',
    },
    {
      q: 'The method declares `throws IOException`. Does this compile?',
      code: `void preview(List<Path> files) throws IOException {
    files.forEach(f -> Files.readString(f));
}`,
      options: ['Yes, the `throws` clause covers the lambda', 'No: `Consumer.accept` does not declare `IOException`, so the lambda cannot throw it', 'Yes, but the exception is silently swallowed', 'No, because `Files.readString` returns a value that is ignored'],
      answer: 1,
      explain: 'The lambda body implements `Consumer.accept`, which has no `throws` clause. The enclosing method’s declaration does not apply inside it. Catch and wrap in `UncheckedIOException`, or use a for loop.',
    },
    {
      q: 'What does this print?',
      code: `static String load() {
    try {
        throw new IOException("disk");
    } catch (IOException e) {
        throw new UncheckedIOException("load failed", e);
    }
}

try { load(); }
catch (RuntimeException e) {
    System.out.println(e.getMessage() + " / " + e.getCause().getMessage());
}`,
      options: ['`load failed / disk`', '`disk / load failed`', '`load failed / null`', 'Compile error: `IOException` is not declared'],
      answer: 0,
      explain: 'The wrapper keeps the original as its cause, so both messages are available. Nothing escapes `load()` as a checked exception, so no `throws` is needed.',
    },
    {
      q: 'What is the bug?',
      code: `try {
    return gateway.charge(order);
} catch (IOException e) {
    throw new PaymentException("charge failed: " + e.getMessage());
}`,
      options: ['`PaymentException` must be checked', '`IOException` should be caught as `Exception`', 'Nothing; the message carries the detail', 'The cause is dropped, so the original stack trace is lost'],
      answer: 3,
      explain: 'Only the message survives. Pass `e` to the constructor (`super(message, cause)`) so the log shows `Caused by:` with the real stack trace.',
    },
    {
      q: 'A Spring `@Transactional` method saves an order, then throws a checked `InsufficientFundsException extends Exception`. With default settings, what happens to the save?',
      options: ['It is rolled back, like any exception', 'It is committed; default rollback applies only to `RuntimeException` and `Error`', 'Spring refuses to start: transactional methods cannot throw checked exceptions', 'It stays pending until the next transaction'],
      answer: 1,
      explain: 'Spring treats checked exceptions as expected business outcomes and commits. Add `rollbackFor = InsufficientFundsException.class` or make the exception unchecked.',
    },
    {
      q: 'Your service hits `OutOfMemoryError` while building a report. Should a `catch (Throwable t)` in the job runner catch it and continue with the next report?',
      options: ['Yes, it keeps the job alive', 'Yes, as long as you call `System.gc()` first', 'No; `Error` signals the JVM may be in an unreliable state, so let it propagate and restart the process', 'No, because `Error` cannot be caught in Java'],
      answer: 2,
      explain: 'An `Error` can be caught, but after OOM other threads may have failed mid-update. Log at the top level and let the process die and restart cleanly.',
    },
    {
      q: 'Does this compile?',
      code: `interface Loader { String load(String id); }

class FileLoader implements Loader {
    public String load(String id) throws IOException {
        return Files.readString(Path.of(id));
    }
}`,
      options: ['Yes', 'No: an override cannot throw a checked exception the interface method does not declare', 'Yes, but callers through `Loader` must catch `IOException`', 'No, because interface methods cannot be overridden with `public`'],
      answer: 1,
      explain: 'Callers holding a `Loader` were promised no checked exceptions. Either declare `throws IOException` on the interface or wrap it in an unchecked exception inside `FileLoader`.',
    },
    {
      q: 'Does this compile?',
      code: `try {
    new FileReader("orders.csv").close();
} catch (Exception e) {
    log.warn("failed", e);
} catch (IOException e) {
    log.warn("io failed", e);
}`,
      options: ['Yes, the first matching block wins at runtime', 'Yes, with an unreachable-code warning', 'No: the `IOException` block is unreachable because `Exception` already caught it', 'No, because `FileReader` throws `FileNotFoundException`, not `IOException`'],
      answer: 2,
      explain: 'javac reports `exception IOException has already been caught`. Order catch blocks from most specific to most general.',
    },
    {
      q: 'The `try` can only throw `IOException`. Does this compile with `throws IOException` on the method?',
      code: `void reload() throws IOException {
    try {
        new FileReader("config.yml").close();
    } catch (Exception e) {
        System.out.println("cleanup");
        throw e;
    }
}`,
      options: ['Yes: precise rethrow lets the compiler see `e` can only be an `IOException` or unchecked', 'No: `e` is an `Exception`, so the method must declare `throws Exception`', 'Yes, but only with `catch (final Exception e)`', 'No: you cannot rethrow a caught exception'],
      answer: 0,
      explain: 'Since Java 7, rethrowing an effectively final catch parameter uses the exceptions the `try` can actually throw. Reassigning `e` inside the block turns this off.',
    },
    {
      q: 'Profiling shows a validation path that throws thousands of exceptions per second. What makes each exception expensive?',
      options: ['The `throw` instruction flushes CPU caches', 'Each exception is allocated off-heap', 'Unwinding is slow because `finally` blocks run twice', 'The constructor calls `fillInStackTrace()`, which walks every stack frame'],
      answer: 3,
      explain: 'Capturing the stack trace dominates the cost, and deep framework stacks make it worse. Validate without exceptions, or use `super(msg, null, false, false)` to skip the trace for a high-volume signal.',
    },
    {
      q: 'On JDK 21 with default settings, a hot loop keeps triggering the same `NullPointerException`. After a while, what do the caught exceptions look like?',
      options: ['Identical to the first one, full message and trace', 'A preallocated instance with no message and an empty stack trace', 'They turn into `InternalError`', 'The JVM stops throwing and returns `null`'],
      answer: 1,
      explain: 'HotSpot’s `OmitStackTraceInFastThrow` optimisation reuses a trace-less exception for hot implicit NPEs. Look for the earliest log entry, or run with `-XX:-OmitStackTraceInFastThrow`.',
    },
    {
      q: 'A worker thread loops on `queue.take()`. What should the `catch (InterruptedException e)` block do?',
      options: ['Log it and continue the loop', 'Throw `new RuntimeException(e)` and keep the loop running', 'Ignore it; interrupts are only a hint', 'Restore the flag with `Thread.currentThread().interrupt()` and exit the loop'],
      answer: 3,
      explain: 'Catching `InterruptedException` clears the interrupt status. Restoring it and stopping lets the executor’s shutdown work. Continuing the loop makes `shutdownNow()` hang.',
    },
    {
      q: 'What does this print?',
      code: `try {
    Integer.parseInt("12a");
    System.out.println("parsed");
} catch (IllegalArgumentException e) {
    System.out.println("bad input: " + e.getClass().getSimpleName());
}`,
      options: ['`bad input: NumberFormatException`', '`bad input: IllegalArgumentException`', '`parsed`', 'Uncaught `NumberFormatException`; the catch type does not match'],
      answer: 0,
      explain: '`NumberFormatException` extends `IllegalArgumentException`, so the catch matches, but `getClass()` reports the real runtime type.',
    },
    {
      q: '`ids.stream().map(id -> store.read(id))` fails to compile because `read` throws `IOException`. Best fix in a service?',
      options: ['Add `throws IOException` to the method that builds the stream', 'Wrap the call in the lambda and throw `UncheckedIOException`, or make `read` translate to an unchecked domain exception', 'Surround the whole stream pipeline with `try`/`catch (IOException e)`', 'Change `map` to `flatMap`'],
      answer: 1,
      explain: 'The lambda must not throw checked exceptions, so the translation has to happen inside it or inside `read`. A `throws` clause or `catch` outside the lambda does not change what the lambda body may throw.',
    },
    {
      q: 'Why does Spring’s `JdbcTemplate` throw unchecked `DataAccessException` instead of letting `SQLException` through?',
      options: ['Unchecked exceptions are faster to throw', 'Most callers cannot recover, and a checked `SQLException` would leak a JDBC detail into every service and interface signature', 'Checked exceptions cannot cross transaction boundaries', '`SQLException` has no cause chain'],
      answer: 1,
      explain: 'Translation keeps services storage-agnostic and lets each layer catch only what it can handle. The unchecked hierarchy also classifies errors, for example `DuplicateKeyException`.',
    },
  ],
  'java-try-resources': [
    {
      q: 'What is printed?',
      code: `record Res(String name) implements AutoCloseable {
    Res { System.out.println("open " + name); }
    public void close() { System.out.println("close " + name); }
}

try (var a = new Res("A"); var b = new Res("B")) {
    System.out.println("body");
}`,
      options: ['`open A, open B, body, close A, close B`', '`open A, open B, body, close B, close A`', '`open A, body, close A, open B, close B`', '`open B, open A, body, close A, close B`'],
      answer: 1,
      explain: 'Resources open in declaration order and close in reverse, so a statement closes before the connection it depends on.',
    },
    {
      q: 'What is printed?',
      code: `class Failing implements AutoCloseable {
    public void close() { throw new IllegalStateException("close"); }
}

try (var f = new Failing()) {
    throw new IllegalStateException("body");
} catch (IllegalStateException e) {
    System.out.println(e.getMessage() + " / " + e.getSuppressed()[0].getMessage());
}`,
      options: ['`close / body`', '`body / close`', '`ArrayIndexOutOfBoundsException`: nothing is suppressed', '`close` only; the body exception is lost'],
      answer: 1,
      explain: 'The body’s exception is the primary one. The exception from `close()` is attached to it as suppressed instead of replacing it.',
    },
    {
      q: 'What does `get()` return?',
      code: `static int get() {
    try {
        return 1;
    } finally {
        return 2;
    }
}`,
      options: ['`1`', 'Compile error: unreachable return', '`2`', '`3`'],
      answer: 2,
      explain: 'The `finally` block completes abruptly with its own `return`, which replaces the pending return value. javac only warns.',
    },
    {
      q: 'What does `submit()` do?',
      code: `static String submit() {
    try {
        throw new RuntimeException("gateway down");
    } finally {
        return "ok";
    }
}`,
      options: ['Throws `RuntimeException: gateway down`', 'Throws, with `"ok"` as a suppressed value', 'Returns `"ok"` and the exception is discarded', 'Compile error: `finally` cannot return when `try` throws'],
      answer: 2,
      explain: 'A `return` in `finally` overrides a pending exception as well as a pending return. The failure vanishes without a trace, which is why you never return from `finally`.',
    },
    {
      q: 'What does `value()` return?',
      code: `static int value() {
    int x = 1;
    try {
        return x;
    } finally {
        x = 2;
    }
}`,
      options: ['`1`', '`2`', 'Compile error: `x` is not effectively final', '`0`'],
      answer: 0,
      explain: 'The value of `x` is evaluated and saved when `return x` runs. Changing the local variable in `finally` does not change the saved value.',
    },
    {
      q: 'What is the problem with this pre-Java-7 cleanup?',
      code: `Failing f = new Failing();   // close() throws "close"
try {
    throw new IllegalStateException("body");
} finally {
    f.close();
}`,
      options: ['The caller sees the `close` exception; the real `body` failure is lost', 'Both exceptions are thrown together', '`f` is never closed', 'The `finally` block runs twice'],
      answer: 0,
      explain: 'An exception from `finally` replaces the one in flight, and nothing is recorded as suppressed. try-with-resources keeps the body exception and attaches the close failure.',
    },
    {
      q: 'What happens?',
      code: `static Res lookup() { return null; }

try (Res r = lookup()) {
    System.out.println("body");
}`,
      options: ['`NullPointerException` when the block starts', '`NullPointerException` when closing', 'Compile error: a resource cannot be null', 'Prints `body`, and `close()` is skipped'],
      answer: 3,
      explain: 'The generated code checks the resource for `null` before calling `close()`. A null resource is allowed; using it inside the block would throw.',
    },
    {
      q: 'Which compiles on Java 21?',
      options: ['`var in = new FileInputStream(p); try (in) { in.read(); }`', '`var in = new FileInputStream(p); in = other; try (in) { in.read(); }`', '`try (new FileInputStream(p)) { }`', '`try (InputStream in) { in = open(); }`'],
      answer: 0,
      explain: 'Since Java 9 an existing variable can be a resource if it is final or effectively final. Reassigning it, or using an expression with no variable, does not compile.',
    },
    {
      q: 'An order service needs to signal “order not found” so the web layer can return 404 and tests can assert the ID. Best design?',
      options: ['`throw new RuntimeException("order 42 not found")`', 'Return `-1` and let the caller check', '`class OrderNotFoundException extends Exception` with only a message', '`class OrderNotFoundException extends RuntimeException` with an `orderId` field, mapped in an `@ExceptionHandler`'],
      answer: 3,
      explain: 'A specific unchecked type can be caught precisely and carries data instead of a message to parse. A checked exception would force `throws` through every layer for something only the web layer handles.',
    },
    {
      q: 'One failed charge produces the same stack trace four times in the error log. What causes this?',
      code: `// repeated in repository, service, facade and controller:
catch (PaymentException e) {
    log.error("charge failed", e);
    throw new PaymentException("charge failed", e);
}`,
      options: ['Log-and-rethrow at every layer; log once where it is handled and only wrap elsewhere', 'Logback duplicates errors at `ERROR` level', 'The cause chain makes the logger print four times', 'The exception is thrown four times by retries'],
      answer: 0,
      explain: 'Each layer both logs and rethrows. Pick one: handle it (and log), or wrap with context and rethrow (and don’t log). The central handler logs once.',
    },
    {
      q: 'What is the problem?',
      code: `Optional<Invoice> findInvoice(long id) {
    try {
        return Optional.of(mapper.toInvoice(repo.load(id)));
    } catch (Exception e) {
        return Optional.empty();
    }
}`,
      options: ['`Optional.of` should be `Optional.ofNullable`', 'Nothing; returning empty on failure is correct', '`catch (Exception)` also catches bugs such as `NullPointerException` in the mapper and reports them as “not found”', 'The method must declare `throws Exception`'],
      answer: 2,
      explain: 'A broad catch turns programming errors and outages into silent empty results. Catch only the exception that means “absent”, and let the rest propagate.',
    },
    {
      q: 'How do `Closeable` and `AutoCloseable` differ?',
      options: ['`Closeable` is for files only; `AutoCloseable` is for everything else', '`Closeable.close()` throws `IOException` and must be idempotent; `AutoCloseable.close()` throws `Exception` and need not be', 'Only `Closeable` works in try-with-resources', '`AutoCloseable` closes automatically when garbage collected'],
      answer: 1,
      explain: '`Closeable` extends `AutoCloseable` with a narrower exception and an idempotency contract. Your own `close()` can declare no exception at all, so callers need no catch.',
    },
    {
      q: 'What is printed?',
      code: `class Boom implements AutoCloseable {
    Boom() { throw new IllegalStateException("B failed"); }
    public void close() { System.out.println("close Boom"); }
}

try (var a = new Res("A"); var b = new Boom()) {   // Res prints open/close
    System.out.println("body");
} catch (IllegalStateException e) {
    System.out.println("caught " + e.getMessage());
}`,
      options: ['`open A, caught B failed`', '`open A, close A, close Boom, caught B failed`', '`open A, body, close A, caught B failed`', '`open A, close A, caught B failed`'],
      answer: 3,
      explain: 'When the second resource fails to initialise, the body never runs and the already-open `A` is closed. `Boom` was never created, so its `close()` is not called.',
    },
    {
      q: 'What is printed?',
      code: `try {
    System.out.println("try");
    System.exit(0);
} finally {
    System.out.println("finally");
}`,
      options: ['`try` then `finally`', '`try` only', '`finally` only', 'Nothing; `exit` runs before the first print'],
      answer: 1,
      explain: '`System.exit` halts the JVM without completing the `try`, so the `finally` block never runs. Shutdown hooks run, but `finally` blocks do not.',
    },
    {
      q: '`findByEmail` is called on signup to check whether an account already exists. Should it throw `UserNotFoundException` or return `Optional<User>`?',
      options: ['Throw; exceptions make the miss explicit', 'Return `null` to save an allocation', 'Throw a checked exception so the caller must handle it', 'Return `Optional<User>`; absence is a normal, expected outcome here'],
      answer: 3,
      explain: 'On signup, “no such user” is the common path, not a failure. Exceptions are for broken expectations; using one here costs a stack trace and clutters the control flow.',
    },
  ],
}
