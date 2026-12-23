## The idea

Because a `String` can't change, every concatenation produces a new one. For a single expression like `"Order " + id + " failed"` that's fine, and the JDK makes it fast. In a loop it's a trap: each `+=` copies everything built so far, so building a string from n pieces costs O(n²). `StringBuilder` is the mutable alternative: a growable character buffer you append to in place, then turn into a String once at the end.

## How it works inside

**What `+` compiles to.** Before JDK 9, `javac` turned `a + "-" + b` into a `StringBuilder` chain. Since JDK 9 (JEP 280) it emits a single `invokedynamic` instruction:

```text
JDK 8:   new StringBuilder().append(a).append("-").append(b).toString()
JDK 9+:  invokedynamic makeConcatWithConstants(String, int)   recipe: "\u0001-\u0001"
         bootstrapped once by StringConcatFactory, then linked to a fast strategy
```

The first time that call site runs, `StringConcatFactory` builds a method handle that measures every argument, allocates a byte array of exactly the right size, and writes into it. The strategy lives in the JDK, not in your class file, so upgrading the JDK speeds up old bytecode. You can see it with `javap -c`.

**Why loops are still slow.** The compiler translates each `+` expression on its own. In `for (...) s += x;` every iteration is a separate concatenation of the old `s` and `x`, which allocates a new String and copies all of `s`. With 100,000 rows of 20 characters, that's about 100 GB of copying in total instead of 2 MB.

**StringBuilder internals.** It holds a `byte[]` buffer, a coder (Latin-1 or UTF-16, like String), and a count. `append` writes into spare capacity and returns `this`, which is why calls chain. When the buffer is full it grows to `oldCapacity * 2 + 2` (or the needed size, if larger) and copies. The default capacity is 16; `new StringBuilder(n)` presizes it. `toString()` copies the used part into a new String, so the builder can keep changing without affecting it.

`StringBuffer` is the same class from Java 1.0 with every method `synchronized`. `StringBuilder` (Java 5) dropped the locks because builders are almost always local to one method.

## Code you will write

```java
import java.util.*;
import java.util.stream.*;

record Order(long id, String customer, long totalCents) {}

class OrderExport {
    static String toCsv(List<Order> orders) {
        var sb = new StringBuilder(orders.size() * 32 + 32);   // rough presize, avoids regrowth
        sb.append("id,customer,total_cents\n");
        for (Order o : orders) {
            sb.append(o.id()).append(',')
              .append(o.customer()).append(',')
              .append(o.totalCents()).append('\n');           // append(char), not "\n"
        }
        return sb.toString();
    }

    static String idList(List<Order> orders) {
        return orders.stream()
                .map(o -> String.valueOf(o.id()))
                .collect(Collectors.joining(", ", "[", "]"));
    }

    static String tags(List<String> tags) {
        return String.join("|", tags);   // fine for any Iterable<String>
    }

    static String summary(Order o) {
        // One expression: plain + is clear and fast (invokedynamic).
        return "Order " + o.id() + " for " + o.customer() + ": " + o.totalCents() + "c";
    }

    static final String REPORT_SQL = """
        SELECT customer, SUM(total_cents)
        FROM orders
        WHERE created_at >= ?
        GROUP BY customer
        """;   // text block: indentation stripped up to the closing quotes
}
```

## Coming from Rails

- Ruby strings are mutable, so `s << "x"` appends in place and is already the efficient pattern. Java's `+=` behaves like Ruby's `s += "x"`, which also allocates a new string each time.
- `array.join(", ")` maps to `String.join(", ", list)` or `Collectors.joining(", ")`.
- Ruby heredocs (`<<~SQL`) map to text blocks (`"""`). Both strip common indentation; Java uses the position of the closing `"""` and the least-indented line to decide how much.
- Rails' `"Order #{id}"` interpolation compiles to something like Java's `+`. Java 21 has no interpolation in standard strings (string templates were previewed and then withdrawn); use `+`, `formatted()` or `String.format`.

## Gotchas

- **`new StringBuilder('x')`** calls the `int capacity` constructor with 120 and starts empty. Pass a String: `new StringBuilder("x")`.
- **`StringBuilder.equals`** is identity. Compare with `a.compareTo(b) == 0` (JDK 11+), `contentEquals`, or `toString().equals`.
- **Logging with `+`** builds the message even when the level is off. Use placeholders: `log.debug("Order {} failed", id)`.
- **Text block trailing newline.** A closing `"""` on its own line adds `\n`. Put it at the end of the last line to drop it, and use `\` to join lines or `\s` to keep a trailing space.
- **Sharing a builder across threads.** It isn't thread-safe. Keep builders local; don't reach for `StringBuffer` to paper over shared state.

## Interview questions

- **Is `+` on strings slow in Java?** Not in a single expression: since JDK 9 it's an `invokedynamic` call that allocates the result once. It's slow in loops, where each iteration copies the whole accumulated string.
- **StringBuilder vs StringBuffer?** Same API; `StringBuffer` synchronizes every method. Use `StringBuilder` unless a buffer really is shared, which is rare.
- **How does StringBuilder grow?** When full, its buffer grows to twice the old capacity plus 2 and the contents are copied, so appends are amortised O(1). Presize it if you know the final length.
- **Why did JEP 280 change string concatenation?** So that the runtime chooses the strategy. The JDK can improve concatenation without recompiling, and it computes the exact size up front.

## Try it

Save this as `Concat.java` and run `java Concat.java`:

```java
public class Concat {
    public static void main(String[] args) {
        int n = 50_000;
        long t = System.nanoTime();
        String s = "";
        for (int i = 0; i < n; i++) s += i;
        System.out.println("+=            " + (System.nanoTime() - t) / 1_000_000 + " ms");

        t = System.nanoTime();
        var sb = new StringBuilder();
        for (int i = 0; i < n; i++) sb.append(i);
        System.out.println("StringBuilder " + (System.nanoTime() - t) / 1_000_000 + " ms");
        System.out.println(s.equals(sb.toString()));
    }
}
```

Double `n` and run again. The `+=` time roughly quadruples (quadratic); the builder time roughly doubles (linear). Then run `javac Concat.java && javap -c Concat` and find the `invokedynamic` inside the first loop.
