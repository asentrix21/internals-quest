import type { Question } from '../../types.ts'

// Quiz questions for ds-heaps, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'ds-top-k': [
    {
      q: 'A class receives `add(score)` calls forever, and after each one must return the 3rd highest score so far. Best approach?',
      options: [
        'A min-heap capped at 3; return `peek()` after each add',
        'A max-heap of every score; poll three times per add',
        'Re-sort an `ArrayList` of every score on each add',
        'A `HashMap` of score → count',
      ],
      answer: 0,
      explain: 'The min-heap’s root is the smallest of the top 3, which is exactly the 3rd highest. Each add is O(log 3).',
    },
    {
      q: 'Return the 10 words that appear most often in a 50 GB log. Which plan fits best?',
      options: [
        'Count words in a map, then keep a min-heap of size 10 ordered by count',
        'Sort all words alphabetically and take the first 10',
        'Push every word into a max-heap and poll 10 times',
        'Binary search the log for each word',
      ],
      answer: 0,
      explain: 'Counting gives frequencies; the size-10 heap selects the top ones in O(u log 10) for u distinct words. A max-heap of every word costs far more memory.',
    },
    {
      q: 'Given a million `[x, y]` points, return the 5 nearest to a warehouse. Which heap?',
      options: [
        'A max-heap by distance, capped at 5',
        'A min-heap by distance, capped at 5',
        'A min-heap by x coordinate, capped at 5',
        'A max-heap by y coordinate, capped at 5',
      ],
      answer: 0,
      explain: 'Nearest means k smallest distances. A max-heap keeps the farthest of the five on top, ready to be evicted.',
    },
    {
      q: 'Time and space of the size-k heap approach over n items?',
      options: ['O(n log k) time, O(k) space', 'O(n log n) time, O(n) space', 'O(k log n) time, O(1) space', 'O(n) time, O(n) space'],
      answer: 0,
      explain: 'Each item costs at most one offer and one poll on a heap that never exceeds k + 1 items.',
    },
    {
      q: 'Top k frequent elements with bucket sort (buckets indexed by count) costs…',
      options: ['O(n)', 'O(n log k)', 'O(n log n)', 'O(k²)'],
      answer: 0,
      explain: 'Counts are between 1 and n, so each element drops into its bucket by index, and one pass from the top collects k.',
    },
    {
      q: 'Quickselect for the kth largest element costs…',
      options: ['O(n) on average, O(n²) in the worst case', 'O(n log n) always', 'O(log n) on average', 'O(n log k) always'],
      answer: 0,
      explain: 'Each partition step recurses into one side only. Bad pivots can still make it quadratic; random pivots make that unlikely.',
    },
    {
      q: 'What does this print?',
      code: `PriorityQueue<Integer> heap = new PriorityQueue<>();
for (int x : new int[]{5, 1, 9, 3, 7, 2}) {
    heap.offer(x);
    if (heap.size() > 3) heap.poll();
}
System.out.println(heap.peek());`,
      options: ['5', '1', '9', '7'],
      answer: 0,
      explain: 'The heap ends as {5, 7, 9}, the three largest. Its root, 5, is the 3rd largest.',
    },
    {
      q: 'What does this print?',
      code: `PriorityQueue<Integer> pq = new PriorityQueue<>((a, b) -> b - a);
for (int x : new int[]{3, 1, 4, 1, 5}) pq.offer(x);
System.out.println(pq.poll() + " " + pq.poll() + " " + pq.poll());`,
      options: ['5 4 3', '1 1 3', '3 1 4', '5 4 1'],
      answer: 0,
      explain: '`b - a` reverses the natural order, so this is a max-heap and polls come out largest first.',
    },
    {
      q: 'What does this print?',
      code: `int[] nums = {1, 1, 1, 2, 2, 3};
Map<Integer, Integer> count = new HashMap<>();
for (int x : nums) count.merge(x, 1, Integer::sum);
PriorityQueue<Integer> heap =
    new PriorityQueue<>(Comparator.comparingInt(count::get));
for (int key : count.keySet()) {
    heap.offer(key);
    if (heap.size() > 2) heap.poll();
}
System.out.println(heap.peek());`,
      options: ['2', '1', '3', '0'],
      answer: 0,
      explain: 'The heap is ordered by count and keeps the two most frequent keys, 1 (count 3) and 2 (count 2). The root is the less frequent of those: 2.',
    },
    {
      q: 'This is meant to return the 3rd largest of [5, 1, 9, 3, 7, 2], which is 5. What does it return?',
      code: `PriorityQueue<Integer> heap =
    new PriorityQueue<>(Comparator.reverseOrder());
for (int x : nums) {
    heap.offer(x);
    if (heap.size() > 3) heap.poll();
}
return heap.peek();`,
      options: ['3', '5', '9', '1'],
      answer: 0,
      explain: 'A max-heap evicts the largest value each time, so it keeps the three smallest {1, 2, 3} and returns their max, 3. k largest needs a min-heap.',
    },
    {
      q: 'What does this print?',
      code: `PriorityQueue<Integer> heap = new PriorityQueue<>((a, b) -> a - b);
heap.offer(1);
heap.offer(Integer.MIN_VALUE);
System.out.println(heap.peek());`,
      options: ['1', '-2147483648', 'It throws an `ArithmeticException`', '0'],
      answer: 0,
      explain: '`Integer.MIN_VALUE - 1` overflows to a large positive number, so the comparator claims MIN_VALUE is bigger. Use `Integer::compare`.',
    },
    {
      q: 'With k = 2 and input [5, 4, 1], this returns 1 instead of the 2nd largest, 4. What is the bug?',
      code: `PriorityQueue<Integer> heap = new PriorityQueue<>();
for (int x : nums) {
    if (heap.size() == k) heap.poll();
    heap.offer(x);
}
return heap.peek();`,
      options: [
        'It evicts before comparing, so a small new value pushes out a better one',
        'The heap should be a max-heap',
        'It should be `heap.size() > k`',
        '`peek()` should be `poll()`',
      ],
      answer: 0,
      explain: 'When 1 arrives it polls 4 first, then adds 1. Offer first and then poll if the size exceeds k, so the worst of k + 1 items leaves.',
    },
    {
      q: 'Why does “k largest” use a **min**-heap?',
      options: [
        'The root is the smallest of the kept items, which is the one to evict when a bigger item arrives',
        'Min-heaps are faster than max-heaps in Java',
        'Java’s `PriorityQueue` cannot be a max-heap',
        'So the result comes out sorted largest first',
      ],
      answer: 0,
      explain: 'You need O(log k) access to the weakest survivor. A max-heap would put the best item on top, which you never want to remove.',
    },
    {
      q: 'Quickselect is O(n) on average and the heap is O(n log k). When is the heap the better choice?',
      options: [
        'When data arrives as a stream or does not fit in memory, since the heap needs only O(k) space',
        'When k equals n',
        'When the array is already in memory and may be modified',
        'When you need the median exactly',
      ],
      answer: 0,
      explain: 'Quickselect needs the whole array to partition it in place. The heap processes one item at a time and has no O(n²) worst case.',
    },
    {
      q: 'Why does bucket sort work for top k **frequent** but not for top k **largest** in general?',
      options: [
        'Frequencies are bounded by n, so there are at most n + 1 buckets; values can be any integer',
        'Values cannot be counted',
        'Buckets only work with strings',
        'Frequencies are always distinct',
      ],
      answer: 0,
      explain: 'Indexing by value would need an array as large as the value range. Counts always fit in 1..n.',
    },
  ],
  'ds-two-heaps': [
    {
      q: 'Response times arrive one by one, and a dashboard shows the median after every new value. Best structure?',
      options: [
        'A max-heap for the lower half and a min-heap for the upper half',
        'One min-heap of all values',
        'A queue of the last 100 values',
        'A `HashMap` of value → count, scanned in key order',
      ],
      answer: 0,
      explain: 'The two roots are the values either side of the middle, so the median is O(1) and each insert is O(log n).',
    },
    {
      q: 'Same running median, but every value is a whole number from 0 to 100. What is the simplest efficient structure?',
      options: [
        'An array of 101 counts, scanned to the middle',
        'Two heaps',
        'A balanced BST',
        'A sorted `LinkedList`',
      ],
      answer: 0,
      explain: 'With a tiny value range, insert is O(1) and the median is at most 101 steps. Two heaps work but are more than you need.',
    },
    {
      q: 'You have capital `w` and a list of projects, each with a required capital and a profit. Repeatedly pick the most profitable project you can afford. Which structure fits?',
      options: [
        'A min-heap of projects by required capital feeding a max-heap of affordable projects by profit',
        'One max-heap by profit only',
        'Sort by profit and take the first k',
        'A stack of projects',
      ],
      answer: 0,
      explain: 'As capital grows, newly affordable projects move from the capital heap into the profit heap. Profit alone ignores what you can afford.',
    },
    {
      q: 'In the two-heap median finder, what do `addNum` and `findMedian` cost?',
      options: ['O(log n) and O(1)', 'O(1) and O(log n)', 'O(n) and O(1)', 'O(log n) and O(log n)'],
      answer: 0,
      explain: 'An insert does up to three heap operations. The median only peeks at the roots.',
    },
    {
      q: 'Instead of heaps, you keep a sorted `ArrayList` and find each insert position with binary search. What does one insert cost?',
      options: ['O(n)', 'O(log n)', 'O(1)', 'O(n log n)'],
      answer: 0,
      explain: 'Finding the position is O(log n), but `add(index, x)` shifts every later element one slot to the right.',
    },
    {
      q: 'Space used by the two-heap median finder after n inserts?',
      options: ['O(n)', 'O(1)', 'O(log n)', 'O(√n)'],
      answer: 0,
      explain: 'Every value is kept, because any of them can become the median later.',
    },
    {
      q: 'Using the lesson’s `MedianFinder`, what does this print?',
      code: `MedianFinder m = new MedianFinder();
for (int x : new int[]{5, 15, 1, 3}) m.addNum(x);
System.out.println(m.findMedian());`,
      options: ['4.0', '5.0', '3.0', '8.0'],
      answer: 0,
      explain: 'Sorted, the values are 1, 3, 5, 15. The two middle values are 3 and 5, so the median is 4.0.',
    },
    {
      q: 'Using the lesson’s `addNum`, after adding 7 numbers, what are `low.size()` and `high.size()`?',
      options: ['4 and 3', '3 and 4', '7 and 0', '3 and 3'],
      answer: 0,
      explain: 'The rebalance step lets `low` be equal to `high` or exactly one larger. With an odd count it holds the extra one.',
    },
    {
      q: 'Using the lesson’s `addNum`, what does this print?',
      code: `for (int x : new int[]{2, 7, 4}) m.addNum(x);
System.out.println(m.low.peek() + " " + m.high.peek());`,
      options: ['4 7', '2 4', '7 4', '4 2'],
      answer: 0,
      explain: 'Sorted: 2, 4, 7. `low` holds {2, 4} and its max is 4; `high` holds {7}. The median is `low.peek()` = 4.',
    },
    {
      q: 'After `addNum(1)` and `addNum(2)`, this `findMedian` returns 1.0 instead of 1.5. Why?',
      code: `public double findMedian() {
    if (low.size() > high.size()) return low.peek();
    return (low.peek() + high.peek()) / 2;
}`,
      options: [
        'Integer division: `3 / 2` is 1 before it is widened to `double`',
        '`low.peek()` returns the wrong value',
        'The size check is reversed',
        '`peek()` should be `poll()`',
      ],
      answer: 0,
      explain: 'Both operands are `int`, so the division truncates. Divide by `2.0`, and widen to `long` first if the values can be large.',
    },
    {
      q: 'Both heaps were created with `new PriorityQueue<>()`. After adding 1, 2, 3 with the lesson’s `addNum`, what does `findMedian()` return?',
      options: ['1.0', '2.0', '3.0', '1.5'],
      answer: 0,
      explain: '`low` is a min-heap by mistake, so its root is the smallest of the lower half, not the largest. The median should be 2.0.',
    },
    {
      q: 'This `addNum` never rebalances. After adding 1, 2, 3, 4, 5 the lesson’s `findMedian` returns 1.5 instead of 3. Why?',
      code: `public void addNum(int num) {
    if (low.isEmpty() || num <= low.peek()) low.offer(num);
    else high.offer(num);
}`,
      options: [
        'Every value after 1 goes into `high`, so the halves are no longer halves',
        'The comparison should be `>=`',
        '`low` should be a min-heap',
        'It should check `high.isEmpty()` first',
      ],
      answer: 0,
      explain: 'The order invariant holds, but the size invariant breaks: `low` = {1}, `high` = {2, 3, 4, 5}. Move a root across whenever the sizes differ by more than one.',
    },
    {
      q: 'Why does `addNum` push into `low` and then move `low.poll()` into `high`, instead of comparing `x` with the roots?',
      options: [
        'The round trip sends the largest of the lower half up, so the order invariant holds without any branching',
        'Because `high` must always be bigger',
        'It is faster than one comparison',
        'Because `PriorityQueue` cannot peek',
      ],
      answer: 0,
      explain: 'Whatever `x` is, after the round trip everything in `low` is ≤ everything in `high`. The final step then fixes the sizes.',
    },
    {
      q: 'With an odd number of values, why can `findMedian` return `low.peek()` directly?',
      options: [
        'The rebalance rule gives `low` the extra element, so its maximum is the middle value',
        'Because `low.peek()` is always the median, even for even counts',
        'Because `high` is empty for odd counts',
        'Because the smallest value is always the median',
      ],
      answer: 0,
      explain: '`low` holds (n + 1) / 2 values, all ≤ the rest, so its largest is the ((n + 1) / 2)th smallest: the median.',
    },
    {
      q: 'For a **sliding window** median, why is a plain pair of `PriorityQueue`s awkward?',
      options: [
        'The value leaving the window can be anywhere in a heap, and `PriorityQueue.remove(Object)` is O(n)',
        'Heaps cannot hold duplicate values',
        'Heaps cannot be resized',
        'The median changes too often',
      ],
      answer: 0,
      explain: 'Heaps only remove their root cheaply. Use lazy deletion (remove when it surfaces) or a `TreeMap` of value → count.',
    },
  ],
  'ds-merge-k': [
    {
      q: 'Each row of an n × n matrix is sorted. Find the kth smallest value overall. Which approach fits?',
      options: [
        'A min-heap seeded with the first element of each row, polled k times',
        'A max-heap of every value',
        'Sort each column',
        'BFS from the top-left corner with no heap',
      ],
      answer: 0,
      explain: 'Each row is a sorted list, so this is a k-way merge that stops after k pops.',
    },
    {
      q: 'Sort a 200 GB file on a machine with 8 GB of RAM. Which plan works?',
      options: [
        'Sort 8 GB chunks in memory, write each as a sorted run, then k-way merge the runs with a heap',
        'Load the file into an `ArrayList` and call `Collections.sort`',
        'Build a `HashMap` of every line',
        'Insert every line into a `TreeMap`',
      ],
      answer: 0,
      explain: 'This is external merge sort. Only one buffer per run and the heap of heads need to be in memory during the merge.',
    },
    {
      q: 'Find the smallest range `[a, b]` that contains at least one number from each of k sorted lists. Which idea is the core of the solution?',
      options: [
        'A min-heap of the k current heads plus a variable tracking their maximum',
        'Binary search on each list separately',
        'A stack of the largest values',
        'Sort all numbers together and take the first k',
      ],
      answer: 0,
      explain: 'The heads always cover every list; the range is `[heap min, current max]`. Advance the list holding the minimum and update the max.',
    },
    {
      q: 'Extra space of the heap-of-heads merge for k linked lists with N nodes in total (not counting the output)?',
      options: ['O(k)', 'O(N)', 'O(1)', 'O(N log k)'],
      answer: 0,
      explain: 'The heap holds at most one node per list. The output reuses the existing nodes.',
    },
    {
      q: 'You merge k lists by folding them one at a time into a growing result (`result = merge(result, lists[i])`). Each list has n nodes. Total time?',
      options: ['O(n·k²), which is O(N·k)', 'O(N log k)', 'O(N)', 'O(k log N)'],
      answer: 0,
      explain: 'The result grows to n, 2n, 3n… and each merge re-walks it: n·(1 + 2 + … + k) = O(n·k²).',
    },
    {
      q: 'Pairwise divide-and-conquer merging of k lists (N nodes in total) costs…',
      options: ['O(N log k)', 'O(N·k)', 'O(N²)', 'O(k²)'],
      answer: 0,
      explain: 'There are log k rounds, and each round passes over every node once.',
    },
    {
      q: 'What does this print?',
      code: `int[][] arrays = {{1, 4, 7}, {2, 5}, {3}};
PriorityQueue<Cursor> heap =
    new PriorityQueue<>(Comparator.comparingInt(Cursor::value));
for (int i = 0; i < arrays.length; i++)
    heap.offer(new Cursor(arrays[i][0], i, 0));
while (!heap.isEmpty()) {
    Cursor c = heap.poll();
    System.out.print(c.list() + " ");
    int next = c.index() + 1;
    if (next < arrays[c.list()].length)
        heap.offer(new Cursor(arrays[c.list()][next], c.list(), next));
}`,
      options: ['0 1 2 0 1 0', '0 0 0 1 1 2', '0 1 2 0 1 2', '2 1 0 1 0 0'],
      answer: 0,
      explain: 'The values come out 1, 2, 3, 4, 5, 7, and they live in lists 0, 1, 2, 0, 1, 0.',
    },
    {
      q: 'You merge 8 lists pairwise: 8 → 4 → 2 → 1. How many rounds of merging is that?',
      options: ['3', '7', '8', '4'],
      answer: 0,
      explain: 'log₂ 8 = 3 rounds. There are 7 two-way merges in total, but each node only takes part in 3 of them.',
    },
    {
      q: 'Arrays `{{1}, {1}, {0}}`. The comparator breaks ties by list index. In what order are the list indices polled?',
      code: `PriorityQueue<Cursor> heap = new PriorityQueue<>(
    Comparator.comparingInt(Cursor::value)
              .thenComparingInt(Cursor::list));`,
      options: ['2 0 1', '0 1 2', '2 1 0', '0 2 1'],
      answer: 0,
      explain: 'Value 0 (list 2) comes first. The two 1s tie on value, so the lower list index, 0, goes before 1.',
    },
    {
      q: 'Lists 1→4→7, 2→5 and 3. This merge returns only `1 2 3`. What is missing?',
      code: `for (ListNode head : lists) if (head != null) heap.offer(head);
ListNode dummy = new ListNode(0), tail = dummy;
while (!heap.isEmpty()) {
    ListNode node = heap.poll();
    tail.next = node;
    tail = node;
}
return dummy.next;`,
      options: [
        'Pushing `node.next` into the heap after each poll',
        'A null check on `tail`',
        'Reversing the result',
        'Seeding the heap with the tails instead of the heads',
      ],
      answer: 0,
      explain: 'Only the three original heads ever enter the heap. Each poll must refill the heap from the same list.',
    },
    {
      q: 'Some entries of `lists` are `null` (empty lists). What does this seeding loop do?',
      code: `PriorityQueue<ListNode> heap =
    new PriorityQueue<>((a, b) -> Integer.compare(a.val, b.val));
for (ListNode head : lists) heap.offer(head);`,
      options: [
        'Throws a `NullPointerException` at the first `null`',
        'Skips the nulls silently',
        'Puts the nulls at the front of the heap',
        'Puts the nulls at the back of the heap',
      ],
      answer: 0,
      explain: '`PriorityQueue` does not allow `null` elements. Guard with `if (head != null)`.',
    },
    {
      q: 'Lists 1→4→7, 2→5 and 3. This merge returns a list containing only 7. Why?',
      code: `ListNode dummy = new ListNode(0), tail = dummy;
while (!heap.isEmpty()) {
    ListNode node = heap.poll();
    tail.next = node;
    if (node.next != null) heap.offer(node.next);
}
return dummy.next;`,
      options: [
        '`tail` never moves, so each node overwrites `dummy.next` and the last one polled wins',
        'The heap is a max-heap',
        'It should return `dummy`',
        '`node.next` is pushed too early',
      ],
      answer: 0,
      explain: 'Add `tail = node;` after linking. Without it the output keeps only the final node, 7, whose `next` is null.',
    },
    {
      q: 'Why use a heap rather than scanning all k heads to find the smallest each time?',
      options: [
        'The heap finds the minimum in O(log k) instead of O(k), so the merge is O(N log k) instead of O(N·k)',
        'Scanning would give the wrong order',
        'A heap uses less memory than k pointers',
        'Scanning cannot handle empty lists',
      ],
      answer: 0,
      explain: 'Both are correct. The difference is per-element cost, which matters when k is large.',
    },
    {
      q: 'Why is pairwise divide and conquer much faster than folding lists into one growing result?',
      options: [
        'Each node takes part in about log k merges instead of up to k merges',
        'It uses a heap internally',
        'It avoids comparing values',
        'It runs the merges in parallel',
      ],
      answer: 0,
      explain: 'Folding re-walks the ever-growing result each time. Pairing keeps the merged lists balanced in size.',
    },
    {
      q: 'In external sorting, why merge all k runs in one pass with a heap instead of merging them two at a time?',
      options: [
        'Each pass reads and writes all the data from disk; one k-way pass beats log₂ k two-way passes',
        'Two-way merging cannot handle files',
        'The heap removes duplicate lines',
        'Two-way merging needs more CPU but less disk',
      ],
      answer: 0,
      explain: 'Disk I/O dominates. Fewer full passes over the data is the whole game.',
    },
  ],
}
