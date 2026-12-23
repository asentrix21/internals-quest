## The idea

The median splits sorted data into a lower half and an upper half. You do not need the halves sorted, only their **boundary values**: the largest of the lower half and the smallest of the upper half. Two heaps give you exactly those in O(1):

- `low`: a **max-heap** holding the smaller half. `low.peek()` is its largest value.
- `high`: a **min-heap** holding the larger half. `high.peek()` is its smallest value.

```text
stream so far: 5 15 1 3 8

   low (max-heap)        high (min-heap)
   { 1, 3, 5 }           { 8, 15 }
         ^ peek = 5        ^ peek = 8

odd count  → median = low.peek() = 5
even count → median = (low.peek() + high.peek()) / 2.0
```

Two invariants keep this correct:

1. **Order**: every value in `low` is ≤ every value in `high`.
2. **Size**: `low.size()` equals `high.size()`, or is one larger.

The simplest way to keep both on every insert: push the new value into `low`, move `low`'s largest over to `high`, and if `high` is now bigger, move its smallest back. Each step is a heap operation, so an insert is O(log n) and reading the median is O(1).

The same "two heaps facing each other" shape shows up when one heap holds candidates you could take and the other holds the ones you have unlocked, as in scheduling problems (IPO, meeting rooms with priorities).

## Spot it in a problem

- "Median", "middle value", "running median", "median of a data stream".
- Numbers arrive one at a time and you must answer after each one.
- You need the boundary between "smaller half" and "larger half", not a full order.
- "Sliding window median": two heaps plus lazy deletion, or a `TreeMap`-based multiset, because heaps cannot remove an arbitrary item cheaply.

## The template

```java
// Two halves with an O(1) view of the boundary.
PriorityQueue<Integer> low = new PriorityQueue<>(Comparator.reverseOrder()); // max-heap
PriorityQueue<Integer> high = new PriorityQueue<>();                         // min-heap

void add(int x) {
    low.offer(x);
    high.offer(low.poll());           // largest of low moves up: keeps the order invariant
    if (high.size() > low.size()) {
        low.offer(high.poll());       // keep low the same size or one bigger
    }
}
```

The middle line is what makes it safe. You never compare `x` against the two roots yourself; the round trip through `low` puts `x` on the correct side automatically.

## Worked example

**Find Median from Data Stream.** Implement `addNum(int num)` and `findMedian()`, which returns the median of all numbers added so far as a `double`.

Reasoning:

1. A sorted list gives the median in O(1) but costs O(n) per insert. Re-sorting is worse. Two heaps make the insert O(log n).
2. `addNum` is the template.
3. `findMedian`: if `low` has the extra element, the count is odd and the median is `low.peek()`. Otherwise average the two roots.
4. Divide by `2.0`, not `2`, or Java truncates. Converting to `long` first avoids overflow when both roots are near `Integer.MAX_VALUE`.

```java
class MedianFinder {
    private final PriorityQueue<Integer> low =
        new PriorityQueue<>(Comparator.reverseOrder());
    private final PriorityQueue<Integer> high = new PriorityQueue<>();

    public void addNum(int num) {
        low.offer(num);
        high.offer(low.poll());
        if (high.size() > low.size()) low.offer(high.poll());
    }

    public double findMedian() {
        if (low.size() > high.size()) return low.peek();
        return ((long) low.peek() + high.peek()) / 2.0;
    }
}
```

Trace with 5, 15, 1, 3:

| add | low | high | median |
|---|---|---|---|
| 5 | {5} | {} | 5.0 |
| 15 | {5} | {15} | 10.0 |
| 1 | {1, 5} | {15} | 5.0 |
| 3 | {1, 3} | {5, 15} | 4.0 |

## Complexity

| Operation | Time | Space |
|---|---|---|
| `addNum` | O(log n) | |
| `findMedian` | O(1) | |
| Whole structure | | O(n) |
| Sorted list alternative | O(n) insert, O(1) median | O(n) |

- An insert does at most three heap operations, each O(log n).
- The median only reads the roots, which `peek` returns in O(1).
- All values must be kept, because any of them could become the median later.

## Common mistakes

- Making both heaps min-heaps (forgetting `Comparator.reverseOrder()`). `low.peek()` then returns the smallest value of the lower half.
- Integer division: `(low.peek() + high.peek()) / 2` returns `1.0` for 1 and 2.
- Overflow when adding two large `int` roots before dividing.
- Inserting into one side by comparison and forgetting to rebalance sizes, so one heap grows without bound.
- Letting `high` hold the extra element but still reading the median from `low`.
- Calling `findMedian` before any `addNum` and hitting a `NullPointerException` from `peek()` on an empty heap; say how you handle it.

## Interview tips

- State both invariants before writing code. The interviewer can then check each line against them.
- Explain why you push through `low` first: it maintains the ordering invariant without branching.
- Expect the follow-ups: "what if all numbers are in [0, 100]?" (a count array, O(100) median) and "what if 99% are in that range?" (counts plus two overflow buckets).
- For a sliding window median, say heaps cannot delete arbitrary elements and offer lazy deletion or a `TreeMap` of value → count.

## Practise it

Find them in the Problems tab:

- **Kth Largest Element in a Stream**: one heap with a size cap, a warm-up for the two-heap version.
- **Find Median from Data Stream**: the worked example.

Not in the tracker list, but good follow-ups on LeetCode: **Sliding Window Median** (two heaps with lazy deletion) and **IPO** (a min-heap of locked projects feeding a max-heap of affordable ones).
