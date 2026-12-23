import type { Question } from '../../types.ts'

// Quiz questions for java-oop, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'java-classes': [
    {
      q: 'Does this compile?',
      code: `interface Audited { default String tag() { return "audit"; } }
interface Cached  { default String tag() { return "cache"; } }
class OrderService implements Audited, Cached { }`,
      options: [
        'Yes; `tag()` comes from `Audited` because it is listed first',
        'Yes; calling `tag()` throws at run time because it is ambiguous',
        'No; `OrderService` inherits unrelated defaults and must override `tag()`',
        'No; a class can implement only one interface that has default methods',
      ],
      answer: 2,
      explain: 'Two unrelated defaults with the same signature is a compile error. Override `tag()` and pick one with `Audited.super.tag()`.',
    },
    {
      q: 'Does `Main` compile?',
      code: `interface Ids { static String next() { return "id-1"; } }
class OrderIds implements Ids { }
class Main {
    public static void main(String[] a) {
        System.out.println(OrderIds.next());
    }
}`,
      options: [
        'No; static interface methods are not inherited, so call `Ids.next()`',
        'Yes; it prints `id-1`',
        'Yes, with a warning that static methods should be called through the interface',
        'No; interfaces cannot declare static methods',
      ],
      answer: 0,
      explain: 'Unlike static methods on classes, static interface methods belong only to the interface. javac reports "cannot find symbol" for `OrderIds.next()`.',
    },
    {
      q: 'What does this print?',
      code: `class Request {
    static int count = 0;
    int id;
    Request() { id = ++count; }
}
var a = new Request();
var b = new Request();
System.out.println(a.id + " " + b.id + " " + Request.count);`,
      options: ['1 1 1', '1 2 1', '0 1 2', '1 2 2'],
      answer: 3,
      explain: '`count` is static, so there is one copy shared by all instances. Each constructor bumps it and copies the new value into its own `id`.',
    },
    {
      q: '`OrderRepo` is in package `com.app.repo`. `com.app.web.OrderController` calls `new OrderRepo().save("o-1")`. What happens?',
      code: `package com.app.repo;
public class OrderRepo {
    void save(String id) { /* ... */ }
}`,
      options: [
        'It compiles and runs, because the class is public',
        'It compiles but throws `IllegalAccessError` at run time',
        'It fails to compile: `save` is package-private, visible only inside `com.app.repo`',
        'It compiles only if `OrderController` is a subclass of `OrderRepo`',
      ],
      answer: 2,
      explain: 'No modifier means package-private. A public class does not make its members public; javac says "save(String) is not public in OrderRepo".',
    },
    {
      q: 'Which line fails to compile?',
      code: `class Cart {
    class Line { }
    static class Totals { }

    public static void main(String[] a) {
        var t = new Totals();   // line A
        var l = new Line();     // line B
    }
}`,
      options: ['Line A', 'Line B', 'Both lines', 'Neither line'],
      answer: 1,
      explain: '`Line` is an inner (non-static) class and needs an enclosing `Cart` instance: `new Cart().new Line()`. A static nested class needs none.',
    },
    {
      q: 'A `ReportService` creates an anonymous `Runnable` inside an instance method and hands it to a long-lived scheduler. Heap dumps show thousands of `ReportService` objects that should be gone. Why?',
      options: [
        'The anonymous class captures the enclosing `ReportService` instance, so the scheduler keeps it reachable',
        'Anonymous classes are stored in the string pool',
        'Scheduled tasks are GC roots only while they are running',
        'Anonymous classes are always allocated in the old generation',
      ],
      answer: 0,
      explain: 'Anonymous and inner classes created in instance context hold a reference to the outer object. Use a static nested class or a lambda that captures only what it needs.',
    },
    {
      q: 'Does this compile?',
      code: `interface Limits { int MAX_RETRIES = 3; }
class Client {
    void tune() { Limits.MAX_RETRIES = 5; }
}`,
      options: [
        'Yes; interface fields are ordinary static fields',
        'Yes, but only `Client` sees the new value',
        'No; interface fields are implicitly `public static final`',
        'No; interfaces cannot declare fields at all',
      ],
      answer: 2,
      explain: 'Every interface field is a constant. javac reports "cannot assign a value to static final variable MAX_RETRIES".',
    },
    {
      q: 'How does javac compile a non-static inner class `Report.Row` whose methods read a field of `Report`?',
      options: [
        'It makes `Row` a static class and passes `Report` fields as method arguments',
        'It adds a hidden `final Report this$0` field and a constructor parameter for the outer instance',
        'It copies all of `Report`’s fields into `Row`',
        'It merges `Row` into `Report`’s class file',
      ],
      answer: 1,
      explain: '`javap -p Report$Row.class` shows `final Report this$0` and `Report$Row(Report)`. That hidden reference is what keeps the outer object alive.',
    },
    {
      q: 'Can an abstract class have a constructor, and when does it run?',
      options: [
        'No; abstract classes cannot be instantiated, so constructors are not allowed',
        'Yes, but only a no-argument constructor',
        'Yes, but only if the class has no abstract methods',
        'Yes; it runs when a subclass constructor calls `super(...)`, often to set shared `final` fields',
      ],
      answer: 3,
      explain: 'Abstract classes can have any constructors. Making them `protected` signals they exist only for subclasses.',
    },
    {
      q: 'Several job types share a `name`, a `lastRun` timestamp and the same run-then-record sequence; only the work step differs. Best fit?',
      options: [
        'An interface with a default `run()` method',
        'A utility class of static methods',
        'An enum with one constant per job type',
        'An abstract class with a `final` template method that calls an abstract `doWork()`',
      ],
      answer: 3,
      explain: 'Shared fields and a fixed algorithm are what abstract classes are for. Interfaces cannot hold the `name` and `lastRun` state.',
    },
    {
      q: 'You own a widely used `PaymentGateway` interface and need to add `refund()` without breaking the dozens of classes that implement it. Best option?',
      options: [
        'Add `default void refund()` with a reasonable implementation',
        'Add an abstract method `refund()` and fix every implementer',
        'Add `static void refund()` to the interface',
        'Create `PaymentGateway2` and deprecate the original',
      ],
      answer: 0,
      explain: 'Default methods exist for exactly this: evolving an interface while keeping old implementers compiling. A static method could not be overridden per gateway.',
    },
    {
      q: 'A small helper type is used only inside `InvoiceParser` and never needs an `InvoiceParser` instance. How should you declare it?',
      options: [
        'As a `private static` nested class inside `InvoiceParser`',
        'As a non-static inner class inside `InvoiceParser`',
        'As a public top-level class in its own file',
        'As a local class inside each method that uses it',
      ],
      answer: 0,
      explain: 'Private static nested keeps it hidden and avoids the hidden outer reference. Inner classes cost a field and can leak the outer object.',
    },
    {
      q: 'Why does Java allow implementing many interfaces but extending only one class?',
      options: [
        'Interfaces are slower, so the JVM limits how many classes you can extend instead',
        'Interfaces are compiled to annotations, which do not support inheritance',
        'The class file format can store only one parent reference of any kind',
        'Multiple inheritance of fields and constructors is ambiguous; interfaces carry no instance state, and clashing defaults must be resolved explicitly',
      ],
      answer: 3,
      explain: 'Two parents with fields raise layout and constructor-order questions (the diamond problem). Interfaces avoid state, and javac forces you to resolve conflicting defaults.',
    },
    {
      q: '`Base` (in `com.app.a`) declares `protected int retries`. `Auditor`, also in `com.app.a` but **not** a subclass, reads `base.retries`. Result?',
      options: [
        'It compiles: `protected` includes package access',
        'Compile error: `protected` means subclasses only',
        'It compiles only if `Auditor` is declared `final`',
        'It compiles but throws `IllegalAccessException` at run time',
      ],
      answer: 0,
      explain: '`protected` is wider than package-private: same package **plus** subclasses elsewhere. Use `private` with an accessor if other package classes must not see it.',
    },
    {
      q: 'Why is `default boolean equals(Object o)` in an interface a compile error?',
      options: [
        'Interfaces cannot declare methods that take `Object`',
        'Default methods must be `static`',
        'A method from a class always wins over a default, so `Object.equals` would always win; javac rejects the default as pointless and misleading',
        'Only abstract classes may refer to `java.lang.Object`',
      ],
      answer: 2,
      explain: 'Every class inherits `equals` from `Object`, and class methods beat interface defaults. javac says "default method equals ... overrides a member of java.lang.Object".',
    },
  ],
  'java-dispatch': [
    {
      q: 'What does this print?',
      code: `static String describe(Object o) { return "object"; }
static String describe(String s) { return "string"; }

Object x = "hi";
System.out.println(describe(x));`,
      options: ['string', 'object', 'Compile error: ambiguous call', 'ClassCastException'],
      answer: 1,
      explain: 'Overloads are chosen at compile time from the declared type. `x` is declared `Object`, so `describe(Object)` is bound, whatever `x` holds at run time.',
    },
    {
      q: 'What does this print?',
      code: `class Base { String who() { return "base"; } }
class Sub extends Base { String who() { return "sub"; } }

static String f(Base b) { return "f(Base):" + b.who(); }
static String f(Sub s)  { return "f(Sub):" + s.who(); }

Base b = new Sub();
System.out.println(f(b));`,
      options: ['f(Sub):sub', 'f(Base):base', 'f(Base):sub', 'f(Sub):base'],
      answer: 2,
      explain: 'javac picks `f(Base)` from the static type of `b`. Inside it, `b.who()` is a virtual call, so the JVM runs `Sub.who()`.',
    },
    {
      q: 'What does this print?',
      code: `class Parent { static String name() { return "parent"; } }
class Child extends Parent { static String name() { return "child"; } }

Parent p = new Child();
System.out.println(p.name());`,
      options: ['parent', 'child', 'Compile error: static methods cannot be redeclared', 'NullPointerException'],
      answer: 0,
      explain: 'Static methods are hidden, not overridden. `p.name()` compiles to `invokestatic Parent.name()` based on the declared type.',
    },
    {
      q: 'What does this print?',
      code: `class A { String label = "A"; String label() { return label; } }
class B extends A { String label = "B"; String label() { return label; } }

A x = new B();
System.out.println(x.label + " " + x.label());`,
      options: ['B B', 'A A', 'B A', 'A B'],
      answer: 3,
      explain: 'Fields are not polymorphic: `x.label` reads `A`’s field because `x` is declared `A`. The method call is dispatched to `B.label()`, which reads `B`’s field.',
    },
    {
      q: 'What happens on `new JsonHandler()`?',
      code: `abstract class Handler {
    Handler() { init(); }
    abstract void init();
}
class JsonHandler extends Handler {
    private final List<String> types = new ArrayList<>();
    void init() { types.add("json"); }
}`,
      options: [
        'It works; `types` holds `[json]`',
        'Compile error: abstract methods cannot be called from a constructor',
        '`NullPointerException`: `init()` runs before `types` is initialised',
        'Compile error: a final field is modified in `init()`',
      ],
      answer: 2,
      explain: 'The `Handler` constructor runs first and dispatches to `JsonHandler.init()`, but subclass field initialisers have not run yet, so `types` is still null.',
    },
    {
      q: 'The intent is to remove the ID **1**. What does this print?',
      code: `List<Integer> ids = new ArrayList<>(List.of(1, 2, 3));
ids.remove(1);
System.out.println(ids);`,
      options: ['[2, 3]', '[1, 3]', '[1, 2, 3]', 'Compile error: ambiguous call'],
      answer: 1,
      explain: 'Overload resolution prefers `remove(int index)` (no boxing needed) over `remove(Object)`. Use `ids.remove(Integer.valueOf(1))` to remove by value.',
    },
    {
      q: 'What does this print?',
      code: `class CountingSet<E> extends HashSet<E> {
    int added = 0;
    @Override public boolean add(E e) { added++; return super.add(e); }
    @Override public boolean addAll(Collection<? extends E> c) {
        added += c.size();
        return super.addAll(c);
    }
}
var s = new CountingSet<String>();
s.addAll(List.of("a", "b", "c"));
System.out.println(s.added);`,
      options: ['3', '0', 'It depends on the JVM', '6'],
      answer: 3,
      explain: '`HashSet.addAll` (from `AbstractCollection`) calls `add` for each element, which is your override. Inheritance couples you to the parent’s self-calls; wrapping the set avoids it.',
    },
    {
      q: 'Does this compile?',
      code: `class Base { public void handle() { } }
class Sub extends Base { void handle() { } }`,
      options: [
        'Yes; `Sub.handle()` hides `Base.handle()`',
        'No; an override cannot reduce visibility from public to package-private',
        'Yes, but only with `@Override`',
        'No; `Sub` must call `super.handle()`',
      ],
      answer: 1,
      explain: 'Code holding a `Base` reference may call `handle()` from anywhere, so a subclass cannot narrow it. javac says "attempting to assign weaker access privileges".',
    },
    {
      q: 'How does the JVM find which `who()` to run for `b.who()` when `b` might be any subclass of `Base`?',
      options: [
        'It searches method names in the class hierarchy as strings on every call',
        'javac inserts an `instanceof` chain for every known subclass',
        '`invokevirtual` indexes the receiver class’s method table (vtable), where each overridable method has a fixed slot',
        'It always runs `Base.who()` unless the subclass is `final`',
      ],
      answer: 2,
      explain: 'A subclass’s vtable copies its parent’s and overwrites overridden slots. The JIT often goes further and inlines a call site that has seen only one class.',
    },
    {
      q: '`Circle extends Shape` overrides `Shape copy()` with `Circle copy()`. The JVM matches methods by exact descriptor, return type included. How does the override still work?',
      options: [
        'javac generates a synthetic bridge method `Shape copy()` in `Circle` that calls `Circle copy()`',
        'The JVM ignores return types when looking up methods',
        'javac rewrites the return type back to `Shape`',
        'Covariant returns work only for interfaces',
      ],
      answer: 0,
      explain: '`javap -p` on `Circle` shows both methods. The bridge fills `Shape.copy()`’s vtable slot and forwards to your version.',
    },
    {
      q: 'What does this print?',
      code: `class Base { String tag() { return "base"; } }
class Mid extends Base { String tag() { return "mid>" + super.tag(); } }
class Leaf extends Mid { String tag() { return "leaf>" + super.tag(); } }

System.out.println(new Leaf().tag());`,
      options: ['leaf>mid>base', 'leaf>base', 'leaf>leaf>leaf', 'StackOverflowError'],
      answer: 0,
      explain: '`super.tag()` is compiled to `invokespecial` on the direct parent, skipping dynamic dispatch, so each level calls exactly one level up.',
    },
    {
      q: 'What does this print?',
      code: `class Base {
    private String id() { return "base"; }
    String show() { return id(); }
}
class Sub extends Base { String id() { return "sub"; } }

System.out.println(new Sub().show());`,
      options: ['sub', 'Compile error: `id()` is already defined', 'base', 'Compile error: weaker access'],
      answer: 2,
      explain: 'Private methods cannot be overridden. `Sub.id()` is an unrelated new method, and `Base.show()` always calls `Base`’s private `id()`.',
    },
    {
      q: '`BaseController.authorize()` performs a security check that subclasses must never skip or replace. What do you use?',
      options: [
        'Make `authorize()` `protected`',
        'Make `authorize()` `final`',
        'Make `authorize()` `static`',
        'Add `@Override` to every subclass',
      ],
      answer: 1,
      explain: '`final` makes overriding a compile error. Static would also block overriding but loses access to instance state and is easy to hide by accident.',
    },
    {
      q: 'You need different logic depending on the runtime type of an **argument** (`Card`, `BankTransfer`), not the receiver. Overloads `fee(Card)` and `fee(BankTransfer)` get called with a `Payment` variable. What is the Java 21 way?',
      options: [
        'Overloads already pick by runtime type; it works',
        'Cast the argument to `Object` first',
        'Mark the overloads `final`',
        'A `switch` with type patterns over a `sealed` `Payment` interface',
      ],
      answer: 3,
      explain: 'Java dispatches dynamically on the receiver only; overloads bind on static types. A pattern switch over a sealed type (or the visitor pattern) dispatches on the argument and is checked for exhaustiveness.',
    },
    {
      q: 'Why is "favour composition over inheritance" good advice when extending a class you don’t own?',
      options: [
        'Inheritance is slower because of vtable lookups',
        'Subclasses depend on the parent’s internal self-calls, which can change between versions; a wrapper depends only on the public contract',
        'Composition is the only way to implement interfaces',
        'Inherited methods cannot be unit tested',
      ],
      answer: 1,
      explain: 'The `CountingSet` double count is the classic example: it breaks if `addAll` starts or stops calling `add`. A wrapper that forwards calls cannot be broken that way.',
    },
  ],
  'java-object-contracts': [
    {
      q: 'What does this print?',
      code: `class Money {
    final long cents;
    Money(long c) { cents = c; }
    public boolean equals(Object o) { return o instanceof Money m && cents == m.cents; }
    public int hashCode() { return Long.hashCode(cents); }
}
class TaggedMoney extends Money {
    final String tag;
    TaggedMoney(long c, String t) { super(c); tag = t; }
    public boolean equals(Object o) {
        return o instanceof TaggedMoney t && super.equals(t) && tag.equals(t.tag);
    }
}
Money m = new Money(500), t = new TaggedMoney(500, "promo");
System.out.println(m.equals(t) + " " + t.equals(m));`,
      options: ['true true', 'false false', 'true false', 'false true'],
      answer: 2,
      explain: 'A `TaggedMoney` is an instance of `Money`, so the parent says equal; a plain `Money` is not a `TaggedMoney`, so the child says not equal. Symmetry is broken.',
    },
    {
      q: 'What does this print?',
      code: `class Sku {
    final String code;
    Sku(String c) { code = c; }
    public boolean equals(Sku o) { return code.equals(o.code); }
    public int hashCode() { return code.hashCode(); }
}
Set<Sku> set = new HashSet<>();
set.add(new Sku("A"));
System.out.println(set.contains(new Sku("A")));`,
      options: ['true', 'false', 'Compile error', 'ClassCastException'],
      answer: 1,
      explain: '`equals(Sku)` is an overload. `HashSet` calls `equals(Object)`, which is still `Object`’s identity check. `@Override` would have turned this into a compile error.',
    },
    {
      q: 'What does this print?',
      code: `List<String> key = new ArrayList<>(List.of("a"));
Set<List<String>> seen = new HashSet<>();
seen.add(key);
key.add("b");
System.out.println(seen.contains(key) + " " + seen.size());`,
      options: ['true 1', 'false 0', 'true 2', 'false 1'],
      answer: 3,
      explain: 'The list’s hash changed after insertion, so the lookup goes to a different bucket. The entry is still there (size 1) but can no longer be found or removed.',
    },
    {
      q: 'What does this print?',
      code: `record Batch(String id, int[] counts) { }

var a = new Batch("x", new int[] {1});
var b = new Batch("x", new int[] {1});
System.out.println(a.equals(b));`,
      options: ['false', 'true', 'Compile error: records cannot hold arrays', 'It depends on the JVM'],
      answer: 0,
      explain: 'Record `equals` compares reference components with `Objects.equals`, and arrays use identity. Use a `List<Integer>` or override with `Arrays.equals`.',
    },
    {
      q: 'What does this print?',
      code: `var nums = List.of(new BigDecimal("1.0"), new BigDecimal("1.00"));
System.out.println(new HashSet<>(nums).size() + " " + new TreeSet<>(nums).size());`,
      options: ['1 1', '2 2', '2 1', '1 2'],
      answer: 2,
      explain: '`BigDecimal.equals` includes scale, so the `HashSet` keeps both. `compareTo` ignores scale and returns 0, and a `TreeSet` treats that as a duplicate.',
    },
    {
      q: 'What does this print?',
      code: `record Reading(double value) { }

System.out.println((Double.NaN == Double.NaN) + " "
    + new Reading(Double.NaN).equals(new Reading(Double.NaN)));`,
      options: ['false false', 'true true', 'false true', 'true false'],
      answer: 2,
      explain: '`==` follows IEEE 754, where NaN is never equal to itself. Records compare primitive components like the wrapper’s `compare`, so NaN equals NaN and reflexivity holds.',
    },
    {
      q: 'The intent is to store two different users. What does this print?',
      code: `record User(long id, String name) { }

Set<User> users = new TreeSet<>(Comparator.comparing(User::name));
users.add(new User(1, "Ana"));
users.add(new User(2, "Ana"));
System.out.println(users.size());`,
      options: ['1', '2', 'ClassCastException', '0'],
      answer: 0,
      explain: 'The comparator says the two are equal (same name), so `TreeSet` drops the second, even though the records are not `equals`. Add `.thenComparingLong(User::id)`.',
    },
    {
      q: 'What happens the first time you log `customer`?',
      code: `class Customer {
    List<Order> orders = new ArrayList<>();
    public String toString() { return "Customer" + orders; }
}
class Order {
    Customer customer;
    public String toString() { return "Order(" + customer + ")"; }
}
// customer.orders contains order, and order.customer == customer
log.info("loaded {}", customer);`,
      options: [
        'It prints the customer and its orders once',
        '`StackOverflowError` from the two `toString` methods calling each other',
        'It prints `Customer[...]` because Java detects the cycle',
        'Compile error: recursive `toString`',
      ],
      answer: 1,
      explain: 'Each `toString` calls the other forever. Print ids in `toString`, never whole associated objects (JPA entities hit this with bidirectional relations).',
    },
    {
      q: 'How does javac implement a record’s `equals`, `hashCode` and `toString`?',
      options: [
        'It writes field-by-field Java source into the class before compiling',
        'They are inherited unchanged from `java.lang.Record`',
        'Through reflection on every call',
        'Each one is an `invokedynamic` call bootstrapped by `java.lang.runtime.ObjectMethods`, which builds the implementation at first use',
      ],
      answer: 3,
      explain: '`javap -c` on a record shows `invokedynamic ... equals`. Generating the logic at run time keeps class files small and lets the JDK improve it without recompiling.',
    },
    {
      q: 'What is `Object.hashCode()` on HotSpot by default?',
      options: [
        'The object’s memory address, which changes when the GC moves it',
        'An identity hash generated on first call and stored in the object header, stable for the object’s lifetime',
        'The sum of the hash codes of its fields',
        'Always 0 unless overridden',
      ],
      answer: 1,
      explain: 'By default HotSpot uses a thread-local pseudo-random generator, not the address. Storing it in the header keeps it stable when compacting collectors move the object.',
    },
    {
      q: 'An `Account` entity uses `getClass() == o.getClass()` in `equals`, comparing ids. `proxy` is a Hibernate lazy proxy for account 7 (a generated subclass of `Account`). What does `account7.equals(proxy)` return?',
      options: [
        '`false`, because the proxy’s class is a generated subclass of `Account`',
        '`true`, because Hibernate overrides `getClass()`',
        'It throws `LazyInitializationException`',
        '`true`, because both have id 7',
      ],
      answer: 0,
      explain: 'The proxy is a runtime subclass, so the classes differ. Entity `equals` therefore usually uses `instanceof` and compares a stable id or natural key through getters.',
    },
    {
      q: 'You need an immutable `OrderLine(Sku sku, int quantity)` value used as a `HashMap` key. Best choice?',
      options: [
        'A class with `equals` only; `hashCode` is optional for keys',
        'A `record`',
        'A class that inherits `equals` and `hashCode` from `Object`',
        'A mutable class with setters and a `getClass()`-based `equals`',
      ],
      answer: 1,
      explain: 'Records are final, immutable (shallowly) and generate a correct `equals`/`hashCode` from all components.',
    },
    {
      q: 'Two `BigDecimal` prices, `10.0` and `10.00`, must count as the same amount. How do you compare them?',
      options: ['`a.equals(b)`', '`a == b`', '`a.compareTo(b) == 0`', '`a.hashCode() == b.hashCode()`'],
      answer: 2,
      explain: '`equals` also compares scale, so it returns false here. `compareTo` compares numeric value only.',
    },
    {
      q: 'Why do style guides say to make a class `final` when its `equals` uses `instanceof`?',
      options: [
        '`instanceof` does not compile on non-final classes',
        '`final` classes get a faster `hashCode`',
        'It stops subclasses that add value fields and break symmetry or transitivity',
        'The JIT can only inline `equals` on final classes',
      ],
      answer: 2,
      explain: 'There is no way to add a value field in a subclass and keep the contract. Forbidding subclasses removes the problem; composition covers the "money with a tag" case.',
    },
    {
      q: 'The contract requires `a.equals(b)` ⇒ `a.hashCode() == b.hashCode()`, but **not** the reverse. Why?',
      options: [
        'Hash codes are only 32 bits, so different objects must sometimes collide; hash tables use `equals` to tell colliding keys apart',
        'The reverse would make `HashMap` slower',
        'It is an old rule kept only for compatibility',
        'The reverse holds for records but not classes',
      ],
      answer: 0,
      explain: 'There are far more possible objects than ints, so collisions are unavoidable. The hash picks the bucket, then `equals` decides.',
    },
  ],
  'java-immutability': [
    {
      q: 'What happens?',
      code: `final List<String> tags = new ArrayList<>();
tags.add("vip");
System.out.println(tags);`,
      options: [
        'Compile error: `tags` is final',
        '`UnsupportedOperationException`',
        'Prints `[]`',
        'Prints `[vip]`',
      ],
      answer: 3,
      explain: '`final` makes the reference fixed. The `ArrayList` it points to is still mutable.',
    },
    {
      q: 'What does this print?',
      code: `List<String> src = new ArrayList<>(List.of("a"));
List<String> view = Collections.unmodifiableList(src);
src.add("b");
System.out.println(view);`,
      options: ['[a]', '[a, b]', 'UnsupportedOperationException', '[b]'],
      answer: 1,
      explain: '`unmodifiableList` wraps the original. You can’t modify through the view, but changes to `src` show through it.',
    },
    {
      q: 'What does this print?',
      code: `final class Order {
    private final List<String> items;
    Order(List<String> items) { this.items = items; }
    List<String> items() { return items; }
}
var input = new ArrayList<>(List.of("book"));
var order = new Order(input);
input.add("pen");
System.out.println(order.items());`,
      options: ['[book]', 'UnsupportedOperationException', '[book, pen]', 'Compile error: final field'],
      answer: 2,
      explain: 'The constructor stores the caller’s list, so the caller can still change the order. Use `this.items = List.copyOf(items)`.',
    },
    {
      q: 'What does this print?',
      code: `record Team(String name, List<String> members) { }

var list = new ArrayList<>(List.of("ana"));
var team = new Team("core", list);
list.add("bo");
System.out.println(team.members().size());`,
      options: ['1', '2', 'UnsupportedOperationException', 'Compile error: records need immutable components'],
      answer: 1,
      explain: 'Records only make the field final. Add a compact constructor `Team { members = List.copyOf(members); }` to make it deep.',
    },
    {
      q: 'What happens?',
      code: `List<String> names = List.of("ana", null);`,
      options: [
        'A list `[ana, null]`',
        'A list `[ana]` with the null dropped',
        'Compile error',
        '`NullPointerException`',
      ],
      answer: 3,
      explain: '`List.of`, `Set.of`, `Map.of` and `List.copyOf` reject null elements. `Stream.toList()` and `Collections.unmodifiableList` allow them.',
    },
    {
      q: 'What happens?',
      code: `Map<String, Integer> limits = Map.of("free", 10, "free", 100);`,
      options: [
        '`IllegalArgumentException: duplicate key: free`',
        'The map holds `free=100`',
        'The map holds `free=10`',
        'Compile error',
      ],
      answer: 0,
      explain: '`Map.of` rejects duplicate keys at creation instead of silently keeping one value.',
    },
    {
      q: 'What is wrong with this constant?',
      code: `public final class Roles {
    public static final String[] ALL = {"user", "admin"};
}`,
      options: [
        'Nothing; `final` makes the array immutable',
        'Any caller can write `Roles.ALL[1] = "root"`; expose `List.of("user", "admin")` instead',
        'Arrays can’t be `static`',
        'It doesn’t compile without a constructor',
      ],
      answer: 1,
      explain: 'Array elements are always writable. A `List.of` constant cannot be changed by anyone.',
    },
    {
      q: 'What does this print?',
      code: `List<Integer> a = List.of(1, 2);
List<String> src = new ArrayList<>(List.of("x"));
List<String> view = Collections.unmodifiableList(src);
System.out.println((List.copyOf(a) == a) + " " + (List.copyOf(view) == view));`,
      options: ['true true', 'false false', 'true false', 'false true'],
      answer: 2,
      explain: '`List.copyOf` returns the same instance when the input is already an immutable JDK list. A view might still change through `src`, so it must be copied.',
    },
    {
      q: 'What does the Java Memory Model guarantee about `final` fields?',
      options: [
        'Nothing; you need `volatile` for any cross-thread visibility',
        'Final fields are stored in a special thread-safe memory region',
        'Writing a final field locks the object',
        'Once the constructor finishes, any thread that sees the object reference sees the final fields’ constructed values, if `this` didn’t escape',
      ],
      answer: 3,
      explain: 'This "freeze" at the end of the constructor is why immutable objects can be shared without synchronisation. Leaking `this` during construction voids it.',
    },
    {
      q: 'Why should a constructor copy a mutable argument **before** validating it?',
      options: [
        'Validation is faster on the copy',
        'Another thread could change the argument between the check and the copy, so you would store an unvalidated value',
        'The JVM forbids reading arguments after the first statement',
        'Copying first avoids a compile warning',
      ],
      answer: 1,
      explain: 'Check-then-copy is a time-of-check/time-of-use race. Copy into your own field, then validate what you stored.',
    },
    {
      q: 'A getter must return the cart’s items. Callers only read them and must **not** see items added later. Best return value?',
      options: [
        '`return items;`',
        '`return Collections.unmodifiableList(items);`',
        '`return List.copyOf(items);`',
        '`return items.toArray();`',
      ],
      answer: 2,
      explain: '`List.copyOf` is an unmodifiable snapshot. The unmodifiable view would show later additions; returning the field leaks write access.',
    },
    {
      q: 'Your immutable `Money` record needs an "add" operation. Best design?',
      options: [
        'A method `plus(Money other)` that returns a new `Money`',
        'Make `amount` non-final and add a setter',
        'Store the amount in an `AtomicReference` and update it',
        'Records can’t have methods; use a utility class',
      ],
      answer: 0,
      explain: 'Immutable types express change by returning new instances, like `BigDecimal.add` and `LocalDate.plusDays`.',
    },
    {
      q: 'A config object is read by 200 request threads and never changes after startup. Why build it as an immutable record instead of a mutable bean behind a lock?',
      options: [
        'Records are stored off-heap',
        'With no writes after construction there are no races, so reads need no locks and threads never block',
        'Records are automatically `volatile`',
        'Mutable beans cannot be shared between threads at all',
      ],
      answer: 1,
      explain: 'Immutability removes the shared mutable state that locks exist to protect. Publish the new config by swapping a reference if it ever must change.',
    },
    {
      q: 'Where does immutability cost you, and what is the usual mitigation?',
      options: [
        'It makes method calls slower; mark the class `final`',
        'It prevents garbage collection; call `System.gc()`',
        'Each change allocates a new object; build with a mutable builder (`StringBuilder`, a local `ArrayList`) and freeze once at the end',
        'It doubles the heap size; increase `-Xmx`',
      ],
      answer: 2,
      explain: 'Short-lived objects are cheap with generational GC, but tight loops of small changes add up. Building mutably and freezing once gets both.',
    },
    {
      q: 'Why is `String` declared `final`?',
      options: [
        'So the JIT can skip bounds checks',
        'A subclass could add mutable state or override methods, breaking the immutability that the string pool, cached hash codes and security checks rely on',
        'Because `String` is a primitive type',
        'To prevent `String` from being used as a map key',
      ],
      answer: 1,
      explain: 'Immutability is only safe if nobody can extend the class. Shared pooled literals and cached `hashCode` both depend on strings never changing.',
    },
  ],
}
