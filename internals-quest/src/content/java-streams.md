## The idea

A stream is a description of a computation over a sequence of values: "take these orders, keep the unpaid ones, get their totals, add them up". You build it from a source (`list.stream()`, `Stream.of`, `Files.lines`), chain **intermediate** operations (`filter`, `map`, `sorted`), and finish with one **terminal** operation (`sum`, `toList`, `findFirst`, `forEach`).

Nothing runs until the terminal operation. Intermediate operations only record what to do. That makes streams **lazy**, which in turn lets them **short-circuit**: `findFirst`, `anyMatch` and `limit` stop pulling elements as soon as they have an answer, so `Stream.iterate(1, n -> n * 2).filter(n -> n > 100).findFirst()` finishes on an infinite source.

A stream is **single use**. After the terminal operation it is closed, and touching it again throws `IllegalStateException: stream has already been operated upon or closed`. It holds no data of its own; it is a pipeline over a source.

## How it works inside

Each intermediate call wraps the previous stage in a new pipeline object. When the terminal operation runs, the library links the stages into a chain of **sinks** and pushes each element through the whole chain before taking the next one. Processing is **vertical** (element by element), not horizontal (stage by stage).

```text
source ──► filter sink ──► map sink ──► findFirst sink
  "a" ───────► pass ─────────► "A" ─────────► done, cancel
  "b"   never pulled
```

You can see it with `peek`:

```java
Stream.of("a", "b", "c")
    .peek(s -> System.out.print("P" + s + " "))
    .map(String::toUpperCase)
    .peek(s -> System.out.print("M" + s + " "))
    .findFirst();                 // prints: Pa MA
```

**Stateful** operations break the vertical flow. `sorted()` must see every element before it can emit the smallest, so it buffers the whole input. `distinct()` keeps a `HashSet` of everything seen. On an infinite stream, `sorted()` never finishes, and `distinct().limit(5)` hangs if there are fewer than five distinct values.

The source is read through a **`Spliterator`**, which reports characteristics such as `SIZED`, `ORDERED` and `DISTINCT`. The library uses them to skip work. Since JDK 9, `list.stream().peek(...).count()` does not run the `peek` at all: the size is already known. Never put logic you need inside `peek`.

**Parallel streams** call `trySplit()` on the spliterator to cut the source into chunks and run them as fork/join tasks on `ForkJoinPool.commonPool()`, which has `availableProcessors() - 1` threads plus the calling thread. Arrays and `ArrayList` split evenly in O(1). `LinkedList` and `Stream.iterate` split badly.

## Code you will write

```java
import java.util.*;
import java.util.stream.*;

record LineItem(String sku, int qty, long priceCents) {}
record Order(String id, String customer, List<LineItem> items, boolean paid) {}

class Reports {
    public static void main(String[] args) {
        List<Order> orders = List.of(
            new Order("o1", "ann", List.of(new LineItem("pen", 3, 150)), true),
            new Order("o2", "bob", List.of(new LineItem("ink", 1, 900), new LineItem("pen", 2, 150)), false));

        // Primitive stream: mapToLong avoids boxing every number into a Long.
        long unpaidCents = orders.stream()
            .filter(o -> !o.paid())
            .flatMap(o -> o.items().stream())          // one order -> many items
            .mapToLong(i -> i.qty() * i.priceCents())
            .sum();
        System.out.println(unpaidCents);                // 1200

        // Short-circuits: stops at the first match.
        boolean anyBig = orders.stream().anyMatch(o -> o.items().size() > 1);
        System.out.println(anyBig);                     // true

        // Distinct SKUs, sorted. Both ops are stateful and buffer the input.
        List<String> skus = orders.stream()
            .flatMap(o -> o.items().stream())
            .map(LineItem::sku)
            .distinct()
            .sorted()
            .toList();
        System.out.println(skus);                       // [ink, pen]
    }
}
```

## Coming from Rails

- Ruby's `Enumerable` (`select`, `map`, `sum`) is **eager**: each step builds a whole new array. Java streams behave like Ruby's `lazy` enumerator (`(1..).lazy.select(&:even?).first(3)`), all the time.
- An ActiveRecord relation is also lazy until you load it, but it compiles to SQL. A stream runs in memory. Filter in the database first; don't stream a million rows to call `filter`.
- A Ruby array can be iterated many times. A stream cannot. Keep the `List`, or pass a `Supplier<Stream<T>>`.
- Ruby has no parallel `map` in core. Java's `.parallel()` is one call, which makes it easy to misuse.

## Gotchas

- **No terminal operation.** `orders.stream().map(this::send);` does nothing. Add a terminal operation, or use a plain loop for side effects.
- **Shared mutable state.** `parallel().forEach(list::add)` on an `ArrayList` loses elements or throws. Collect instead: `.toList()` or `.collect(...)`.
- **Blocking I/O in a parallel stream.** HTTP calls inside `parallel()` block the shared common pool, starving every other parallel stream in the JVM. Use an executor, ideally virtual threads.
- **Boxing.** `map(o -> o.qty()).reduce(0, Integer::sum)` boxes every value. `mapToInt(Order::qty).sum()` does not.
- **Order of `limit` and `sorted`.** `sorted().limit(10)` sorts everything first. If you only need the top 10 of a huge input, a bounded `PriorityQueue` uses less memory.

## Interview questions

- **What is the difference between intermediate and terminal operations?** Intermediate operations return a new stream and do no work. A terminal operation returns a result or side effect, triggers the whole pipeline, and closes the stream.
- **Why does `findFirst` on a stream of a million elements only look at a few?** Elements flow one at a time through all stages, and short-circuiting terminal operations cancel the source once they have an answer.
- **When does a parallel stream make things slower?** Small inputs, sources that split badly (`LinkedList`, `iterate`), ordered operations like `findFirst` or `sorted`, shared state, and blocking work in the common pool. Measure before reaching for it.
- **Why can't you reuse a stream?** It is a one-shot pipeline over a source that may itself be one-shot (an iterator, a file). Re-create it from the source.

## Try it

Run the `sorted` version of the `peek` demo in a scratch `main` (`java Peek.java`). Avoid `jshell` here: it runs `Stream.of(3, 1, 2)` as a complete statement and rejects the next line starting with `.`.

```java
import java.util.stream.Stream;

public class Peek {
    public static void main(String[] args) {
        Stream.of(3, 1, 2)
            .peek(n -> System.out.print("a" + n + " "))
            .sorted()
            .peek(n -> System.out.print("b" + n + " "))
            .findFirst();
    }
}
```

You should see `a3 a1 a2 b1`. Every element passes the first `peek` before `sorted` releases anything, and then `findFirst` stops after one. Remove `.sorted()` and you get `a3 b3`.
