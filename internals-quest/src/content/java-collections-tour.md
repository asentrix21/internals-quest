## The idea

Java splits "a bunch of things" into a few **interfaces** that describe behaviour, and many **implementations** that trade speed, ordering and memory differently. You program against the interface (`List`, `Set`, `Map`, `Deque`) and pick the implementation once, at the `new`.

That is the opposite of Ruby, where `Array` and `Hash` do almost everything. In Java the choice is explicit, and interviewers check that you can justify it: "why a `TreeMap` here and not a `HashMap`?"

## How it works inside

The hierarchy has two roots. `Map` is **not** a `Collection`: it stores pairs, so it has `put`/`get` instead of `add`, and you reach its contents through the views `keySet()`, `values()` and `entrySet()`.

```text
Iterable
 └─ Collection
     ├─ List       ordered, indexed, duplicates     ArrayList, LinkedList
     ├─ Set        no duplicates                    HashSet, LinkedHashSet, TreeSet
     └─ Queue      head/tail access                 PriorityQueue
         └─ Deque  both ends                        ArrayDeque, LinkedList

Map (separate root)                                 HashMap, LinkedHashMap, TreeMap
```

The decision table you should be able to reproduce from memory:

| Need | Pick | get / contains | add / put | Order |
|---|---|---|---|---|
| Indexed list, append at end | `ArrayList` | O(1) by index, O(n) contains | amortised O(1) | insertion |
| Stack or FIFO queue | `ArrayDeque` | O(1) at either end | O(1) | insertion |
| Unique items, fast lookup | `HashSet` | O(1) | O(1) | none |
| Unique, keep first-seen order | `LinkedHashSet` | O(1) | O(1) | insertion |
| Sorted, ranges, floor/ceiling | `TreeSet` / `TreeMap` | O(log n) | O(log n) | sorted |
| Key to value | `HashMap` | O(1) | O(1) | none |
| Always take the smallest next | `PriorityQueue` | O(1) peek | O(log n) | heap, not sorted |

`HashSet` is a `HashMap` underneath with a dummy value, and `TreeSet` is a `TreeMap`. Learn the maps and you know the sets.

**Immutable factories.** `List.of`, `Set.of` and `Map.of` (Java 9+) return compact classes from `java.util.ImmutableCollections`. They hold their elements in a plain array, or in fields for one or two elements. Every mutator throws `UnsupportedOperationException`. They reject `null` elements, keys and values at creation, and even `contains(null)` throws `NullPointerException`. `Set.of` and `Map.of` throw `IllegalArgumentException` on duplicates. Their iteration order is **deliberately randomised** by a salt chosen at JVM startup, so code that silently depends on order breaks in tests instead of in production.

**`Arrays.asList` is different.** It returns a fixed-size `List` *view* over the array you passed. `set` works and writes through to the array; `add` and `remove` throw. And because generics do not work with primitives, `Arrays.asList(new int[]{1, 2, 3})` is a `List<int[]>` of size 1.

## Code you will write

```java
import java.util.*;
import java.util.stream.*;

record Order(String id, String customerEmail, int amountCents) {}

class OrderReport {
    // Constants: immutable, null-free, safe to share between threads.
    static final Set<String> BLOCKED_DOMAINS = Set.of("spam.test", "fake.test");
    static final Map<String, Integer> FEE_BPS = Map.of("card", 290, "bank", 80);

    static List<String> uniqueCustomers(List<Order> orders) {
        // Keep the first-seen order, drop duplicates.
        Set<String> seen = new LinkedHashSet<>();
        for (Order o : orders) seen.add(o.customerEmail());
        return List.copyOf(seen);             // hand out an immutable snapshot
    }

    static Map<String, List<Order>> byCustomer(List<Order> orders) {
        return orders.stream()
                .collect(Collectors.groupingBy(Order::customerEmail, TreeMap::new, Collectors.toList()));
    }

    public static void main(String[] args) {
        var orders = List.of(
                new Order("o1", "b@shop.test", 500),
                new Order("o2", "a@shop.test", 900),
                new Order("o3", "b@shop.test", 100));
        System.out.println(uniqueCustomers(orders));        // [b@shop.test, a@shop.test]
        System.out.println(byCustomer(orders).keySet());    // [a@shop.test, b@shop.test]
        System.out.println(FEE_BPS.getOrDefault("crypto", 0)); // 0
    }
}
```

## Coming from Rails

- Ruby's `Array` covers Java's `ArrayList`, `ArrayDeque` (with `push`/`shift`) and even a stack. Java makes you pick one, and each has different costs.
- Ruby's `Hash` keeps insertion order. `HashMap` does not; reach for `LinkedHashMap` when order matters, and never rely on `HashMap` or `Map.of` order.
- `array.uniq` maps to a `LinkedHashSet`; Ruby's `Set` is close to `HashSet`.
- `freeze` on a Ruby array is shallow, and so is `List.of`: the list cannot change, but the objects inside it can. Use records or other immutable elements for real immutability.
- ActiveRecord relations are lazy query builders. A Java `List` returned from a repository is already loaded data.

## Gotchas

- **`List.of(...).contains(null)` throws.** Code that probes for `null` breaks when someone swaps an `ArrayList` for `List.of`. Don't put or look for nulls in immutable collections.
- **`Collections.unmodifiableList(list)` is a read-only view, not a copy.** Changes to the backing list show through. Use `List.copyOf` for a snapshot.
- **`Arrays.asList(...).add(x)` throws `UnsupportedOperationException`.** Wrap it: `new ArrayList<>(Arrays.asList(...))`.
- **`Map.of` stops at 10 pairs.** Use `Map.ofEntries(Map.entry(k, v), ...)` for more.
- **`stream.toList()` is unmodifiable** (and allows nulls), while `Collectors.toList()` happens to return an `ArrayList` today. Don't call `add` on either without copying first.
- **Declaring `ArrayList<String> names`** instead of `List<String> names` ties every caller to one implementation. Declare the interface.

## Interview questions

**Is `Map` a `Collection`?** No. It is a separate root interface because it stores key-value pairs. You get collections out of it through the `keySet`, `values` and `entrySet` views.

**What is the difference between `List.of`, `Collections.unmodifiableList` and `Arrays.asList`?** `List.of` is a truly immutable, null-free list. `unmodifiableList` is a read-only view whose contents change if the backing list changes. `Arrays.asList` is a fixed-size, writable view over an array.

**Why do the immutable factories reject null?** `null` is ambiguous: `map.get(k) == null` cannot tell "absent" from "present with null". Rejecting it at creation fails fast and lets the classes skip null checks internally.

**Why does `Map.of` iterate in a different order each run?** The JDK salts the layout on purpose so nobody depends on an unspecified order. Use `LinkedHashMap` or `TreeMap` if order is part of the contract.

## Try it

In `jshell`:

```java
var m = Map.of("a", 1, "b", 2, "c", 3, "d", 4);
m                                      // note the order
int[] nums = {1, 2, 3};
Arrays.asList(nums).size()             // 1, not 3
var fixed = Arrays.asList("x", "y");
fixed.set(0, "z"); fixed               // [z, y]
fixed.add("w")                         // UnsupportedOperationException
List.of("a").contains(null)            // NullPointerException
```

Exit and start `jshell` again, then print `m` once more. The order of the keys may change between runs; that is the salt at work.
