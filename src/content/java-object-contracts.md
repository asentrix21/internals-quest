## The idea

`equals`, `hashCode`, `toString` and `compareTo` are promises that the whole standard library relies on. `HashMap`, `HashSet`, `List.contains`, `TreeMap`, `assertEquals` and every log line call them without asking whether you wrote them correctly. Break a promise and nothing throws; collections quietly lose items or hold duplicates.

The basics (`==` vs `equals`, overriding `hashCode` with `equals`) are in the java-equality and java-hashmap levels. This level is about the full contracts and the subtle ways real code breaks them.

## How it works inside

The `equals` contract, from `Object`'s Javadoc, for non-null `x`, `y`, `z`:

| Rule | Meaning |
|---|---|
| Reflexive | `x.equals(x)` is true |
| Symmetric | `x.equals(y)` equals `y.equals(x)` |
| Transitive | `x.equals(y)` and `y.equals(z)` imply `x.equals(z)` |
| Consistent | repeated calls give the same answer while the fields used don't change |
| Non-null | `x.equals(null)` is false |

And for `hashCode`: equal objects **must** have equal hash codes; unequal objects **may** collide.

**Subclasses break symmetry.** Suppose `Money.equals` uses `o instanceof Money` and `TaggedMoney extends Money` adds a `tag` field and checks `o instanceof TaggedMoney`. Then `money.equals(tagged)` is true (a `TaggedMoney` is a `Money`), but `tagged.equals(money)` is false. There is no way to add a value field in a subclass and keep the contract. Your choices:

- **`instanceof` plus a `final` class** (or a record, which is implicitly final). The usual answer for value types.
- **`getClass() == o.getClass()`**: symmetric, but a subclass with no extra state is never equal to its parent. That breaks frameworks that generate runtime subclasses, such as Hibernate proxies.
- **Composition**: `TaggedMoney` holds a `Money` instead of extending it.

**Default `Object` methods.** `equals` is identity. `hashCode` is an **identity hash**: HotSpot generates it on first call (a thread-local pseudo-random number by default, not the memory address) and stores it in the object header, so it survives the GC moving the object.

**Records** generate `equals`, `hashCode` and `toString` through an `invokedynamic` call to `java.lang.runtime.ObjectMethods.bootstrap`, which builds the implementation at first use. Reference components are compared with `Objects.equals`; primitive components with the wrapper's comparison, so a `double` component holding `NaN` equals another `NaN`, unlike `==`. Array components are compared by reference.

**`compareTo` consistent with equals.** `TreeSet` and `TreeMap` never call `equals`. They treat `compareTo == 0` as "same element". `BigDecimal("1.0")` and `BigDecimal("1.00")` are not `equals` (different scale) but compare as 0. So a `HashSet` keeps both and a `TreeSet` keeps one.

## Code you will write

```java
import java.math.BigDecimal;
import java.util.*;

// Value type: final class, instanceof pattern, all fields in both methods.
final class Sku {
    private final String vendor;
    private final String code;

    Sku(String vendor, String code) {
        this.vendor = Objects.requireNonNull(vendor);
        this.code = Objects.requireNonNull(code);
    }

    @Override public boolean equals(Object o) {
        if (this == o) return true;                       // fast path
        return o instanceof Sku other
            && vendor.equals(other.vendor)
            && code.equals(other.code);
    }

    @Override public int hashCode() { return Objects.hash(vendor, code); }

    @Override public String toString() { return vendor + ":" + code; }   // no secrets, no cycles
}

// Or let the compiler write all three.
record OrderLine(Sku sku, int quantity) { }

public class Main {
    public static void main(String[] args) {
        var a = new Sku("acme", "A-1");
        var b = new Sku("acme", "A-1");
        System.out.println(a.equals(b) + " " + (a.hashCode() == b.hashCode()));   // true true
        System.out.println(Set.of(new OrderLine(a, 2)).contains(new OrderLine(b, 2)));   // true

        // A comparator that names every field the "identity" depends on.
        record User(long id, String name) { }
        var users = new TreeSet<>(Comparator.comparing(User::name).thenComparingLong(User::id));
        users.add(new User(1, "Ana"));
        users.add(new User(2, "Ana"));
        System.out.println(users.size());                 // 2

        var prices = List.of(new BigDecimal("1.0"), new BigDecimal("1.00"));
        System.out.println(new HashSet<>(prices).size() + " " + new TreeSet<>(prices).size());   // 2 1
    }
}
```

