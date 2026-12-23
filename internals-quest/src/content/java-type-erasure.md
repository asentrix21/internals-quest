## The idea

Generics let you write one class or method that works for many types and still have the compiler check them. `List<Order>` tells the compiler that only `Order` goes in and `Order` comes out, so you never cast by hand and a wrong `add` fails at compile time, not in production.

Java added generics in Java 5, ten years after the language shipped. Millions of lines already used raw `List` and `Map`. To keep that code running unchanged, Java chose **type erasure**: generics exist only at compile time. The compiler checks your types, then throws most of them away. At runtime a `List<Order>` and a `List<String>` are both plain `ArrayList` objects.

That one decision explains almost every generics interview question: why you cannot write `new T()`, why `instanceof List<String>` fails, and why a raw list can smuggle an `Integer` into a `List<String>`.

## How it works inside

The compiler does three things to generic code:

1. **Replaces each type variable with its bound.** An unbounded `T` becomes `Object`. `T extends Comparable<T>` becomes `Comparable`.
2. **Inserts casts at the call site.** `String s = names.get(0)` compiles to `String s = (String) names.get(0)`. The cast lives in *your* code, not inside `ArrayList`.
3. **Generates bridge methods** so overriding still works after erasure.

```text
source                               bytecode after erasure
--------------------------------     -------------------------------------
class Box<T> { T value; }            class Box { Object value; }
String s = box.value;                String s = (String) box.value;

class ByTotal                        class ByTotal implements Comparator {
  implements Comparator<Order> {       int compare(Order a, Order b) {...}
  int compare(Order a, Order b)        // synthetic bridge:
}                                      int compare(Object a, Object b) {
                                         return compare((Order) a, (Order) b);
                                       }
                                     }
```

The interface method erased to `compare(Object, Object)`. Your method takes `Order`, so it does not override it. The compiler adds a **bridge method** with the erased signature that casts and delegates. Reflection shows both; `Method.isBridge()` tells them apart.

What erasure prevents, and why:

| You write | Result | Reason |
|---|---|---|
| `new T()` | compile error | No `T` exists at runtime to call a constructor on |
| `new T[10]` | compile error ("generic array creation") | Arrays must know their component type at runtime |
| `o instanceof List<String>` (with `o` an `Object`) | compile error | The runtime only sees `List` |
| `static T instance` | compile error | One static field is shared by every `Box<X>` |
| `process(List<String>)` and `process(List<Integer>)` | compile error ("same erasure") | Both become `process(List)` |

Erasure is not total. **Declarations** keep their generic signatures in the class file. A field typed `List<Order>`, or a class declared `extends Base<Order>`, can be read back with `getGenericType()` or `getGenericSuperclass()`. Jackson's `TypeReference` and Spring's `ParameterizedTypeReference` rely on this: you create an anonymous subclass so the type argument is written into a class declaration.

**Raw types** (`List` with no type argument) switch generic checking off. Mixing raw and generic code causes **heap pollution**: a variable of type `List<String>` pointing at a list that holds an `Integer`. Nothing fails at the bad `add`. The `ClassCastException` appears later, at the compiler-inserted cast, often far from the real bug.

## Code you will write

```java
import java.util.*;
import java.util.function.Supplier;

// Bounded type: T must be comparable to itself (or a supertype; see the Wildcards level).
static <T extends Comparable<? super T>> T maxOf(List<T> items) {
    T best = items.get(0);
    for (T item : items) if (item.compareTo(best) > 0) best = item;
    return best;
}

// You cannot write new T(). Ask the caller for a factory instead.
class Pool<T> {
    private final Deque<T> free = new ArrayDeque<>();
    private final Supplier<T> factory;
    Pool(Supplier<T> factory) { this.factory = factory; }
    T acquire() { return free.isEmpty() ? factory.get() : free.pop(); }
    void release(T item) { free.push(item); }
}

// You cannot write new T[n]. Take a Class<T> token, or use a List<T>.
static <T> T[] newArray(Class<T> type, int n) {
    @SuppressWarnings("unchecked")
    T[] arr = (T[]) java.lang.reflect.Array.newInstance(type, n);
    return arr;
}

var pool = new Pool<>(StringBuilder::new);
String[] slots = newArray(String.class, 4);   // a real String[], not Object[]
```

When you must interoperate with legacy raw collections, wrap them with `Collections.checkedList(list, String.class)`. It checks every insert at runtime, so the bad `add` fails at the line that caused it.

## Coming from Rails

- Ruby has no generics. An `Array` holds anything and you find out at runtime, like Java's raw `List`. Generics move that check to compile time.
- Duck typing (`respond_to?`) is closer to a Java interface bound, `<T extends Payable>`, than to a type parameter. The bound says what methods `T` must have.
- Sorbet's `T::Array[Order]` is also erased: it checks statically and the runtime array does not know its element type. That is the same trade Java made.
- Rails' `Model.new` works because classes are objects you pass around. Java's equivalent is passing `Class<T>` or a `Supplier<T>`, because `T` alone carries nothing at runtime.

## Gotchas

- **Raw types in new code.** `List items = new ArrayList<>()` compiles with only a warning and disables checking. Always give a type argument, or `List<?>` if you do not care.
- **The cast fails far from the bug.** Heap pollution throws at the read, not the write. Fix: no raw types, and `Collections.checkedList` at legacy boundaries.
- **Generic varargs.** `static <T> T[] arr(T... xs) { return xs; }` returns an `Object[]` when called from another generic method, and `String[] s = pair("a", "b")` throws `ClassCastException`. Return a `List<T>` instead, and only add `@SafeVarargs` when the method never stores into or leaks the array.
- **Unchecked casts lie quietly.** `(T) o` checks nothing. The failure comes at the caller's assignment, or never if the caller stores it as `Object`.
- **Static members are shared.** `Box<String>.count` and `Box<Integer>.count` are the same field.
- **Overloads that differ only by type argument** do not compile. Rename them (`processNames`, `processIds`).

## Interview questions

**What is type erasure and why did Java choose it?** The compiler checks generic types, then replaces type variables with their bounds and inserts casts. It was chosen for migration compatibility: pre-Java-5 code and libraries had to keep working with generic code, without a new collections library.

**Why can't you create a generic array?** Arrays are reified: each one knows its component type and checks every store. With `T` erased, the JVM cannot create a `T[]` that enforces `T`, so the compiler forbids it.

**What is a bridge method?** A synthetic method the compiler generates when a generic method's erased signature differs from the overriding one, such as `compare(Object, Object)` delegating to `compare(Order, Order)`. It keeps polymorphism working after erasure.

**How do libraries like Jackson recover `List<Order>` at runtime?** Generic types in declarations survive erasure. An anonymous subclass of `TypeReference<List<Order>>` records the type argument in its superclass signature, which reflection reads back.

**What is heap pollution?** A variable of a parameterized type refers to an object that is not of that type, usually via raw types or unchecked casts. It surfaces as a `ClassCastException` at a compiler-inserted cast.

## Try it

In `jshell`:

```java
List<String> names = new ArrayList<>();
List raw = names;
raw.add(42);                         // warning only
names.size()                         // 1
String s = names.get(0)              // ClassCastException here
new ArrayList<String>().getClass() == new ArrayList<Integer>().getClass()   // true
```

Then declare `class ByLen implements Comparator<String> { public int compare(String a, String b) { return a.length() - b.length(); } }` and run `Arrays.stream(ByLen.class.getDeclaredMethods()).forEach(m -> System.out.println(m + " " + m.isBridge()))`. You should see two `compare` methods, one marked as a bridge.
