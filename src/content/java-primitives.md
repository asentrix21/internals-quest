## The idea

Java has two kinds of values. **Primitives** are raw numbers and flags stored directly where they're declared. **References** point to objects on the heap. There are exactly eight primitives:

| Type | Size | Range / notes |
|---|---|---|
| `byte` | 8 bits | -128 to 127 |
| `short` | 16 bits | -32,768 to 32,767 |
| `int` | 32 bits | about ±2.1 billion; the default for integer literals |
| `long` | 64 bits | about ±9.2 × 10^18; literals need an `L` suffix |
| `float` | 32 bits | about 7 decimal digits of precision |
| `double` | 64 bits | about 15–16 digits; the default for decimal literals |
| `char` | 16 bits | unsigned, 0 to 65,535 (one UTF-16 unit) |
| `boolean` | JVM-defined | `true` / `false`, not a number |

Each primitive has a **wrapper** class (`Integer`, `Long`, `Double`, `Character`, `Boolean`, …). Wrappers exist because collections, generics and nullable fields need objects. **Autoboxing** converts between the two for you, which is convenient and also the source of most of the bugs on this page.

## How it works inside

Autoboxing is a compile-time rewrite. `javac` inserts method calls, and `javap -c` shows them:

```text
Integer n = 5;        →  Integer n = Integer.valueOf(5);
int m = n;            →  int m = n.intValue();
Long total += x;      →  total = Long.valueOf(total.longValue() + x);
```

`Integer.valueOf` checks a cache first. The JLS requires boxing to return the same object for values from **-128 to 127**, so `Integer`, `Long`, `Short` and `Byte` keep a static array of those instances. `Character` caches 0 to 127, `Boolean` has two constants, and `Double` and `Float` never cache. On JDK 21 with default settings, the `Integer` upper bound can be raised with `-XX:AutoBoxCacheMax=<n>`. (The `==` consequences are covered in the Equality level.)

Memory is where it bites. An `int` in an `int[]` is 4 bytes. A boxed `Integer` is a full object: a 12-byte header plus the 4-byte value, padded to 16 bytes, plus a 4-byte (compressed) reference in the array or list that points to it. So `List<Integer>` costs roughly 5 times more than `int[]`, its values are scattered around the heap instead of sitting in one block, and the GC has to trace every one.

```text
int[]          [ 7 | 42 | 9 ]                    one 12-byte block of values
List<Integer>  [ ref | ref | ref ] → Integer(7)  three extra objects, 16 B each
                                   → Integer(42)
                                   → Integer(9)
```

Unboxing calls a method on the reference. If the reference is `null`, that call throws `NullPointerException`, even when the line looks like plain arithmetic.

## Code you will write

```java
import java.util.*;
import java.util.stream.*;

record Order(String sku, int quantity, long priceCents) {}

class StockReport {
    // Wrapper: the DB column is nullable, so null must be representable.
    private Integer reorderLevel;

    static long totalCents(List<Order> orders) {
        long total = 0;                        // primitive accumulator, no boxing
        for (Order o : orders) total += o.priceCents() * o.quantity();
        return total;
    }

    static int totalUnits(List<Order> orders) {
        return orders.stream().mapToInt(Order::quantity).sum();   // IntStream, no boxing
    }

    static int stockFor(Map<String, Integer> stock, String sku) {
        return stock.getOrDefault(sku, 0);     // never unbox a possible null
    }

    boolean needsReorder(int onHand) {
        return reorderLevel != null && onHand < reorderLevel;   // null check before unboxing
    }
}
```

## Coming from Rails

- In Ruby every number is an object (`5.class # => Integer`), and small integers are tagged pointers, so there's no boxing cost to think about. In Java you choose, and the choice changes speed and memory.
- Ruby's `Integer` grows into a bignum on overflow. Java's `int` and `long` are fixed-size and wrap (see the Casting level); `BigInteger` is the explicit opt-in.
- A nullable column in ActiveRecord is `nil` or a number. In a JPA entity, use the wrapper (`Integer`) for nullable columns and a primitive for `NOT NULL` ones.
- `nil.to_i` is 0 in Ruby. Unboxing `null` in Java is a `NullPointerException`, not 0.

## Gotchas

- **Unboxing null from a map.** `int qty = map.get(k)` throws when the key is missing. Use `getOrDefault`, or keep the result as `Integer` and check it.
- **The ternary trap.** `flag ? boxedOrNull : 0` has type `int`, so the boxed side gets unboxed and can throw. Make both sides `Integer`.
- **`remove(int)` vs `remove(Object)`.** On a `List<Integer>`, `list.remove(1)` removes index 1. Call `list.remove(Integer.valueOf(1))` to remove the value.
- **Mixed wrapper types.** `Long.valueOf(5).equals(5)` is false because 5 boxes to `Integer`. `Set<Short>.remove(i - 1)` silently removes nothing for the same reason.
- **Boxed accumulators.** `Long total = 0L; total += x;` allocates in the loop. Use `long`, and use `mapToInt`/`mapToLong` in streams.
- **Uninitialised wrapper fields** are `null`, not 0, so `count++` throws.

## Interview questions

- **What is autoboxing and what does it compile to?** The compiler inserts `Integer.valueOf(x)` to box and `x.intValue()` to unbox. It's syntax sugar; the method calls and allocations are real.
- **Why does `Integer` cache -128 to 127?** The JLS requires it for small values, which are very common, so boxing them needs no allocation. Values outside the range usually create new objects, which is why `==` on wrappers is a bug.
- **When would you choose `Integer` over `int` for a field?** When `null` is a meaningful state, such as a nullable DB column or an optional request parameter. Otherwise use the primitive.
- **Why is `List<Integer>` slower than `int[]`?** Each element is a separate heap object reached through a pointer: more memory, poor cache locality, and more GC work.

## Try it

In `jshell`:

```java
Integer a = 1000, b = 1000;
a == b                          // false: two objects
Integer c = null;
int d = true ? c : 0            // NullPointerException
var ids = new ArrayList<>(List.of(10, 20, 30));
ids.remove(1); ids              // [10, 30]
ids.remove(Integer.valueOf(10)); ids   // [30]
```

Then restart with `jshell -R-XX:AutoBoxCacheMax=2000` and run the first two lines again. `a == b` is now `true`: the same code gives a different answer under a different flag, which is why identity on wrappers can never be trusted.