## Coming from Rails

- Ruby splits equality into `==` (value), `eql?` (used by `Hash`) and `equal?` (identity). Java folds `==` and `eql?` into one `equals`, and `==` is Ruby's `equal?`.
- Ruby's `Hash` needs `eql?` and `hash` to agree, the same contract as Java's `equals`/`hashCode`. Ruby's `Struct` and `Data.define` generate both, like Java records.
- ActiveRecord's `==` compares class and `id`, which is the `getClass()` style. In Java/JPA the proxy subclass breaks that, so entity `equals` usually uses `instanceof` and an id or natural key.
- Ruby's `<=>` and `Comparable` match Java's `compareTo`, but Ruby's `Set` and `Hash` never use `<=>`. Java's `TreeSet` uses only `compareTo`.
- `inspect` is Ruby's `toString`. Both should be cheap and must not walk an association graph.

## Gotchas

- **`equals(Sku other)` overloads instead of overriding.** `HashSet` calls `equals(Object)`, so it falls back to identity. Use `Object` as the parameter type and `@Override`.
- **Mutable fields in `hashCode`.** Change a field after adding the object to a `HashSet` and it sits in the wrong bucket: `contains` returns false and `remove` fails. Key on immutable fields only.
- **Arrays in records.** `record Batch(int[] counts)` compares arrays by reference. Use a `List<Integer>`, or override `equals`/`hashCode` with `Arrays.equals`/`Arrays.hashCode`.
- **Cyclic `toString`.** `Customer.toString` prints its orders, each `Order.toString` prints its customer: `StackOverflowError` the first time you log it. Print ids, not whole objects.
- **Comparator ignoring fields.** A `TreeSet` sorted by name alone drops a second user with the same name. Add `thenComparing` on a unique field.
- **`BigDecimal` keys.** `1.0` and `1.00` are unequal in a `HashMap` but equal in a `TreeMap`. Normalise with `stripTrailingZeros()` or compare with `compareTo`.

## Interview questions

- **Why can't you add a field in a subclass and keep `equals` correct?** With `instanceof`, the parent accepts the child but the child rejects the parent, breaking symmetry; making both lenient breaks transitivity. Use composition or make the value class final.
- **`getClass()` or `instanceof` in `equals`?** `instanceof` respects Liskov and works with proxies, and is safe if the class is final. `getClass()` is strictly symmetric but no subclass instance can ever equal a parent instance.
- **Is Object's default hashCode the memory address?** No. HotSpot generates an identity hash on first call and stores it in the object header, so it stays stable when the GC moves the object.
- **What does "compareTo consistent with equals" mean and why care?** `a.compareTo(b) == 0` exactly when `a.equals(b)`. Sorted collections use only `compareTo`, so an inconsistent ordering makes `TreeSet` and `HashSet` disagree about duplicates.
- **What do records generate for equals?** Component-wise comparison of every component, built at runtime by `ObjectMethods` via `invokedynamic`. Arrays compare by reference, doubles by `Double.compare`.

## Try it

In `jshell`:

```java
var key = new ArrayList<>(List.of("a"));
var seen = new HashSet<List<String>>();
seen.add(key);
key.add("b");
seen.contains(key)
seen.iterator().next() == key
```

Observe `false` then `true`: the set still holds the exact object but can't find it, because its hash changed. Then try `record R(double d) {}` and compare `new R(Double.NaN).equals(new R(Double.NaN))` with `Double.NaN == Double.NaN`.
