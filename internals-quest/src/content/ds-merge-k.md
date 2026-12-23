## The idea

You have k sorted lists and want one sorted list. At any moment the next output value is the smallest of the k **current heads**. A min-heap of those heads hands it to you in O(log k). Poll the smallest, append it to the output, and push the next element from the same list.

```text
lists:  A: 1 4 7     B: 2 5     C: 3

heap of heads: {1(A), 2(B), 3(C)}
poll 1(A) → push 4(A)  heap {2, 3, 4}
poll 2(B) → push 5(B)  heap {3, 4, 5}
poll 3(C) → C empty    heap {4, 5}
...
output: 1 2 3 4 5 7
```

The heap never holds more than k items, so each of the N total elements costs O(log k): **O(N log k)** overall.

**Divide and conquer** gets the same bound without a heap. Merge lists in pairs (1 with 2, 3 with 4, ...), then merge the results in pairs, and so on. There are log k rounds, and each round touches all N elements once. Merging one list at a time into a growing result is the slow version: the early elements get copied again in every merge, which is O(N·k).

The same idea runs **external sorting**, how databases and `sort` sort files bigger than RAM:

1. Read memory-sized chunks, sort each in memory, write each back as a sorted **run**.
2. Open all runs and k-way merge them with a heap of their current heads, streaming the output to disk.

Merging all runs in one pass means every byte is read and written once more, instead of log₂ k more times with pairwise passes. Disk passes are what cost time.

## Spot it in a problem

- "k sorted lists", "k sorted arrays", "merge sorted files", "sorted streams from k servers".
- "Kth smallest in a matrix whose rows are sorted": a heap of row heads, polled k times.
- "Smallest range that includes at least one number from each of k lists": a heap of heads plus the current maximum.
- "Sort data larger than memory": sorted runs plus a k-way merge.

## The template

```java
record Cursor(int value, int list, int index) {}

// Merge k sorted int arrays.
List<Integer> mergeK(int[][] arrays) {
    PriorityQueue<Cursor> heap = new PriorityQueue<>(
        Comparator.comparingInt(Cursor::value));
    for (int i = 0; i < arrays.length; i++) {
        if (arrays[i].length > 0) heap.offer(new Cursor(arrays[i][0], i, 0));
    }
    List<Integer> out = new ArrayList<>();
    while (!heap.isEmpty()) {
        Cursor c = heap.poll();
        out.add(c.value());
        int next = c.index() + 1;
        if (next < arrays[c.list()].length) {           // advance the same list
            heap.offer(new Cursor(arrays[c.list()][next], c.list(), next));
        }
    }
    return out;
}
```

The heap stores *where* each value came from, so you know which list to advance. With linked lists the node itself carries its `next`, so you store nodes directly.

## Worked example

**Merge k Sorted Lists.** Given an array of k sorted linked lists, merge them into one sorted list and return its head.

Reasoning:

1. The next node of the output is the smallest current head, so keep the heads in a min-heap ordered by `val`.
2. Skip `null` lists when seeding the heap. `PriorityQueue` rejects `null` with a `NullPointerException`.
3. Use a dummy head and a `tail` pointer. Poll a node, link it after `tail`, move `tail` forward, and push the polled node's `next` if there is one.
4. Nodes are relinked, not copied, so extra space is the heap: O(k).

```java
public ListNode mergeKLists(ListNode[] lists) {
    PriorityQueue<ListNode> heap = new PriorityQueue<>(
        (a, b) -> Integer.compare(a.val, b.val));
    for (ListNode head : lists) {
        if (head != null) heap.offer(head);
    }
    ListNode dummy = new ListNode(0);
    ListNode tail = dummy;
    while (!heap.isEmpty()) {
        ListNode node = heap.poll();
        tail.next = node;
        tail = node;
        if (node.next != null) heap.offer(node.next);
    }
    return dummy.next;
}
```

The divide-and-conquer version reuses **Merge Two Sorted Lists**: merge `lists[i]` with `lists[i + step]` for `step` = 1, 2, 4, ... until everything has been folded into `lists[0]`.

## Complexity

N is the total number of elements across all k lists.

| Approach | Time | Extra space |
|---|---|---|
| Heap of heads | O(N log k) | O(k) |
| Pairwise divide and conquer | O(N log k) | O(1) iterative, O(log k) recursive |
| Merge one by one into a result | O(N·k) | O(1) |
| Collect everything and sort | O(N log N) | O(N) |

- Each element enters and leaves a heap of size at most k once.
- In divide and conquer, each element takes part in log k merges.

## Common mistakes

- Seeding the heap with `null` lists, which throws a `NullPointerException`.
- Polling a node and forgetting to push `node.next`. The output then holds only the k original heads.
- Forgetting `tail = node`, so every new node overwrites `dummy.next` and only the last one survives.
- Comparators written as `a.val - b.val`, which overflow for extreme values.
- For arrays, pushing only the value with no list index, so you cannot tell which list to advance.
- Counting time as O(k log k) or O(N log N) and missing that the heap size is k while the number of pops is N.

## Interview tips

- Start with the O(N·k) idea of scanning all k heads, then improve it to O(N log k) with the heap. Interviewers like seeing the step.
- Offer divide and conquer as the heap-free alternative with the same complexity.
- If the interviewer asks about data that does not fit in memory, describe external merge sort: sorted runs plus one k-way merge pass.
- Mention that `PriorityQueue` is not stable. If ties must keep list order, add the list index to the comparator.

## Practise it

Find them in the Problems tab:

- **Merge Two Sorted Lists**: the two-way merge that divide and conquer builds on.
- **Kth Largest Element in an Array**: heap mechanics with a size cap, good warm-up.
- **Merge k Sorted Lists**: the worked example (it sits in the linked list module of the tracker).

Not in the tracker list: **Kth Smallest Element in a Sorted Matrix** and **Smallest Range Covering Elements from K Lists** on LeetCode both use a heap of heads.
