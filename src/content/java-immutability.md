## The idea

An immutable object never changes after its constructor finishes. Every "change" returns a new object. `String`, `Integer`, `BigDecimal`, `LocalDate` and `List.of(...)` all work this way.

Immutable objects are easy to reason about: you can share them, cache them, use them as map keys and pass them between threads without copying or locking. The cost is that you allocate a new object for every change.

The key word is **all the way down**. `final` only stops a variable from being reassigned. It says nothing about the object the variable points to.

```java
final List<String> tags = new ArrayList<>();
tags.add("vip");             // fine: the list is mutable, only the reference is final
```

## How it works inside

A class is immutable when:

1. All fields are `private final`.
2. The class can't be subclassed (`final`, or a record), so no subclass can add mutable state or override accessors.
3. No setters, and no method changes a field.
4. **Every mutable component is copied on the way in and never handed out on the way out.** These are defensive copies.

Rule 4 is where real bugs live. If the constructor stores the caller's `ArrayList`, the caller can still change it. If a getter returns the internal `ArrayList`, anyone can change it.

**Three kinds of "unmodifiable" list:**

| Expression | Can you `add`? | Sees later changes to the source? | Nulls? |
|---|---|---|---|
| `Collections.unmodifiableList(src)` | no | **yes**, it is a live view | allowed |
| `List.copyOf(src)` | no | no, it is a snapshot | throws NPE |
| `List.of(a, b)` | no | not applicable | throws NPE |

`List.of` and `List.copyOf` return classes from `java.util.ImmutableCollections`. `List.copyOf` of a list that is already one of those returns the same instance; no copy is made. Given an `unmodifiableList` view it does copy, because the view's source might still change.

**Records are shallowly immutable.** `record Team(List<String> members)` has a final field, but the list inside can still change. Copy it in a compact constructor: `Team { members = List.copyOf(members); }`.

**Why immutability helps concurrency.** The Java Memory Model gives `final` fields a special guarantee: once a constructor finishes, any thread that sees the reference to the object sees the final fields fully initialised, without `volatile` or locks. That holds only if `this` doesn't escape the constructor (for example by registering a listener). With no writes after construction there are no data races to protect against.

**Cost.** Each change allocates. Young-generation GC makes short-lived objects cheap, and escape analysis in the JIT can remove some allocations. For heavy building, use a mutable builder (`StringBuilder`, a list you fill) and freeze the result at the end.

## Code you will write

```java
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;

record Money(BigDecimal amount, String currency) {
    Money {
        Objects.requireNonNull(amount);
        Objects.requireNonNull(currency);
    }
    Money plus(Money other) {                     // "change" returns a new object
        if (!currency.equals(other.currency)) throw new IllegalArgumentException("currency");
        return new Money(amount.add(other.amount), currency);
    }
}

record Order(String id, List<String> items, Instant createdAt) {
    Order {
        items = List.copyOf(items);               // copy first, then validate the copy
        if (items.isEmpty()) throw new IllegalArgumentException("empty order");
        // Instant is already immutable, no copy needed.
    }
}

final class Cart {
    private final List<String> items = new ArrayList<>();   // mutable inside, never leaked

    void add(String sku) { items.add(sku); }
    List<String> items() { return List.copyOf(items); }      // snapshot for callers
    Order checkout(String id) { return new Order(id, items, Instant.now()); }
}

public class Main {
    public static void main(String[] args) {
        var cart = new Cart();
        cart.add("book");
        Order order = cart.checkout("o-1");
        cart.add("pen");                                     // doesn't touch the order
        System.out.println(order.items());                   // [book]
        System.out.println(cart.items());                    // [book, pen]

        var total = new Money(new BigDecimal("10.00"), "EUR").plus(new Money(new BigDecimal("2.50"), "EUR"));
        System.out.println(total);                           // Money[amount=12.50, currency=EUR]

        try { order.items().add("hack"); }
        catch (UnsupportedOperationException e) { System.out.println("read-only"); }
    }
}
```

## Coming from Rails

- Ruby's `freeze` is shallow like Java's `final` on a field: `CONFIG = {a: []}.freeze` still lets you push into the inner array. Java has no deep freeze either; immutability comes from design.
- Ruby string literals become frozen with `# frozen_string_literal: true`. Java strings are always immutable, and you use `StringBuilder` where Ruby would use `<<`.
- Ruby's `Data.define` (3.2) is close to a record, and is equally shallow for array members.
- Rails models are mutable by design (`user.name = "x"; user.save`). In Java, keep entities mutable but make value objects, DTOs, events and config records immutable.
- `dup` in Ruby is the defensive copy. Java's `List.copyOf` is a dup that is also frozen.

## Gotchas

- **`final` on a mutable field.** `private final List<String> items` stops reassignment, not `items.add`. Copy in and copy out.
- **Storing the caller's collection.** `this.items = items` lets the caller mutate your object later. Use `List.copyOf(items)`.
- **`unmodifiableList` is a view.** Changes to the source show through. Use `List.copyOf` when callers need a stable snapshot.
- **`public static final String[] ROLES`.** Anyone can write `ROLES[0] = "root"`. Expose a `List.of(...)` instead.
- **Validating before copying.** Another thread can change the argument between your check and your copy. Copy first, then validate the copy.
- **Nulls in `List.of`/`List.copyOf`.** Both throw `NullPointerException` on a null element. Filter nulls first, or use `Collections.unmodifiableList(new ArrayList<>(src))` if nulls are legitimate.

## Interview questions

- **Is a class with only `final` fields immutable?** Not necessarily. If a final field points to a mutable object that is shared or exposed, the state can still change. You also need defensive copies and a non-extendable class.
- **`Collections.unmodifiableList` vs `List.copyOf`?** The first wraps the original and reflects its changes; the second makes an independent snapshot (or returns the same instance if it is already immutable) and rejects nulls.
- **Why are immutable objects thread-safe?** No writes happen after construction, so there is nothing to race on, and the JMM guarantees final fields are visible to every thread once the constructor completes, provided `this` didn't escape.
- **How do you make a record with a list component truly immutable?** Reassign the parameter in the compact constructor with `List.copyOf`, which also makes the accessor return an unmodifiable list.
- **What does immutability cost?** An allocation per change and sometimes copying. Generational GC and escape analysis keep that cheap; use a mutable builder for bulk construction.

## Try it

In `jshell`:

```java
var src = new ArrayList<>(List.of("a"));
var view = Collections.unmodifiableList(src);
var snap = List.copyOf(src);
src.add("b");
view
snap
List.copyOf(snap) == snap
```

Observe `[a, b]`, `[a]` and `true`. Then `record Team(List<String> m) {}`, create one from an `ArrayList`, add to the original list, and print `team.m()`: the record changed. Add a compact constructor with `List.copyOf` and try again.
