## The idea

A lambda is a block of behaviour you can pass around like a value: `order -> order.total() > 100`. Java has no free-standing function type, so every lambda has to fit an interface. A **functional interface** is any interface with exactly one abstract method. The lambda becomes the body of that one method.

The JDK ships the common shapes in `java.util.function`:

| Interface | Method | Shape | Typical use |
|---|---|---|---|
| `Function<T, R>` | `apply` | T → R | `map` |
| `BiFunction<T, U, R>` | `apply` | (T, U) → R | `merge`, `compute` |
| `Supplier<T>` | `get` | () → T | lazy defaults, factories |
| `Consumer<T>` | `accept` | T → void | `forEach` |
| `Predicate<T>` | `test` | T → boolean | `filter` |
| `UnaryOperator<T>` | `apply` | T → T | `replaceAll` |

There are also primitive versions (`IntPredicate`, `ToIntFunction<T>`, `IntSupplier`) that avoid boxing.

A **method reference** is shorthand for a lambda that only calls one method. There are four kinds:

| Kind | Example | Same as |
|---|---|---|
| Static | `Integer::parseInt` | `s -> Integer.parseInt(s)` |
| Bound instance | `cache::get` | `k -> cache.get(k)` |
| Unbound instance | `String::length` | `s -> s.length()` |
| Constructor | `ArrayList::new` | `() -> new ArrayList<>()` |

In the unbound kind the **first parameter becomes the receiver**. `BiFunction<String, String, Boolean> f = String::startsWith` means `(a, b) -> a.startsWith(b)`.

## How it works inside

An anonymous class compiles to its own file, `Outer$1.class`, and every evaluation runs `new`. A lambda does not. `javac` moves the lambda body into a private synthetic method on the enclosing class (`lambda$main$0`) and leaves an **`invokedynamic`** instruction where the lambda was written.

```text
first time the line runs
  invokedynamic  ──► bootstrap: LambdaMetafactory.metafactory
                       └─ spins a hidden class implementing Predicate
                          whose test() calls lambda$main$0
                     call site is linked to a factory for that class
every later run
  invokedynamic  ──► linked factory ──► Predicate instance
```

Consequences worth saying in an interview:

- **No class file per lambda.** The implementation class is generated at runtime, so the JDK can change the strategy without recompiling your code.
- **Captured values become constructor arguments** of the hidden class and are stored in final fields. That is why captured locals must be **effectively final**: the lambda holds a copy, and Java refuses to let the copy and the original drift apart.
- **Non-capturing lambdas are reused.** On JDK 21 with default settings, a lambda that captures nothing yields the same instance every time. A capturing lambda allocates a new object per evaluation.
- **`this` is the enclosing instance.** A lambda is not a new scope for `this`. Inside an anonymous class, `this` is the anonymous object itself.

## Code you will write

```java
import java.math.BigDecimal;
import java.util.*;
import java.util.function.*;

record Order(String id, String customer, BigDecimal total, boolean paid) {}

// Your own functional interface, for when a lambda must throw a checked exception.
@FunctionalInterface
interface Loader<T> {
    T load(String key) throws java.io.IOException;
}

class OrderRules {
    static final BigDecimal LIMIT = new BigDecimal("1000");

    public static void main(String[] args) {
        List<Order> orders = List.of(
            new Order("o1", "ann", new BigDecimal("250"), true),
            new Order("o2", "bob", new BigDecimal("1500"), false));

        Predicate<Order> unpaid = o -> !o.paid();
        Predicate<Order> large = o -> o.total().compareTo(LIMIT) > 0;
        Predicate<Order> needsReview = unpaid.and(large);      // compose, don't nest ifs

        Function<Order, String> label = Order::id;             // unbound method reference
        Consumer<String> audit = System.out::println;          // bound method reference

        orders.stream().filter(needsReview).map(label).forEach(audit);   // o2

        Supplier<Map<String, Order>> fresh = HashMap::new;     // constructor reference
        Map<String, Order> byId = fresh.get();
        orders.forEach(o -> byId.put(o.id(), o));

        String region = "eu";                                  // effectively final: never reassigned
        Function<Order, String> key = o -> region + ":" + o.customer();
        System.out.println(key.apply(orders.get(0)));          // eu:ann
    }
}
```

## Coming from Rails

- A Ruby block (`orders.select { |o| o.total > 100 }`) is the closest match. Java has no anonymous `yield`; the method must declare a parameter of a functional-interface type.
- `method(:parse)` or `&:upcase` maps to method references: `Parser::parse`, `String::toUpperCase`. `&:upcase` is exactly the unbound kind.
- Ruby blocks close over variables and can reassign them (`count += 1` inside `each`). Java lambdas cannot; use a stream reduction or an `AtomicInteger` instead.
- Ruby has one `Proc` class. In Java the **target type** decides: the same lambda text can be a `Function` in one place and a `Comparator` in another.
- `return` inside a Ruby proc returns from the enclosing method. In Java, `return` inside a lambda returns from the lambda only.

## Gotchas

- **Checked exceptions.** `map(p -> Files.readString(p))` does not compile because `Function.apply` declares no exceptions. Catch inside the lambda, or define your own interface with `throws`.
- **Mutating a captured local.** `count++` in a lambda fails with "must be final or effectively final". Use `stream().count()`, `reduce`, or an `AtomicInteger` if you truly need a shared counter.
- **Null receivers in bound method references.** `name::length` evaluates `name` at creation time and throws `NullPointerException` immediately; `() -> name.length()` throws only when called.
- **Recursive local lambdas.** `Function<Integer, Integer> fact = n -> ... fact.apply(n - 1)` fails with "might not have been initialized". Use a regular method, or a field.
- **Boxing in hot paths.** `Function<Order, Integer>` boxes every result. `ToIntFunction<Order>` returns a primitive `int`.

## Interview questions

- **What makes an interface functional?** Exactly one abstract method. Default methods, static methods and abstract methods matching public `Object` methods (like `Comparator.equals`) do not count. `@FunctionalInterface` only asks the compiler to check this.
- **How is a lambda different from an anonymous inner class at runtime?** No class file is written. `invokedynamic` bootstraps through `LambdaMetafactory` the first time, which generates a hidden class; non-capturing lambdas are then reused. `this` refers to the enclosing instance, not to the lambda.
- **Why must captured variables be effectively final?** The lambda stores a copy of the value, possibly running later on another thread after the stack frame is gone. Allowing writes would make the copy and the variable disagree silently.
- **Name the four kinds of method reference.** Static (`Integer::parseInt`), bound instance (`list::add`), unbound instance (`String::length`, receiver is the first argument), and constructor (`User::new`).

## Try it

Save this as `Lam.java` and run `javac Lam.java && javap -c -p Lam`:

```java
public class Lam {
    static Runnable make() { return () -> {}; }
    static Runnable make(int n) { return () -> System.out.println(n); }

    public static void main(String[] args) {
        System.out.println(make() == make());     // true on JDK 21: reused
        System.out.println(make(1) == make(1));   // false: captures n
    }
}
```

Observe that `ls` shows no `Lam$1.class`, and `javap` shows `invokedynamic` plus methods named `lambda$make$0` and `lambda$make$1`. The `lambda$make$1` method takes an `int`: that is the captured value.
