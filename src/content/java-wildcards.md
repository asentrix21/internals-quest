## The idea

An `Integer` is a `Number`, so it feels like a `List<Integer>` should be a `List<Number>`. It is not, and the compiler rejects the assignment. If it were allowed, this would compile:

```text
List<Integer> ids = new ArrayList<>();
List<Number> nums = ids;   // pretend this is legal
nums.add(2.5);             // a Double is a Number, so fine...
Integer id = ids.get(0);   // ...but ids now holds a Double
```

So generics are **invariant**: `List<A>` and `List<B>` are unrelated types, whatever the relation between `A` and `B`. That is safe but rigid. A method `sum(List<Number>)` would refuse a `List<Integer>`.

**Wildcards** give the flexibility back, in a controlled way:

- `List<? extends Number>`: a list of *some* subtype of `Number`. You can read `Number`s out. You cannot add (except `null`).
- `List<? super Integer>`: a list of *some* supertype of `Integer`. You can add `Integer`s. Reads come back as `Object`.
- `List<?>`: a list of something. Read as `Object`, add nothing but `null`.

## How it works inside

The compiler treats each wildcard as an unknown type it calls a **capture**, shown in error messages as `CAP#1`. For `List<? extends Number>`, it knows `CAP#1` is some subtype of `Number`, so `get` returns something assignable to `Number`. It cannot know which subtype, so `add(3)` fails: `CAP#1` might be `Double`.

For `List<? super Integer>`, `CAP#1` is `Integer` or above, so adding an `Integer` is always safe. Reading gives only `Object`, the one type every supertype shares.

That gives the rule from *Effective Java*, **PECS: Producer `extends`, Consumer `super`**.

```text
Collections.copy(List<? super T> dest, List<? extends T> src)
                      consumer of T          producer of T
                      (you write into it)    (you read from it)

copy(List<Number>, List<Integer>)    T = Integer: dest accepts Integers, src produces them
```

The same rule runs through the JDK. `List.sort(Comparator<? super E>)` lets you sort `List<Order>` with a `Comparator<Entity>`, because a comparator *consumes* the elements. `Stream.map(Function<? super T, ? extends R>)` lets a `Function<Object, String>` map a `Stream<Integer>` into a `Stream<CharSequence>`.

**Arrays work the other way.** They are **covariant**: `Integer[]` is a `Number[]`. That is only safe because arrays are reified. Every array knows its component type, and the JVM checks each store. Put a `Double` into an `Integer[]` through a `Number[]` reference and you get `ArrayStoreException` at runtime. Generics are erased, so the JVM cannot make that check. The compiler forbids the assignment instead and catches the bug at compile time.

| | Arrays | Generics |
|---|---|---|
| Subtyping | covariant (`Integer[]` is a `Number[]`) | invariant, wildcards opt in |
| Element type at runtime | known | erased |
| Bad store caught | runtime, `ArrayStoreException` | compile time |

## Code you will write

```java
import java.util.*;

record Entity(long id) {}

// Producer: we only read Numbers out, so accept List<Integer>, List<Double>, ...
static double total(Collection<? extends Number> amounts) {
    double sum = 0;
    for (Number n : amounts) sum += n.doubleValue();
    return sum;
}

// Consumer: we only write Integers in, so accept List<Integer>, List<Number>, List<Object>.
static void addRetryDelays(List<? super Integer> sink) {
    for (int ms = 100; ms <= 800; ms *= 2) sink.add(ms);
}

// Both, with PECS: dest consumes T, src produces T.
static <T> void copyInto(Collection<? super T> dest, Collection<? extends T> src) {
    dest.addAll(src);
}

// Bounded max that also works for LocalDate (which is Comparable<ChronoLocalDate>).
static <T extends Comparable<? super T>> T latest(Collection<? extends T> items) {
    return Collections.max(items);
}

// Wildcard capture: List<?> cannot set, so delegate to a private generic helper.
static void swap(List<?> list, int i, int j) { swapHelper(list, i, j); }
private static <T> void swapHelper(List<T> list, int i, int j) {
    T tmp = list.get(i);
    list.set(i, list.get(j));
    list.set(j, tmp);
}
```

Callers write ordinary types. `total(List.of(1, 2, 3))`, `addRetryDelays(new ArrayList<Number>())` and `latest(List.of(LocalDate.now()))` all compile. Wildcards belong in **parameters**, not return types. A method returning `List<? extends Number>` pushes the awkwardness onto every caller.

## Coming from Rails

- Ruby arrays have no element type, so variance never comes up. Every Ruby `Array` behaves like a raw Java `List`: anything goes in, and you find out on the way out.
- A method that only iterates (`amounts.sum`) maps to a `? extends` parameter. A method that only pushes (`sink << x`) maps to `? super`.
- Ruby's frozen arrays are the nearest thing to a safe covariant collection: if nothing can be added, reading a list of subtypes as supertypes is harmless. That is exactly the guarantee `? extends` gives.
- Rails code rarely needs to sort a list of models with a comparator written for a parent class. In Java, `Comparator<? super T>` makes that work across a class hierarchy.

## Gotchas

- **`List<Object>` is not "any list".** `print(List<Object>)` rejects a `List<String>`. Use `List<?>` for read-only "any list" parameters.
- **`T extends Comparable<T>` is too strict.** It rejects `LocalDate` and any subclass that inherits `compareTo` from a parent. Write `T extends Comparable<? super T>`.
- **Adding to `? extends`.** `List<? extends Number>` rejects `add(3)` with `int cannot be converted to CAP#1`. If you need to write, you need `? super` or a concrete type.
- **`List<?>` cannot `set` its own elements.** `list.set(i, list.get(j))` fails because the two captures are not known to be the same type. Fix with a private generic helper, as in `swap` above.
- **Array covariance hides bugs until runtime.** A `Number[]` parameter happily accepts an `Integer[]`, then throws `ArrayStoreException` on a `Double` store. Prefer `List<T>` in APIs.

## Interview questions

**Why is `List<Integer>` not a subtype of `List<Number>`?** If it were, code could add a `Double` through the `List<Number>` reference and corrupt the `List<Integer>`. Erasure means the runtime cannot catch that store, so the compiler forbids the conversion.

**Explain PECS with an example.** If a parameter produces values you read, use `? extends T`. If it consumes values you write, use `? super T`. `Collections.copy(List<? super T> dest, List<? extends T> src)` is the textbook case.

**Why are arrays covariant and generics invariant?** Arrays predate generics and were made covariant so methods like `Arrays.sort(Object[])` could take any array. That is safe only because arrays check each store at runtime. Generics are erased and have no such check, so they are invariant and use wildcards for opt-in variance.

**What is the difference between `List<?>` and `List<Object>`?** `List<Object>` is a specific type that accepts any element but only matches `List<Object>`. `List<?>` matches a list of any element type, but you cannot add to it except `null`.

## Try it

In `jshell`:

```java
Number[] slots = new Integer[3];
slots[0] = 2.5                      // ArrayStoreException: java.lang.Double
List<? extends Number> nums = new ArrayList<Integer>(List.of(1, 2));
nums.get(0)                         // 1, typed Number
nums.add(3)                         // compile error: int cannot be converted to a capture of ? extends Number
List<? super Integer> sink = new ArrayList<Number>();
sink.add(1)                         // true
```

Observe that the array failed at runtime while the list failed at compile time. Then try `Comparator<Object> byText = Comparator.comparing(Object::toString); List<Integer> xs = new ArrayList<>(List.of(10, 9, 100)); xs.sort(byText); xs` and explain why a `Comparator<Object>` is allowed to sort `Integer`s.
