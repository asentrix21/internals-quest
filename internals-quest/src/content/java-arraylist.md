## The idea

`ArrayList` is a resizable array: an `Object[]` plus a `size` counter. It is the default `List` because reading by index is one memory access and iterating walks contiguous memory, which CPUs love.

Most ArrayList bugs in interviews and in production come from **changing a list while you loop over it**. Java detects many of those cases and throws `ConcurrentModificationException` (CME), even in single-threaded code.

## How it works inside

**Growth.** `new ArrayList<>()` starts with a shared empty array. The first `add` allocates 10 slots. When the array is full, `grow` allocates a new one of `old + (old >> 1)`, about **1.5×**, and copies everything across with `System.arraycopy`.

```text
size:      1    11    16    23    34    50 ...
capacity: 10    15    22    33    49    73 ...
```

Each copy is O(n), but the copies get rarer as the list grows, so `add` at the end is **amortised O(1)**. If you know the size, presize with `new ArrayList<>(n)` and skip the copies. `clear()` keeps the big array; `trimToSize()` gives memory back.

**Cost of the other operations.** `get(i)` and `set(i, x)` are O(1). `add(i, x)` and `remove(i)` shift every later element, so they are O(n). `contains` and `indexOf` scan with `equals`, also O(n).

**Two `remove` methods.** `remove(int index)` and `remove(Object o)` are overloads. With a `List<Integer>`, `list.remove(1)` picks the `int` version, because an exact primitive match beats boxing. Write `list.remove(Integer.valueOf(1))` to remove the value.

**Fail-fast iterators.** Every structural change (`add`, `remove`, `clear`, but not `set`) increments a field called `modCount`. An iterator copies it into `expectedModCount` when it is created, and `next()` checks the two still match:

```text
for (String t : tags)          →  Iterator it = tags.iterator();   // expectedModCount = 3
    tags.remove(t);                 it.next()  →  modCount 4 != 3  →  CME
```

It is a bug detector, not a guarantee. `hasNext()` only checks `cursor != size`, so removing the **second-to-last** element shrinks `size` to equal `cursor`; the loop ends quietly and skips the last element. No exception, wrong result.

**Safe ways to remove while iterating:**

- `Iterator.remove()` removes the last element `next()` returned and updates `expectedModCount`.
- `removeIf(predicate)` marks the matches, then compacts the array in **one O(n) pass**. Calling `remove(i)` in a loop is O(n²).

**`subList(from, to)` is a view,** not a copy. Writes go through to the parent, and `list.subList(100, 200).clear()` is the idiomatic range delete. But if the *parent* changes structurally, the view checks `modCount` and every later call on it throws CME.

## Code you will write

```java
import java.util.*;

record Job(String id, boolean done) {}

class JobQueue {
    private final List<Job> jobs = new ArrayList<>(1_000);   // presized: no early growth copies

    void add(Job j) { jobs.add(j); }

    // O(n) in one pass. A remove(i) loop would be O(n^2) and easy to get wrong.
    int purgeDone() {
        int before = jobs.size();
        jobs.removeIf(Job::done);
        return before - jobs.size();
    }

    // Need to inspect or log each removal? Use the iterator's own remove.
    List<String> purgeAndLog() {
        List<String> removed = new ArrayList<>();
        for (Iterator<Job> it = jobs.iterator(); it.hasNext(); ) {
            Job j = it.next();
            if (j.done()) { removed.add(j.id()); it.remove(); }
        }
        return removed;
    }

    // Return a page as a copy, so callers can't hit CME when we add more jobs later.
    List<Job> page(int from, int to) {
        return List.copyOf(jobs.subList(from, Math.min(to, jobs.size())));
    }

    public static void main(String[] args) {
        var q = new JobQueue();
        q.add(new Job("a", true)); q.add(new Job("b", false)); q.add(new Job("c", true));
        System.out.println(q.page(0, 10).size());   // 3
        System.out.println(q.purgeAndLog());        // [a, c]
        q.add(new Job("d", true));
        System.out.println(q.purgeDone());          // 1
    }
}
```

## Coming from Rails

- Ruby's `Array` grows the same way (a heap buffer that is reallocated). `ArrayList` is the closest Java match.
- `array.delete_if` / `reject!` map to `removeIf`. Ruby lets you mutate during `each` without complaint and you get skipped elements; Java usually throws CME instead, which is the better failure.
- Ruby's `array.delete(1)` removes by value, and `delete_at(1)` by index. Java uses one overloaded name, `remove`, and the compiler picks by type. That is where `List<Integer>` bites.
- `array[1..3]` in Ruby returns a **new** array. `subList(1, 4)` returns a **live view**; copy it if you keep it.

## Gotchas

- **`list.remove(1)` on a `List<Integer>` removes index 1.** Use `remove(Integer.valueOf(1))` to remove the value.
- **Removing inside a for-each.** Usually CME, sometimes a silently skipped element. Fix: `removeIf` or `Iterator.remove`.
- **Index loop with `remove(i)`.** After a removal the next element slides into slot `i`, and `i++` skips it. Fix: `removeIf`, or loop backwards.
- **Keeping a `subList` around.** Any later `add` to the parent makes it throw CME. Fix: `new ArrayList<>(list.subList(a, b))` or `List.copyOf`.
- **`Collections.synchronizedList` does not make iteration safe.** Each call is locked, but a loop is many calls. Wrap the loop in `synchronized (list) { ... }`, or use `CopyOnWriteArrayList` for read-mostly lists.
- **CME across threads is not reliable.** Fail-fast is best effort. Real cross-thread sharing needs a concurrent collection, not a try/catch.

## Interview questions

**Why is `ArrayList.add` O(1) if it sometimes copies the whole array?** Capacity grows by 1.5×, so copies happen at sizes 10, 15, 22, 33… The total copy work over n adds is a geometric series bounded by a constant times n, so each add costs O(1) on average.

**What triggers `ConcurrentModificationException`?** A structural change to the list that the iterator did not make. The iterator compares its `expectedModCount` with the list's `modCount` on each `next()` and throws on a mismatch.

**How do you remove items while iterating?** `removeIf` for a predicate, or `Iterator.remove()` when you need per-element logic. Both keep the counts in sync, and `removeIf` does it in one pass.

**When would you choose `CopyOnWriteArrayList`?** Many readers, rare writers, such as a list of listeners. Every write copies the array, but iterators see a stable snapshot and never throw CME.

## Try it

Save as `Cme.java` and run `java Cme.java`:

```java
import java.util.*;

public class Cme {
    public static void main(String[] args) {
        for (String victim : List.of("a", "b", "c")) {
            List<String> tags = new ArrayList<>(List.of("a", "b", "c"));
            try {
                for (String t : tags) if (t.equals(victim)) tags.remove(t);
                System.out.println("removed " + victim + " -> " + tags);
            } catch (ConcurrentModificationException e) {
                System.out.println("removed " + victim + " -> CME");
            }
        }
    }
}
```

Removing `a` throws, removing `b` "works" and never visits `c`, and removing `c` throws on the final `hasNext`/`next`. Work out each case from `cursor`, `size` and `modCount`.
