## The idea

`collect` is the terminal operation that turns a stream into a container or a summary: a list, a map, a count, a string. You describe *how* with a **`Collector`**, and the `Collectors` class has ready-made ones for nearly every report you write in a backend: index orders by ID, group them by customer, count them by status, split them into paid and unpaid.

The interesting ones compose. `groupingBy(Order::status, counting())` reads as "group by status, then count each group". The second argument is a **downstream collector** that runs on each group instead of building a `List`.

## How it works inside

A `Collector<T, A, R>` is four functions plus some flags:

```text
supplier     () -> A          make an empty container   (new HashMap)
accumulator  (A, T) -> void   fold one element in        (map.merge(...))
combiner     (A, A) -> A      merge two partial results  (parallel only)
finisher     A -> R           final conversion           (unmodifiable copy, or identity)
```

A sequential stream calls the supplier once, the accumulator per element, then the finisher. A parallel stream gives each chunk its own container and uses the combiner to merge them. That merge is why `groupingBy` on a parallel stream can be slow: maps get merged key by key. `groupingByConcurrent` uses one shared `ConcurrentMap` instead, at the cost of encounter order.

A few internals that explain real bugs:

- **`toMap` uses `HashMap.merge`** for each element. With no merge function supplied, it throws `IllegalStateException: Duplicate key ...` on the second value for a key. `merge` also rejects `null` values, so a `null` value throws `NullPointerException`.
- **`groupingBy(f)`** defaults to a `HashMap` of `ArrayList`s. Neither the order of keys nor the concrete types are promised. Pass a map factory (`TreeMap::new`) when order matters.
- **`partitioningBy`** always returns both keys, `true` and `false`, even when one side is empty. `groupingBy` on a boolean only has the keys it saw.
- **`counting()`** produces a `Long`, not an `Integer`, so `Map<String, Integer>` does not compile.

### `toList()` vs `Collectors.toList()`

| | `stream.toList()` (Java 16+) | `collect(Collectors.toList())` |
|---|---|---|
| Mutable? | No: `add` throws `UnsupportedOperationException` | Not promised, but an `ArrayList` today |
| Nulls | Allowed | Allowed |
| Use when | Default for new code | You need to add to the result afterwards (use `toCollection(ArrayList::new)` to make it explicit) |

Note the nulls row: `Stream.toList()` allows nulls, unlike `List.of`.

## Code you will write

```java
import java.util.*;
import java.util.stream.*;
import static java.util.stream.Collectors.*;

enum Status { NEW, PAID, REFUNDED }
record Order(String id, String customer, Status status, long cents) {}

class OrderStats {
    public static void main(String[] args) {
        List<Order> orders = List.of(
            new Order("o1", "ann", Status.PAID, 2_500),
            new Order("o2", "bob", Status.NEW, 900),
            new Order("o3", "ann", Status.PAID, 4_000),
            new Order("o4", "cid", Status.REFUNDED, 1_200));

        // Index by id. Duplicate ids would throw, which is what you want here.
        Map<String, Order> byId = orders.stream().collect(toMap(Order::id, o -> o));

        // Latest order per customer: the merge function picks the winner.
        Map<String, Order> latest = orders.stream()
            .collect(toMap(Order::customer, o -> o, (a, b) -> b, LinkedHashMap::new));

        // Count by status, keys in enum order.
        Map<Status, Long> countByStatus = orders.stream()
            .collect(groupingBy(Order::status, () -> new EnumMap<>(Status.class), counting()));

        // Revenue per customer, and the set of order ids per customer.
        Map<String, Long> revenue = orders.stream()
            .collect(groupingBy(Order::customer, TreeMap::new, summingLong(Order::cents)));
        Map<String, Set<String>> idsByCustomer = orders.stream()
            .collect(groupingBy(Order::customer, mapping(Order::id, toSet())));

        // Two buckets, always both present.
        Map<Boolean, List<Order>> paidSplit = orders.stream()
            .collect(partitioningBy(o -> o.status() == Status.PAID));

        // One pass, two results combined (Java 12+).
        double avgCents = orders.stream()
            .collect(teeing(summingLong(Order::cents), counting(), (sum, n) -> (double) sum / n));

        String csv = orders.stream().map(Order::id).collect(joining(",", "[", "]"));

        System.out.println(byId.keySet().size() + " " + latest.get("ann").id());  // 4 o3
        System.out.println(countByStatus);     // {NEW=1, PAID=2, REFUNDED=1}
        System.out.println(revenue);           // {ann=6500, bob=900, cid=1200}
        System.out.println(idsByCustomer.get("ann").size() + " " + paidSplit.get(true).size());  // 2 2
        System.out.println(avgCents + " " + csv);   // 2150.0 [o1,o2,o3,o4]
    }
}
```

