## The idea

A **queue** is first in, first out: add at the tail, remove from the head. A **deque** (double-ended queue, said "deck") lets you add and remove at both ends in O(1). In Java, `ArrayDeque` implements both, and it is the default choice for either.

Java's `Queue` interface has two method families that do the same thing but fail differently:

| Operation | Throws on failure | Returns a special value |
|---|---|---|
| add at tail | `add(x)` | `offer(x)` returns `false` |
| remove head | `remove()` throws `NoSuchElementException` | `poll()` returns `null` |
| read head | `element()` throws `NoSuchElementException` | `peek()` returns `null` |

On an unbounded `ArrayDeque`, `add` and `offer` behave the same. The difference that bites is on an **empty** queue: `poll()` and `peek()` return `null`, while `remove()` and `element()` throw. In interview code, `offer`/`poll`/`peek` plus an `isEmpty()` check is the common style.

`Deque` adds explicit ends: `offerFirst`/`offerLast`, `pollFirst`/`pollLast`, `peekFirst`/`peekLast`. The stack methods `push`/`pop` work on the head, and the queue methods `offer`/`poll` add at the tail and remove from the head. Mixing them on one deque is a classic source of confusion, so pick one vocabulary per deque.

**How `ArrayDeque` is O(1) at both ends**: it is a **circular buffer**. An array plus a `head` and `tail` index that wrap around with modulo. Removing from the front moves `head` forward instead of shifting every element.

```text
capacity 8, holding 5 items that wrapped around
index:  0   1   2   3   4   5   6   7
       [d] [e] [ ] [ ] [ ] [a] [b] [c]
                tail        head
pollFirst -> a, head moves to 6.   offerLast(f) -> goes to index 2, tail moves to 3.
```

When the buffer fills, it doubles and copies, so adds are amortised O(1). `LinkedList` also implements `Deque` but allocates a node per element and has poor cache locality. Prefer `ArrayDeque` unless you need `null` elements (which `ArrayDeque` rejects).

**Monotonic deque.** The sliding-window maximum keeps a deque of indices whose values **decrease** from front to back. The front is always the current window's maximum. New elements pop smaller ones off the back (they can never be the maximum while the new one is in the window), and the front is dropped once it slides out of the window.

**BFS preview.** Breadth-first search uses a queue so nodes come out in the order they were discovered: all nodes at distance 1, then distance 2, and so on. The trees and graphs modules build on this; the key habit is processing one level at a time with `int size = queue.size()`.

## Spot it in a problem

- "Process in arrival order", "first come first served", a task or request buffer.
- "Shortest path in an unweighted grid or graph", "minimum number of steps", "level by level": BFS with a queue.
- "Maximum / minimum of every window of size k": a monotonic deque.
- "Add or remove at both ends": a deque.
- "Design a circular queue / hit counter / recent calls": a ring buffer or a queue you trim from the front.

## The template

```java
// Sliding window maximum with a monotonic deque of indices.
int[] windowMax(int[] nums, int k) {
    int[] out = new int[nums.length - k + 1];
    Deque<Integer> dq = new ArrayDeque<>();     // values decreasing front to back
    for (int i = 0; i < nums.length; i++) {
        if (!dq.isEmpty() && dq.peekFirst() <= i - k) dq.pollFirst();     // slid out
        while (!dq.isEmpty() && nums[dq.peekLast()] <= nums[i]) dq.pollLast(); // can never win
        dq.offerLast(i);
        if (i >= k - 1) out[i - k + 1] = nums[dq.peekFirst()];            // front is the max
    }
    return out;
}

// BFS, one level at a time.
Deque<Node> queue = new ArrayDeque<>(List.of(start));
while (!queue.isEmpty()) {
    int size = queue.size();                    // nodes on this level
    for (int j = 0; j < size; j++) {
        Node node = queue.poll();
        for (Node next : node.neighbours) if (visited.add(next)) queue.offer(next);
    }
}
```

## Worked example

**Sliding Window Maximum**: given an array and a window size k, return the maximum of each window as it slides from left to right.

1. Brute force: scan each window, O(n · k). A max-heap is O(n log n) but needs lazy deletion of expired entries.
2. Observation: if `nums[j] <= nums[i]` and j comes before i, then j can never be a window's maximum again. i is at least as big and stays in the window longer.
3. So keep only candidates that could still win: indices whose values strictly decrease from front to back.
4. For each new index i: drop the front if it is outside the window (`<= i - k`); pop smaller-or-equal values off the back; push i.
5. Once the first full window exists (`i >= k - 1`), the front holds the maximum.

```java
import java.util.*;

class Solution {
    public int[] maxSlidingWindow(int[] nums, int k) {
        int[] result = new int[nums.length - k + 1];
        Deque<Integer> dq = new ArrayDeque<>();
        for (int i = 0; i < nums.length; i++) {
            if (!dq.isEmpty() && dq.peekFirst() <= i - k) dq.pollFirst();
            while (!dq.isEmpty() && nums[dq.peekLast()] <= nums[i]) dq.pollLast();
            dq.offerLast(i);
            if (i >= k - 1) result[i - k + 1] = nums[dq.peekFirst()];
        }
        return result;
    }
}
```

`[1, 3, -1, -3, 5, 3, 6, 7]` with k = 3 gives `[3, 3, 5, 5, 6, 7]`.

## Complexity

| Code | Time | Space | Why |
|---|---|---|---|
| `offer` / `poll` / `peek` on `ArrayDeque` | O(1) amortised | O(n) | index arithmetic on a circular array; doubling is rare |
| Sliding Window Maximum | O(n) | O(k) | each index enters and leaves the deque once; at most k indices are in the window |
| Max-heap alternative | O(n log n) | O(n) | heap operations, plus stale entries that wait to be removed |
| BFS | O(V + E) | O(V) | each node queued once; each edge looked at once |

## Common mistakes

- **Calling `remove()` or `element()` on a possibly empty queue** and getting an exception where `poll()` would return `null`.
- **Mixing `push` with `offer`** on the same deque. `push` adds at the head and `offer` at the tail, so the order is not what you expect.
- **Storing values in the monotonic deque.** You cannot tell when a value has left the window; store indices.
- **Checking expiry with `< i - k`** instead of `<= i - k`. The window is `[i - k + 1, i]`, so index `i - k` is already out.
- **Reading `queue.size()` inside the BFS inner loop condition.** The size changes as you add children, so levels blur together. Save it first.
- **Adding `null` to an `ArrayDeque`**: it throws `NullPointerException`.

## Interview tips

- Say why the deque stays sorted: "anything smaller behind a newer, larger value can never be the maximum."
- Give the amortised O(n) argument: each index is added once and removed once.
- Know the `Queue` method table. "`poll` returns null, `remove` throws" is a quick credibility point.
- Explain `ArrayDeque` as a circular buffer and why that beats `LinkedList`: contiguous memory, no node per element.
- For BFS, say "a queue gives nodes in order of distance, so the first time I reach the target is the shortest path."

## Practise it

Find them in the Problems tab. Easiest first:

- **Binary Tree Level Order Traversal**: BFS with the `size` trick to split levels.
- **Binary Tree Right Side View**: same BFS; keep the last node of each level.
- **Rotting Oranges**: multi-source BFS; start with every rotten orange in the queue.
- **Sliding Window Maximum**: the worked example; a monotonic deque of indices.
