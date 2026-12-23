## The idea

A `TreeMap` keeps its keys **sorted**. You pay O(log n) per operation instead of a `HashMap`'s O(1), and in return you get questions a hash map cannot answer: "the largest key at or below 750", "every event between 09:00 and 10:00", "the first job due after now".

Sorting needs a rule for comparing two keys. The key class can supply its natural order by implementing `Comparable` (`String`, `Integer`, `LocalDate` do), or you pass a `Comparator` to the constructor. The same rules drive `TreeSet`, `Collections.sort` and `List.sort`.

## How it works inside

`TreeMap` is a **red-black tree**: a binary search tree where each node is coloured red or black and two rules keep it balanced. No red node has a red child, and every path from the root to a leaf passes the same number of black nodes. Together they guarantee the height stays within about **2 × log₂(n)**, so a million keys means at most about 40 comparisons. After each insert or delete, the tree recolours nodes and does a few rotations to restore the rules.

```text
            20(B)
           /     \
       10(B)     30(R)
                 /   \
             25(B)   40(B)
```

Each lookup walks down from the root calling `compare(key, node.key)`: negative goes left, positive goes right, **zero means "same key"**. `TreeMap` never calls `equals` or `hashCode`. That one fact explains its most surprising bugs.

**Navigation methods** come from `NavigableMap`:

| Call | Returns | With keys 10, 20, 30 |
|---|---|---|
| `floorKey(k)` | greatest key ≤ k | `floorKey(25)` → 20 |
| `lowerKey(k)` | greatest key strictly below k | `lowerKey(20)` → 10 |
| `ceilingKey(k)` | least key ≥ k | `ceilingKey(25)` → 30 |
| `higherKey(k)` | least key strictly above k | `higherKey(30)` → null |
| `headMap(k)` | keys below k (exclusive) | `{10}` |
| `tailMap(k)` | keys from k (inclusive) | `{20, 30}` |
| `subMap(a, b)` | a inclusive, b exclusive | `subMap(10, 30)` → `{10, 20}` |

`headMap`, `tailMap` and `subMap` are **live views** backed by the tree, not copies. Putting a key outside the view's range throws `IllegalArgumentException`. The `*Entry` and `*Key` methods return `null` when nothing matches; `firstKey()` and `lastKey()` throw `NoSuchElementException` on an empty map.

**Building comparators.** `Comparator.comparing(keyExtractor)` builds one from a getter; `thenComparing` breaks ties; `reversed()` flips **the entire comparator built so far**, not the last step. Use the primitive versions (`comparingInt`, `comparingLong`) to avoid boxing.

**Two classic comparator bugs:**

1. **Inconsistent with equals.** If `compare(a, b) == 0` for objects that are not equal, the tree treats them as one key and the second `put` overwrites the first. A `TreeSet` ordered by string length holds only one 3-letter name.
2. **Subtraction.** `(a, b) -> a - b` overflows when the values are far apart: `1 - Integer.MIN_VALUE` wraps to a negative number, so the comparator claims 1 is smaller. Use `Integer.compare(a, b)` or `Comparator.comparingInt`.

## Code you will write

```java
import java.time.LocalTime;
import java.util.*;

record Tier(int minCents, int feeBps) {}
record Event(LocalTime at, String userId, String type) {}

class Pricing {
    private final NavigableMap<Integer, Tier> tiers = new TreeMap<>();

    Pricing() {
        for (var t : List.of(new Tier(0, 300), new Tier(50_000, 250), new Tier(500_000, 180)))
            tiers.put(t.minCents(), t);
    }

    Tier tierFor(int amountCents) {
        return tiers.floorEntry(amountCents).getValue();    // greatest threshold <= amount
    }

    public static void main(String[] args) {
        System.out.println(new Pricing().tierFor(75_000));   // Tier[minCents=50000, feeBps=250]

        // Events in a time window: a range query on sorted keys.
        TreeMap<LocalTime, Event> log = new TreeMap<>();
        log.put(LocalTime.of(8, 55), new Event(LocalTime.of(8, 55), "u1", "login"));
        log.put(LocalTime.of(9, 10), new Event(LocalTime.of(9, 10), "u2", "pay"));
        log.put(LocalTime.of(9, 40), new Event(LocalTime.of(9, 40), "u1", "pay"));
        System.out.println(log.subMap(LocalTime.of(9, 0), LocalTime.of(10, 0)).size());  // 2

        // Sort: most recent first, then by user. reversed() applies to time only here,
        // because it comes before thenComparing.
        List<Event> events = new ArrayList<>(log.values());
        events.sort(Comparator.comparing(Event::at).reversed().thenComparing(Event::userId));
        System.out.println(events.get(0).at());               // 09:40
    }
}
```

