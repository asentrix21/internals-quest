## The idea

Two pointers walk the same list at different speeds. `slow` moves one node per step, `fast` moves two. That single difference answers several questions in one pass and O(1) memory.

**Is there a cycle? (Floyd's algorithm.)** Without a cycle, `fast` reaches `null`. With one, both pointers end up circling the loop. Each step `fast` gains exactly one node on `slow`, so the gap shrinks 3, 2, 1, 0 and they must meet. It cannot jump over `slow`.

**Where does the cycle start?** Let `a` be the distance from the head to the cycle start, `b` the distance from the start to the meeting point, and `c` the cycle length. When they meet, `fast` has walked twice as far as `slow`:

```text
head ──a──▶ start ──b──▶ meet
              ▲            │
              └──── c-b ───┘

2(a + b) = a + b + k·c   →   a = k·c - b
```

So walking `a` steps from the head lands on the start, and walking `a` steps from the meeting point also lands on the start (that is `k` laps minus `b`). Reset one pointer to the head, move both one step at a time, and they meet at the cycle start.

**Middle node.** When `fast` reaches the end, `slow` has covered half the distance. With `while (fast != null && fast.next != null)` you get the second middle of an even-length list.

**N-th from the end.** Start `fast` n nodes ahead, then move both one step at a time. When `fast` hits the end, `slow` is n nodes behind it. Here the pointers have the same speed but a fixed **gap**.

## Spot it in a problem

- "Does the list have a **cycle**?" or "where does the cycle begin?", in O(1) extra space.
- "Find the **middle**", or split a list into two halves (merge sort, palindrome check, reorder).
- "Remove the **n-th node from the end**" in one pass.
- A sequence where each value determines the next one (`x → f(x)`), and you must detect a repeat: Happy Number, or the duplicate in an array whose values are valid indexes.
- "Don't use extra memory" next to anything you would otherwise solve with a `HashSet` of visited nodes.

## The template

```java
// Returns the node where the cycle starts, or null if there is no cycle.
ListNode detectCycle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next;
        fast = fast.next.next;
        if (slow == fast) {                // phase 1: they met inside the cycle
            ListNode p = head;
            while (p != slow) {            // phase 2: both move one step
                p = p.next;
                slow = slow.next;
            }
            return p;                      // the cycle start
        }
    }
    return null;                           // fast fell off the end: no cycle
}
```

Compare nodes with `==` (same object), never by `val`. Two different nodes can hold equal values.

## Worked example

**Find the Duplicate Number**: `nums` has `n + 1` integers, each in `1..n`. Exactly one value repeats (possibly many times). Find it without modifying the array, in O(1) extra space.

1. Read the array as a linked list: index `i` points to index `nums[i]`. Every value is in `1..n`, so every "next" is a valid index.
2. Two indexes hold the same value, so two arrows point at the same node. A node with two incoming arrows is exactly where a cycle starts. **The duplicate is the cycle's entry.**
3. Index 0 is never a target (no value is 0), so start at 0. The walk can only enter the cycle, never begin inside it.
4. Run Floyd: phase 1 finds a meeting point, phase 2 finds the entry.

```java
int findDuplicate(int[] nums) {
    int slow = nums[0], fast = nums[0];
    do {
        slow = nums[slow];                 // one step
        fast = nums[nums[fast]];           // two steps
    } while (slow != fast);
    slow = nums[0];
    while (slow != fast) {                 // both one step: meet at the entry
        slow = nums[slow];
        fast = nums[fast];
    }
    return slow;
}
```

For `[1,3,4,2,2]` the walk from index 0 visits 1 → 3 → 2 → 4 → 2 → 4 ..., and the loop is entered at 2. The function returns 2.

## Complexity

| Code | Time | Space | Why |
|---|---|---|---|
| Cycle detection and start | O(n) | O(1) | `fast` catches `slow` within one lap once both are in the cycle |
| Middle node | O(n) | O(1) | `fast` walks the list once |
| N-th from end | O(n) | O(1) | One pass with a fixed gap |
| Find the Duplicate Number | O(n) | O(1) | Floyd on the implicit index list |
| `HashSet` of visited nodes | O(n) | O(n) | The simple alternative, for comparison |

## Common mistakes

- **Checking `fast.next` before `fast`.** `while (fast.next != null && fast != null)` throws `NullPointerException` on even-length lists. Test `fast != null` first.
- **Checking `slow == fast` before moving.** Both start at the head, so the check is true at once. Move first, then compare.
- **Phase 2 with `fast` still moving two steps.** Both pointers must move one step, or they skip past the entry.
- **N-th from end without a dummy.** Removing the head (n equals the length) needs a node before the head. Start both pointers at a dummy and move `fast` n + 1 steps.
- **Comparing values instead of nodes** in cycle detection. Lists with repeated values give false positives.

## Interview tips

- Start with the `HashSet` idea (O(n) space), then say "I can get O(1) space with Floyd" and explain the speed-difference argument in one sentence.
- If asked to prove the cycle-start trick, draw the `a`, `b`, `c` picture and derive `a = k·c - b`. That is usually enough.
- For Find the Duplicate Number, state the constraint that makes it work: values in `1..n`, so each value is a valid index and index 0 has no incoming arrow.
- Mention which middle you return for even lengths, and switch the loop condition if the problem needs the first middle.

## Practise it

Find them in the Problems tab:

- **Linked List Cycle**: phase 1 only. Return whether they meet.
- **Remove Nth Node From End of List**: the gap version, with a dummy node.
- **Reorder List**: starts by finding the middle. Finished in "Merging lists".
- **Find the Duplicate Number**: the worked example.

Not on the list: **Middle of the Linked List** (876), **Linked List Cycle II** (142, the template) and **Happy Number** (202).
