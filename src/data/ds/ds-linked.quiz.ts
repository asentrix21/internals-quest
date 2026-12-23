import type { Question } from '../../types.ts'

// Quiz questions for ds-linked, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'ds-ll-reversal': [
    {
      q: 'Check whether a singly linked list is a palindrome using O(1) extra space. Which plan fits?',
      options: ['Find the middle, reverse the second half, compare the halves', 'Copy the values into an array and compare from both ends', 'Push every value on a stack, then compare while popping', 'Sort the list and compare it with the original'],
      answer: 0,
      explain: 'The array and stack plans work but use O(n) space. Reversing the second half in place keeps it O(1).',
    },
    {
      q: 'Reverse only the nodes from position `left` to `right` (1-based). `left` can be 1. What setup keeps the code free of special cases?',
      options: ['A dummy node before the head, then walk to the node before `left`', 'Reverse the whole list, then reverse the outer parts back', 'Copy the sublist values into an array and write them back reversed', 'Recurse from the tail end of the list'],
      answer: 0,
      explain: 'With a dummy, the node before `left` always exists, even when `left == 1`. The array copy works but swaps values instead of nodes and uses O(n) space.',
    },
    {
      q: '"Swap every two adjacent nodes" (`1→2→3→4` becomes `2→1→4→3`). Which technique is this?',
      options: ['Reverse in k-groups with k = 2', 'Fast and slow pointers', 'Merge two sorted lists', 'Reverse the whole list, then reverse each half'],
      answer: 0,
      explain: 'Swapping pairs is reversing groups of two. The same dummy-and-reconnect code works for any k.',
    },
    {
      q: 'Time and extra space of the iterative `prev / curr / next` reversal?',
      options: ['O(n) time, O(1) space', 'O(n) time, O(n) space', 'O(n log n) time, O(1) space', 'O(n²) time, O(1) space'],
      answer: 0,
      explain: 'One pass over the list with three references, no matter how long it is.',
    },
    {
      q: 'Extra space of the recursive reversal on a list of n nodes?',
      options: ['O(n), one stack frame per node', 'O(1), recursion is free', 'O(log n)', 'O(n²)'],
      answer: 0,
      explain: 'It recurses to the last node before unwinding, so n frames are on the stack at once.',
    },
    {
      q: 'Time of the iterative "reverse in k-groups" for a list of n nodes?',
      options: ['O(n)', 'O(n · k)', 'O(n log k)', 'O(n² / k)'],
      answer: 0,
      explain: 'Each node is visited a constant number of times: once while counting k nodes ahead, once while being flipped.',
    },
    {
      q: 'The list is `1 → 2 → 3 → 4`. What does this print?',
      code: `ListNode prev = null, curr = head;
for (int i = 0; i < 2; i++) {
    ListNode next = curr.next;
    curr.next = prev;
    prev = curr;
    curr = next;
}
System.out.println(prev.val + " " + prev.next.val + " " + curr.val);`,
      options: ['2 1 3', '1 2 3', '2 3 1', '3 2 4'],
      answer: 0,
      explain: 'After two steps, `prev` heads the reversed part `2 → 1 → null` and `curr` is the first unreversed node, 3.',
    },
    {
      q: 'What list does `f(1 → 2 → 3 → 4 → 5)` return?',
      code: `ListNode f(ListNode head) {
    if (head == null || head.next == null) return head;
    ListNode second = head.next;
    head.next = f(second.next);
    second.next = head;
    return second;
}`,
      options: ['2 1 4 3 5', '5 4 3 2 1', '2 1 3 4 5', '1 3 5 2 4'],
      answer: 0,
      explain: 'It swaps the first pair, then recurses on the rest. The last node has no partner, so 5 stays at the end.',
    },
    {
      q: 'What list does `reverseBetween(1 → 2 → 3 → 4 → 5, 2, 4)` return?',
      code: `ListNode reverseBetween(ListNode head, int left, int right) {
    ListNode dummy = new ListNode(0, head), pre = dummy;
    for (int i = 1; i < left; i++) pre = pre.next;
    ListNode curr = pre.next;
    for (int i = 0; i < right - left; i++) {
        ListNode move = curr.next;
        curr.next = move.next;
        move.next = pre.next;
        pre.next = move;
    }
    return dummy.next;
}`,
      options: ['1 4 3 2 5', '1 2 4 3 5', '4 3 2 1 5', '1 3 2 4 5'],
      answer: 0,
      explain: '`pre` stops at 1 and `curr` is 2. Each step moves the node after 2 to the front of the sublist: `1 3 2 4 5`, then `1 4 3 2 5`.',
    },
    {
      q: 'This reversal returns `null` for every non-empty list. What is wrong?',
      code: `ListNode reverse(ListNode head) {
    ListNode prev = null, curr = head;
    while (curr != null) {
        ListNode next = curr.next;
        curr.next = prev;
        prev = curr;
        curr = next;
    }
    return curr;
}`,
      options: ['It returns `curr`, which is always `null` after the loop; return `prev`', '`prev` should start at `head`', 'The loop condition should be `curr.next != null`', '`next` must be saved after `curr.next = prev`'],
      answer: 0,
      explain: 'The loop only ends when `curr` is `null`. The new head is the last node flipped, which `prev` points to.',
    },
    {
      q: 'What does `reverse(1 → 2 → 3)` return with this code?',
      code: `ListNode reverse(ListNode head) {
    ListNode prev = null, curr = head;
    while (curr != null) {
        curr.next = prev;
        prev = curr;
        curr = curr.next;
    }
    return prev;
}`,
      options: ['A list with only `1`', '3 → 2 → 1', '1 → 2 → 3', 'It loops forever'],
      answer: 0,
      explain: '`curr.next` was overwritten with `prev` (null) before it was read, so `curr` becomes `null` after one step. Save `next` first.',
    },
    {
      q: 'This recursive reversal is missing one line. What happens with `1 → 2 → 3`?',
      code: `ListNode reverse(ListNode head) {
    if (head == null || head.next == null) return head;
    ListNode newHead = reverse(head.next);
    head.next.next = head;
    return newHead;
}`,
      options: ['The result starts `3 → 2 → 1` but 1 still points to 2, so the list ends in a cycle', 'It returns `1 → 2 → 3` unchanged', 'It returns only `3`', 'It throws `NullPointerException`'],
      answer: 0,
      explain: 'Without `head.next = null`, the old head keeps its pointer to the old second node, which now points back to it: `1 ⇄ 2`.',
    },
    {
      q: 'Why do reversal solutions start with `ListNode dummy = new ListNode(0, head)`?',
      options: ['The head may change; the dummy gives it a predecessor, and `dummy.next` is always the real head', 'Java cannot reassign a method parameter', 'It makes reversal O(1)', 'It stops the list from being garbage collected'],
      answer: 0,
      explain: 'Without it, reversing a range that starts at the head needs a separate branch to return the new head.',
    },
    {
      q: 'Your recursive reversal passes all tests, but production lists have 200,000 nodes. What is the risk?',
      options: ['`StackOverflowError`: one stack frame per node exceeds the default JVM stack', 'Recursion is O(n²) on long lists', 'The garbage collector frees nodes mid-recursion', 'Integer overflow in the node count'],
      answer: 0,
      explain: 'Java does not eliminate tail calls, and this recursion is not a tail call anyway. Use the iterative loop for unbounded input.',
    },
    {
      q: 'In "reverse nodes in k-groups", why count k nodes ahead **before** reversing a group?',
      options: ['A final group with fewer than k nodes must stay as it is', 'Counting first makes the reversal O(1)', 'To find the middle of the list', 'Because reversal needs to know the list length'],
      answer: 0,
      explain: 'If you reverse first and then discover the group was short, you would have to reverse it back.',
    },
  ],
  'ds-fast-slow': [
    {
      q: 'Return the middle node of a singly linked list in one pass. Which technique fits?',
      options: ['Fast and slow pointers', 'Reverse the list and walk half of it', 'Binary search on the list', 'A dummy head and a merge'],
      answer: 0,
      explain: 'When `fast` (two steps) reaches the end, `slow` (one step) is in the middle. Counting first takes two passes.',
    },
    {
      q: 'Repeatedly replace a number with the sum of the squares of its digits. Decide whether you eventually reach 1 or loop forever, using O(1) memory. Which fits?',
      options: ['Floyd’s cycle detection on the sequence of numbers', 'Binary search on the answer', 'Sorting the digits at each step', 'A sliding window over the digits'],
      answer: 0,
      explain: 'Each number determines the next, so the sequence is an implicit linked list. A `HashSet` of seen numbers works too, but uses O(n) memory.',
    },
    {
      q: 'An array of n + 1 integers has values in `1..n` and one repeated value. Find it without modifying the array and with O(1) extra space. Which fits?',
      options: ['Treat `i → nums[i]` as a linked list and find the cycle entry with Floyd', 'Sort the array and compare neighbours', 'Put the values in a `HashSet`', 'Negate `nums[abs(x)]` to mark visited values'],
      answer: 0,
      explain: 'Sorting and negation modify the array; the set uses O(n) space. Floyd meets both constraints.',
    },
    {
      q: 'Time and extra space of Floyd’s cycle detection on a list of n nodes?',
      options: ['O(n) time, O(1) space', 'O(n) time, O(n) space', 'O(n²) time, O(1) space', 'O(n log n) time, O(1) space'],
      answer: 0,
      explain: '`slow` takes at most n steps before the meeting, and only two references are stored.',
    },
    {
      q: 'You detect a cycle by storing every visited node in a `HashSet<ListNode>`. Extra space?',
      options: ['O(n)', 'O(1)', 'O(log n)', 'O(√n)'],
      answer: 0,
      explain: 'Every node may be stored before the repeat is found. That is the cost Floyd avoids.',
    },
    {
      q: 'Once both pointers are inside a cycle of length c, at most how many more steps until `fast` meets `slow`?',
      options: ['Fewer than c', 'Exactly 2c', 'About c²', 'It depends on the list length outside the cycle'],
      answer: 0,
      explain: 'The gap between them is less than c and shrinks by exactly one each step.',
    },
    {
      q: 'The list is `1 → 2 → 3 → 4 → 5 → 6`. What does this print?',
      code: `ListNode slow = head, fast = head;
while (fast != null && fast.next != null) {
    slow = slow.next;
    fast = fast.next.next;
}
System.out.println(slow.val);`,
      options: ['4', '3', '5', '6'],
      answer: 0,
      explain: 'This loop condition returns the **second** middle on even lengths. `fast` visits 1, 3, 5, then null; `slow` visits 1, 2, 3, 4.',
    },
    {
      q: 'The list is `1 → 2 → 3 → 4 → 5 → 6`. What does this print?',
      code: `ListNode slow = head, fast = head;
while (fast.next != null && fast.next.next != null) {
    slow = slow.next;
    fast = fast.next.next;
}
System.out.println(slow.val);`,
      options: ['3', '4', '2', '5'],
      answer: 0,
      explain: 'This condition stops one step earlier, at the **first** middle. That is the split point Reorder List and merge sort want.',
    },
    {
      q: 'For `nums = {1, 3, 4, 2, 2}`, what does this print (the meeting point of phase 1)?',
      code: `int slow = nums[0], fast = nums[0];
do {
    slow = nums[slow];
    fast = nums[nums[fast]];
} while (slow != fast);
System.out.println(slow);`,
      options: ['2', '4', '3', '1'],
      answer: 0,
      explain: 'The walk is 1 → 3 → 2 → 4 → 2 … After one step `slow` is 3 and `fast` is 2; after two, both are 2. Here the meeting point happens to be the entry, but in general it is not, which is why phase 2 exists.',
    },
    {
      q: 'This middle-finder throws `NullPointerException` on some lists. Which ones?',
      code: `ListNode middle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast.next != null && fast != null) {
        slow = slow.next;
        fast = fast.next.next;
    }
    return slow;
}`,
      options: ['Non-empty lists with an even number of nodes', 'Lists with an odd number of nodes', 'Lists with exactly one node', 'Lists that contain a cycle'],
      answer: 0,
      explain: 'On even lengths `fast` becomes `null`, and `fast.next` is evaluated before the `fast != null` check. Swap the two conditions.',
    },
    {
      q: 'Which call crashes this "remove n-th from end" code?',
      code: `ListNode removeNthFromEnd(ListNode head, int n) {
    ListNode fast = head, slow = head;
    for (int i = 0; i < n; i++) fast = fast.next;
    while (fast.next != null) {
        fast = fast.next;
        slow = slow.next;
    }
    slow.next = slow.next.next;
    return head;
}`,
      options: ['`removeNthFromEnd(1 → 2 → 3, 3)`', '`removeNthFromEnd(1 → 2 → 3, 1)`', '`removeNthFromEnd(1 → 2 → 3, 2)`', '`removeNthFromEnd(1 → 2, 1)`'],
      answer: 0,
      explain: 'Removing the head (n equals the length) moves `fast` to `null`, so `fast.next` throws. Start both at a dummy and move `fast` n + 1 steps.',
    },
    {
      q: 'Phase 2 of this cycle-start code is wrong. What happens?',
      code: `// slow and fast have just met inside the cycle
ListNode p = head;
while (p != fast) {
    p = p.next;
    fast = fast.next.next;
}
return p;`,
      options: ['`fast` still moves two steps, so the pointers meet somewhere in the cycle, often not at its start', 'It always returns the phase-1 meeting point', 'It throws `NullPointerException`, because `fast.next` is null inside a cycle', 'It returns the correct start, only more slowly'],
      answer: 0,
      explain: 'The `a = k·c - b` argument needs both pointers to walk the same distance. With 1 → 2 → 3 → 4 → 5 and 5 linking back to 3, this returns 4 instead of 3. Both must move exactly one step.',
    },
    {
      q: 'Why does resetting one pointer to the head and moving both one step at a time find the cycle start?',
      options: ['The head-to-start distance `a` equals a whole number of laps minus the start-to-meeting distance `b`', 'The meeting point is always the cycle start', 'The cycle start is always the middle of the list', 'Because `fast` has walked exactly one full lap'],
      answer: 0,
      explain: 'From `2(a + b) = a + b + k·c` you get `a = k·c - b`. Walking `a` steps from the meeting point lands on the start, as does walking `a` from the head.',
    },
    {
      q: 'Why does `fast` move two steps rather than three?',
      options: ['A relative speed of one means the gap shrinks by exactly one per step, so `fast` can never jump over `slow`', 'Three steps would be O(n²)', 'Two is the only speed that finds the middle and the cycle', 'Three steps would make the code throw on odd lengths'],
      answer: 0,
      explain: 'With speed three the gap shrinks by two; in an even-length cycle with an odd gap the pointers keep skipping past each other.',
    },
    {
      q: 'In Find the Duplicate Number, why start both pointers from index 0?',
      options: ['No value is 0, so index 0 has no incoming arrow and the walk enters the cycle rather than starting inside it', 'Index 0 always holds the duplicate', 'Java arrays must be read from index 0 first', 'Starting anywhere else makes it O(n²)'],
      answer: 0,
      explain: 'If you started inside the cycle, the meeting logic would find that start node instead of the true entry, which is the duplicate.',
    },
  ],
  'ds-ll-merge': [
    {
      q: 'Merge k sorted linked lists with N nodes in total into one sorted list. Which approach is O(N log k)?',
      options: ['A min-heap holding the current front node of each list', 'Merge them one after another into a growing result', 'Copy all values into an array, sort, and rebuild', 'Compare all k fronts with a linear scan for every node'],
      answer: 0,
      explain: 'The heap has at most k nodes, so each of the N polls and offers costs O(log k). Sequential merging and linear scans are O(N·k); sorting is O(N log N).',
    },
    {
      q: 'Sort a singly linked list in O(n log n) **worst-case** time. Which approach fits best?',
      options: ['Merge sort: split at the middle, sort both halves, merge', 'Quicksort with a random pivot node', 'Binary insertion sort', 'Heapsort in place'],
      answer: 0,
      explain: 'Splitting uses fast/slow pointers and merging only relinks nodes. Quicksort is O(n²) in the worst case; heapsort and binary insertion need random access.',
    },
    {
      q: 'Two non-empty lists hold the digits of two numbers in **reverse** order (`2 → 4 → 3` is 342). Return their sum as a list. Which approach fits?',
      options: ['Walk both lists together, add digit by digit with a carry, build the result with a dummy tail', 'Convert both lists to `long`, add, and convert back', 'Reverse both lists first, then add', 'Merge the two lists as if they were sorted'],
      answer: 0,
      explain: 'Reverse order means the ones digit comes first, which is exactly where addition starts. Converting to `long` overflows for long lists.',
    },
    {
      q: 'Time and extra space of the iterative `mergeTwoLists` for lists of length m and n?',
      options: ['O(m + n) time, O(1) space', 'O(m + n) time, O(m + n) space', 'O(m · n) time, O(1) space', 'O((m + n) log(m + n)) time, O(1) space'],
      answer: 0,
      explain: 'Every node is appended once, and only existing `next` pointers change. No new nodes besides the dummy.',
    },
    {
      q: 'You merge k lists by merging list 1 with list 2, then the result with list 3, and so on. Each list has N / k nodes. Total time?',
      options: ['O(N · k)', 'O(N log k)', 'O(N)', 'O(k log N)'],
      answer: 0,
      explain: 'The growing result is re-walked on every merge: N/k + 2N/k + … + N ≈ N·k / 2.',
    },
    {
      q: 'Merging k lists (N nodes total) with a min-heap of their front nodes. Extra space?',
      options: ['O(k) for the heap', 'O(N) for the heap', 'O(1)', 'O(N log k)'],
      answer: 0,
      explain: 'Each list has at most one node in the heap at a time. The output reuses the input nodes.',
    },
    {
      q: 'What does `addTwoNumbers(9 → 9, 1)` return?',
      code: `ListNode addTwoNumbers(ListNode l1, ListNode l2) {
    ListNode dummy = new ListNode(0), tail = dummy;
    int carry = 0;
    while (l1 != null || l2 != null || carry != 0) {
        int sum = carry;
        if (l1 != null) { sum += l1.val; l1 = l1.next; }
        if (l2 != null) { sum += l2.val; l2 = l2.next; }
        carry = sum / 10;
        tail.next = new ListNode(sum % 10);
        tail = tail.next;
    }
    return dummy.next;
}`,
      options: ['0 → 0 → 1', '1 → 0 → 0', '0 → 0', '10 → 9'],
      answer: 0,
      explain: '99 + 1 = 100, stored in reverse as 0 → 0 → 1. The final 1 exists only because the loop also runs while `carry != 0`.',
    },
    {
      q: '`first` is `1 → 2 → 3` and `second` is `5 → 4`. What does this print?',
      code: `ListNode head = first;
while (second != null) {
    ListNode n1 = first.next, n2 = second.next;
    first.next = second;
    second.next = n1;
    first = n1;
    second = n2;
}
for (ListNode p = head; p != null; p = p.next) System.out.print(p.val + " ");`,
      options: ['1 5 2 4 3', '1 2 3 5 4', '5 1 4 2 3', '1 5 2 4'],
      answer: 0,
      explain: 'It alternates one node from each list. The first list is one longer, so its last node (3) stays at the end.',
    },
    {
      q: '`a` is `1 → 3` and `b` is `2 → 4`. After `ListNode m = mergeTwoLists(a, b);` (the lesson’s version), what does printing from `b` show?',
      code: `ListNode m = mergeTwoLists(a, b);
for (ListNode p = b; p != null; p = p.next) System.out.print(p.val + " ");`,
      options: ['2 3 4', '2 4', '1 2 3 4', '2'],
      answer: 0,
      explain: 'Merging rewires the original nodes. Node 2 now points to node 3, which points to node 4, so `b` sees the tail of the merged list.',
    },
    {
      q: 'What does this merge return for `a = 1 → 2 → 3`, `b = 4`?',
      code: `ListNode merge(ListNode a, ListNode b) {
    ListNode dummy = new ListNode(0), tail = dummy;
    while (a != null && b != null) {
        if (a.val <= b.val) { tail.next = a; a = a.next; }
        else { tail.next = b; b = b.next; }
        tail = tail.next;
    }
    return dummy.next;
}`,
      options: ['1 → 2 → 3', '1 → 2 → 3 → 4', '4 → 1 → 2 → 3', '1'],
      answer: 0,
      explain: 'The loop ends when `a` runs out, but 4 is never attached. Add `tail.next = (a != null) ? a : b;` after the loop.',
    },
    {
      q: 'This Add Two Numbers gives a wrong answer for `5 + 5`. What does it return, and why?',
      code: `ListNode add(ListNode l1, ListNode l2) {
    ListNode dummy = new ListNode(0), tail = dummy;
    int carry = 0;
    while (l1 != null || l2 != null) {
        int sum = carry;
        if (l1 != null) { sum += l1.val; l1 = l1.next; }
        if (l2 != null) { sum += l2.val; l2 = l2.next; }
        carry = sum / 10;
        tail = tail.next = new ListNode(sum % 10);
    }
    return dummy.next;
}`,
      options: ['`0`: the final carry is dropped because the loop ignores `carry`', '`10`: the digit is never reduced with `% 10`', '`1 → 0`: the digits come out in the wrong order', 'It throws `NullPointerException` at `tail.next`'],
      answer: 0,
      explain: 'After both lists end, `carry` is 1 but the loop stops. Add `|| carry != 0` to the condition.',
    },
    {
      q: 'This Reorder List finds the middle, reverses the second half and interleaves, but never runs `slow.next = null`. What goes wrong?',
      options: ['The first half still points into the second half, so the result contains a cycle', 'The reversal throws `NullPointerException`', 'The list comes back unchanged', 'Only the first half is returned'],
      answer: 0,
      explain: 'The old middle node keeps its link to what is now the tail of the reversed half. After interleaving, that link points back into the list.',
    },
    {
      q: 'Why do merge solutions start with `ListNode dummy = new ListNode(0)`?',
      options: ['So appending the first node works like every other append, with no "is the result empty?" branch', 'To store the length of the merged list', 'Because `PriorityQueue` needs a sentinel', 'To make the merge stable'],
      answer: 0,
      explain: '`tail` always has a node to attach to. The real head is `dummy.next` at the end.',
    },
    {
      q: 'In `mergeTwoLists`, why take from list `a` when `a.val == b.val` (`<=` rather than `<`)?',
      options: ['It keeps the merge stable, which is what makes linked-list merge sort stable', 'It avoids a `NullPointerException`', 'It is required to make the merge O(m + n)', 'Taking from `b` would lose nodes'],
      answer: 0,
      explain: 'Both versions produce sorted output. Only `<=` preserves the original order of equal elements when `a` holds the earlier ones.',
    },
    {
      q: 'Besides a heap, how else can you merge k sorted lists in O(N log k)?',
      options: ['Merge them in pairs, round after round, halving the number of lists each time', 'Merge them one after another into a single result', 'Concatenate them and run insertion sort', 'Use binary search to insert each node into the result'],
      answer: 0,
      explain: 'There are log k rounds and each round touches all N nodes once, so O(N log k) without a heap.',
    },
  ],
}
