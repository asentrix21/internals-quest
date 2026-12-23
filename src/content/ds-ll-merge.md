## The idea

Merging two sorted lists is the merge step from merge sort, done with pointers instead of an array. Look at the front of each list, take the smaller node, append it to the result, and advance in that list. When one list runs out, attach the rest of the other in one step, since it is already sorted and already linked.

A **dummy node** removes the awkward first step. Without it you must decide which list supplies the head before the loop starts. With it, the result always has a predecessor called `tail`, and the real head is `dummy.next`.

```text
a: 1 → 4 → 5          dummy → 1 → 1 → 3 → 4 → 4 → 5
b: 1 → 3 → 4                  a   b   b   a   b   a
```

No new nodes are created. Merging only rewires `next` pointers, which is why it costs O(1) extra space and why merge sort is the natural sort for linked lists.

Three patterns build on this:

- **Reorder List** combines three earlier tools: find the middle (fast and slow), reverse the second half, then merge the halves by **alternating** instead of comparing.
- **Add Two Numbers** walks two lists in step and builds a third, carrying 1 when a digit sum reaches 10. It is a merge where each step consumes both fronts.
- **Merge k Sorted Lists** generalises the merge. Instead of comparing two fronts, keep all k fronts in a min-heap and always take the smallest. That is the Heaps module's territory. The idea starts here.

## Spot it in a problem

- "Merge two (or k) **sorted** lists" into one sorted list.
- "Sort a linked list in O(n log n)": split at the middle, sort both halves, merge.
- "Interleave", "reorder", "zip" two lists: an alternating merge.
- Numbers stored as lists of digits, added or compared digit by digit.
- You need to build a new list node by node: reach for `dummy` and `tail`.

## The template

```java
ListNode mergeTwoLists(ListNode a, ListNode b) {
    ListNode dummy = new ListNode(0), tail = dummy;
    while (a != null && b != null) {
        if (a.val <= b.val) { tail.next = a; a = a.next; }   // <= keeps ties stable
        else                { tail.next = b; b = b.next; }
        tail = tail.next;
    }
    tail.next = (a != null) ? a : b;    // attach the leftover in one step
    return dummy.next;
}
```

A preview of the k-way version, which you will meet again with heaps:

```java
ListNode mergeKLists(ListNode[] lists) {
    var heap = new PriorityQueue<ListNode>(Comparator.comparingInt(n -> n.val));
    for (ListNode n : lists) if (n != null) heap.offer(n);
    ListNode dummy = new ListNode(0), tail = dummy;
    while (!heap.isEmpty()) {
        ListNode smallest = heap.poll();
        tail = tail.next = smallest;
        if (smallest.next != null) heap.offer(smallest.next);
    }
    return dummy.next;
}
```

## Worked example

**Reorder List**: given `L0 → L1 → ... → Ln`, rearrange it in place to `L0 → Ln → L1 → Ln-1 → ...`. For `1→2→3→4→5` the result is `1→5→2→4→3`.

1. **Find the middle** with slow and fast pointers. Stop when `fast.next` or `fast.next.next` is null, so `slow` ends on the last node of the first half.
2. **Cut** the list after `slow`. Forgetting this leaves the first half still pointing into the second, which creates a cycle after the merge.
3. **Reverse** the second half: `4→5` becomes `5→4`.
4. **Merge alternately**: one node from the first half, one from the reversed second half, until the second half runs out. The first half is the same length or one longer, so its last node is already in place.

```java
void reorderList(ListNode head) {
    if (head == null || head.next == null) return;
    ListNode slow = head, fast = head;
    while (fast.next != null && fast.next.next != null) {
        slow = slow.next;
        fast = fast.next.next;
    }
    ListNode second = reverse(slow.next);
    slow.next = null;                          // cut the first half off
    ListNode first = head;
    while (second != null) {
        ListNode n1 = first.next, n2 = second.next;
        first.next = second;                   // first → second
        second.next = n1;                      // second → old first.next
        first = n1;
        second = n2;
    }
}

ListNode reverse(ListNode head) {
    ListNode prev = null;
    while (head != null) { ListNode next = head.next; head.next = prev; prev = head; head = next; }
    return prev;
}
```

## Complexity

| Code | Time | Space | Why |
|---|---|---|---|
| `mergeTwoLists` | O(m + n) | O(1) | Each node is appended once; only pointers change |
| Recursive merge | O(m + n) | O(m + n) | One stack frame per appended node |
| Reorder List | O(n) | O(1) | Three linear passes: middle, reverse, merge |
| Add Two Numbers | O(max(m, n)) | O(max(m, n)) | The output list is new |
| `mergeKLists` with a heap | O(N log k) | O(k) | N nodes total, each pushed and popped once on a heap of size ≤ k |

Merging the k lists one after another into a growing result costs O(N·k), because early nodes are walked again on every merge.

## Common mistakes

- **Dropping the leftover.** The loop stops when either list runs out. Without `tail.next = (a != null) ? a : b` the rest of the longer list vanishes.
- **Forgetting to advance `tail`.** Every append overwrites the same `tail.next`, and the result has one node.
- **Losing the final carry** in Add Two Numbers. Loop while `l1 != null || l2 != null || carry != 0`, or `5 + 5` comes out as `0` instead of `0 → 1`.
- **Not cutting the list** in Reorder List. `slow.next = null` is what stops the cycle.
- **Saving `next` pointers too late** in the alternating merge. Read `first.next` and `second.next` before you overwrite them.
- **Pushing `null` into the heap** in merge k. Check each list before `offer`, or the comparator throws.

## Interview tips

- Reach for `dummy` and `tail` out loud: "This saves me a special case for the head."
- For Reorder List, name the three steps before writing any code. It shows you have broken the problem into tools you already know.
- When asked about merge k, compare the options: one by one O(N·k), heap O(N log k), pairwise divide and conquer O(N log k) with no heap.
- Mention that merging is stable when ties take from the first list (`<=`). That is why merge sort is stable.

## Practise it

Find them in the Problems tab:

- **Merge Two Sorted Lists**: the template.
- **Add Two Numbers**: walk both lists, carry into the next node.
- **Reorder List**: the worked example.
- **Merge k Sorted Lists**: the heap preview above, or pairwise merges.