## Coming from Rails

- Ruby has no built-in sorted hash. You either sort on demand (`hash.sort_by`, O(n log n) each time) or push the job to the database with `ORDER BY` and `WHERE at BETWEEN`. `TreeMap` gives you that index in memory.
- `include Comparable` plus `<=>` in Ruby is Java's `implements Comparable` plus `compareTo`. Both return negative, zero or positive.
- `sort_by { |u| [-u.age, u.name] }` maps to `Comparator.comparingInt(User::age).reversed().thenComparing(User::name)`. Ruby's array trick is clearer; in Java, watch where `reversed()` sits.
- Ruby's `Hash` uses `eql?`/`hash` for keys. `TreeMap` uses only the comparator, so two objects Ruby would treat as different keys can collapse into one.

## Gotchas

- **`BigDecimal` keys.** `new BigDecimal("1.0")` and `new BigDecimal("1.00")` are not `equals` (different scale) but `compareTo` returns 0. A `HashSet` holds both; a `TreeSet` holds one. Normalise with `stripTrailingZeros()` or pick the set deliberately.
- **Comparator ties drop entries.** If you sort by one field, add `thenComparing` on a unique field (an id) before using it in a `TreeSet`/`TreeMap`.
- **`a - b` comparators overflow.** Use `Integer.compare`, `Long.compare` or `comparingInt`.
- **`Comparator.comparing(u -> u.age()).reversed()` doesn't compile.** With a chained call the lambda's type is inferred as `Object`. Use a method reference (`User::age`) or an explicit `(User u) -> u.age()`.
- **A record key without `Comparable`** compiles fine but throws `ClassCastException` on the first `put`. Implement `Comparable` or pass a `Comparator`.
- **`null` keys throw NPE** under natural ordering. Use `Comparator.nullsFirst(...)` if you need them.

## Interview questions

**`HashMap` or `TreeMap`?** `HashMap` for plain lookups: O(1), less memory. `TreeMap` when you need sorted iteration, range queries or floor/ceiling lookups, at O(log n).

**What data structure is `TreeMap`, and why balanced?** A red-black tree. Balancing keeps the height O(log n), so sorted input does not degrade it into a linked list as it would a plain BST.

**What does "consistent with equals" mean, and why does it matter?** `compare(a, b) == 0` exactly when `a.equals(b)`. Sorted collections use only the comparator, so an inconsistent one silently merges distinct elements and breaks the `Set` contract.

**Why is `return a - b;` a bad comparator?** Integer overflow flips the sign for values far apart, which breaks ordering and can make `sort` throw "Comparison method violates its general contract". Use `Integer.compare`.

**Need a sorted map shared between threads?** `ConcurrentSkipListMap`. It supports the same navigation methods with lock-free reads.

## Try it

In `jshell`:

```java
var byLen = new TreeSet<String>(Comparator.comparingInt(String::length));
byLen.add("bob"); byLen.add("amy"); byLen.add("al");
byLen                           // [al, bob]: amy vanished
byLen.contains("zed")           // true, though "zed" was never added
var nums = new ArrayList<>(List.of(1, Integer.MIN_VALUE, 0));
nums.sort((a, b) -> a - b); nums           // [0, 1, -2147483648]
nums.sort(Integer::compare); nums          // [-2147483648, 0, 1]
```

Then fix `byLen` with `.thenComparing(Comparator.naturalOrder())` and check that all three names stay.