## Coming from Rails

- `index_by(&:id)` is `toMap(Order::id, o -> o)`, except Ruby silently keeps the last duplicate and Java throws.
- `group_by(&:customer)` is `groupingBy(Order::customer)`. ActiveRecord's `group(:status).count` runs in SQL; `groupingBy(..., counting())` runs in memory, so prefer the query when the data lives in the database.
- `partition(&:paid?)` returns two arrays; `partitioningBy` returns a `Map<Boolean, List<T>>`.
- `tally` is `groupingBy(x -> x, counting())`, and `sum(&:cents)` inside groups is `summingLong`.
- `join(", ")` is `joining(", ")`, which also takes a prefix and suffix.

## Gotchas

- **Duplicate keys in `toMap`.** Two users with the same email throw `IllegalStateException`. Decide the policy: pass a merge function, or use `groupingBy` if duplicates are legitimate.
- **Null values in `toMap`.** A `null` nickname throws `NullPointerException` from `HashMap.merge`. Filter nulls, map them to a default, or use `Optional` values.
- **Mutating a `Stream.toList()` result.** `add` throws `UnsupportedOperationException`. Use `toCollection(ArrayList::new)`.
- **Assuming key order.** `groupingBy` returns a `HashMap`. If a test passes because three keys happened to print in order, it will break later. Pass `TreeMap::new` or `LinkedHashMap::new`.
- **`counting()` is `Long`.** Declare `Map<K, Long>`, or wrap it: `collectingAndThen(counting(), Long::intValue)`.

## Interview questions

- **What are the parts of a `Collector`?** Supplier, accumulator, combiner and finisher, plus characteristics like `UNORDERED` and `IDENTITY_FINISH`. The combiner only runs for parallel streams.
- **Why does `toMap` throw on duplicate keys instead of overwriting?** Silent overwrite loses data, and which value survives would depend on encounter order. The API forces you to state the merge policy.
- **`groupingBy` vs `partitioningBy`?** `partitioningBy` takes a predicate, always has both `true` and `false` keys, and uses a specialised two-slot map. `groupingBy` has only the keys it saw.
- **When would you use `teeing`?** When you need two aggregates from one pass, such as min and max, or sum and count for an average, without traversing the source twice.

## Try it

In `jshell`:

```java
import static java.util.stream.Collectors.*;
record User(String email, String name) {}
var users = List.of(new User("a@x.io", "Ann"), new User("a@x.io", "Anna"));
users.stream().collect(toMap(User::email, User::name));
users.stream().collect(toMap(User::email, User::name, (a, b) -> a + "|" + b));
Stream.of(1, 3, 5).collect(partitioningBy(n -> n % 2 == 0));
Stream.of(1, 3, 5).collect(groupingBy(n -> n % 2 == 0));
```

Observe the `Duplicate key a@x.io (attempted merging values Ann and Anna)` message, then `{a@x.io=Ann|Anna}` with a merge function. The last two lines print `{false=[1, 3, 5], true=[]}` and `{false=[1, 3, 5]}`: only `partitioningBy` keeps the empty side.
