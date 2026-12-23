import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'ds-ll-reversal',
    track: 'ds',
    module: 'ds-linked',
    title: 'Reversal',
    blurb: 'Flip a whole list, a sublist or k nodes at a time',
    lesson: [
      'Walk once with `prev`, `curr` and a saved `next`: save, flip `curr.next = prev`, advance both.',
      '- Return `prev` at the end; `curr` is `null` by then.',
      '- Recursive version: reverse the rest, then `head.next.next = head; head.next = null;`. O(n) stack.',
      '- **Dummy head**: `new ListNode(0, head)` gives the head a predecessor, so changing the head needs no special case.',
      '- Sublist and k-group reversal: find the node before the group, reverse inside, reconnect both ends.',
    ],
    quizSize: 5,
  },
  {
    id: 'ds-fast-slow',
    track: 'ds',
    module: 'ds-linked',
    title: 'Fast & slow pointers',
    blurb: 'Find cycles, middles and the n-th from the end in O(1) space',
    lesson: [
      '`slow` moves one node, `fast` moves two. In a cycle `fast` gains one node per step, so they must meet.',
      '- **Cycle start**: after they meet, reset one pointer to the head and move both one step; they meet at the start (`a = k·c - b`).',
      '- **Middle**: when `fast` hits the end, `slow` is halfway. `while (fast != null && fast.next != null)` gives the second middle.',
      '- **N-th from end**: same speed, fixed gap. Move `fast` n ahead, then both until `fast` ends. Use a dummy.',
      '- Arrays where each value is a valid index form an implicit list: Find the Duplicate Number is cycle detection.',
    ],
    quizSize: 5,
  },
  {
    id: 'ds-ll-merge',
    track: 'ds',
    module: 'ds-linked',
    title: 'Merging lists',
    blurb: 'Merge, interleave and add lists with a dummy tail',
    lesson: [
      'Merge two sorted lists by taking the smaller front node each time; attach the leftover in one step at the end.',
      '- `dummy` + `tail`: append with `tail.next = node; tail = node;`, return `dummy.next`. No head special case.',
      '- Merging relinks nodes, so it costs O(m + n) time and O(1) extra space.',
      '- **Reorder List** = middle (fast/slow) + reverse second half + alternate merge. Cut the halves apart.',
      '- **Add Two Numbers**: walk both, keep a carry, loop while `l1 != null || l2 != null || carry != 0`.',
      '- Merge k lists: a min-heap of the k fronts gives O(N log k).',
    ],
    quizSize: 5,
  },
]
