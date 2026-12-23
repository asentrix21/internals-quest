## The idea

Every example in this module uses LeetCode's node class:

```java
class ListNode {
    int val;
    ListNode next;
    ListNode() {}
    ListNode(int val) { this.val = val; }
    ListNode(int val, ListNode next) { this.val = val; this.next = next; }
}
```

Reversing a list means turning every `next` arrow around. You walk the list once with three references:

- `prev`: the head of the part already reversed (starts as `null`).
- `curr`: the node you are about to flip.
- `next`: a saved copy of `curr.next`, because flipping `curr.next` destroys your only way forward.

```text
step 0   null   1 → 2 → 3 → null      prev=null curr=1
step 1   null ← 1   2 → 3 → null      prev=1    curr=2
step 2   null ← 1 ← 2   3 → null      prev=2    curr=3
step 3   null ← 1 ← 2 ← 3             prev=3    curr=null → return prev
```

The **recursive** version reverses the rest of the list first, then hooks the current node onto the end:

```java
ListNode reverseRecursive(ListNode head) {
    if (head == null || head.next == null) return head;
    ListNode newHead = reverseRecursive(head.next);
    head.next.next = head;     // the node after me now points back at me
    head.next = null;          // and I become the new tail
    return newHead;
}
```

It is elegant but uses one stack frame per node.

**The dummy head trick.** Many list problems change which node is the head. Create `ListNode dummy = new ListNode(0, head)`, do the work on `dummy.next`, and return `dummy.next`. The head becomes an ordinary node with a predecessor, so the "what if we touch the head?" special case disappears.

## Spot it in a problem

- "Reverse the list", or reverse **part** of it: positions `left..right`, every k nodes, pairs.
- "Is the list a palindrome in O(1) space?" Reverse the second half and compare.
- "Reorder" or "rotate" a list: reversal is often one step of several.
- Numbers stored in list digits where you need to start from the least significant end.
- Any problem where you would like to walk the list backwards but only have `next`.

## The template

```java
ListNode reverse(ListNode head) {
    ListNode prev = null, curr = head;
    while (curr != null) {
        ListNode next = curr.next;   // 1. save the rest of the list
        curr.next = prev;            // 2. flip this arrow
        prev = curr;                 // 3. advance prev
        curr = next;                 // 4. advance curr
    }
    return prev;                     // curr is null; prev is the new head
}
```

To reverse a sublist from position `left` to `right` (1-based), walk a pointer `pre` to the node before `left`, then repeatedly move the node after `curr` to the front of the sublist:

```java
ListNode reverseBetween(ListNode head, int left, int right) {
    ListNode dummy = new ListNode(0, head), pre = dummy;
    for (int i = 1; i < left; i++) pre = pre.next;
    ListNode curr = pre.next;                    // will end up as the sublist's tail
    for (int i = 0; i < right - left; i++) {
        ListNode move = curr.next;               // take the node after curr
        curr.next = move.next;
        move.next = pre.next;                    // and insert it right after pre
        pre.next = move;
    }
    return dummy.next;
}
```

## Worked example

**Reverse Nodes in k-Group**: reverse the nodes of the list `k` at a time. A final group with fewer than `k` nodes stays as it is. For `1→2→3→4→5` and `k = 2` the result is `2→1→4→3→5`.

1. Keep `groupPrev`, the node just before the current group. It starts at a dummy.
2. Walk `k` steps from `groupPrev` to find the group's last node, `kth`. If you fall off the end, stop: the tail group stays.
3. Remember `groupNext = kth.next`. Reverse the group with the template's loop, but start `prev` at `groupNext` instead of `null`, so the reversed group's tail connects to the rest of the list.
4. The group's old first node is now its last. Link `groupPrev.next` to `kth` (the new first), then move `groupPrev` to the old first node.

```java
ListNode reverseKGroup(ListNode head, int k) {
    ListNode dummy = new ListNode(0, head), groupPrev = dummy;
    while (true) {
        ListNode kth = groupPrev;
        for (int i = 0; i < k && kth != null; i++) kth = kth.next;
        if (kth == null) break;                  // fewer than k nodes left
        ListNode groupNext = kth.next;
        ListNode prev = groupNext, curr = groupPrev.next;
        while (curr != groupNext) {              // the template, bounded to one group
            ListNode next = curr.next;
            curr.next = prev;
            prev = curr;
            curr = next;
        }
        ListNode oldFirst = groupPrev.next;
        groupPrev.next = kth;                    // kth is the group's new first node
        groupPrev = oldFirst;                    // old first is now the group's last
    }
    return dummy.next;
}
```

## Complexity

| Code | Time | Space | Why |
|---|---|---|---|
| Iterative `reverse` | O(n) | O(1) | One pass, three references |
| Recursive reverse | O(n) | O(n) | One stack frame per node |
| `reverseBetween` | O(n) | O(1) | Walk to `left`, then `right - left` moves |
| `reverseKGroup` | O(n) | O(1) | Each node is visited twice: once to count, once to flip |

## Common mistakes

- **Not saving `next`** before `curr.next = prev`. You lose the rest of the list after one step.
- **Returning `curr` instead of `prev`.** At the end `curr` is `null`.
- **Recursive version without `head.next = null`.** The old head still points at the second node, and the list ends in a two-node cycle.
- **Special-casing the head by hand** instead of using a dummy. When `left == 1` or the first group is reversed, the code without a dummy returns the old head.
- **Reversing a short last group** in k-group. Count `k` nodes first, then reverse.
- **Recursion on long lists.** With 100,000 nodes the default JVM stack can throw `StackOverflowError`. Use the loop in production code.

## Interview tips

- Draw three boxes and the arrows before typing. Walk one step out loud: "save next, flip, advance, advance."
- Write the iterative version first. Offer the recursive one if asked, and point out its O(n) stack.
- Mention the dummy node as soon as the head might change. Interviewers see it as a sign you have done this before.
- Test with an empty list, one node, two nodes, and (for k-group) a length that is not a multiple of k.

## Practise it

Find them in the Problems tab:

- **Reverse Linked List**: the template, both iteratively and recursively.
- **Reorder List**: reverse the second half, then interleave. Covered in "Merging lists".
- **Reverse Nodes in k-Group**: the worked example.

Not on the list, but good warm-ups on LeetCode: **Reverse Linked List II** (92, the `reverseBetween` code above), **Swap Nodes in Pairs** (24, k-group with k = 2) and **Palindrome Linked List** (234).
