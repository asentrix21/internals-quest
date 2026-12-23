import type { Question } from '../../types.ts'

// Quiz questions for ds-stack, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'ds-stack-basics': [
    {
      q: 'Simplify a Unix path such as `/a/./b/../../c/` to `/c`. Which structure fits best?',
      options: [
        'A stack of directory names: push a name, pop on `..`, ignore `.`',
        'A min-heap of names',
        'Two pointers from both ends of the string',
        'A prefix-sum array of slashes',
      ],
      answer: 0,
      explain: '`..` undoes the most recent directory, which is a pop. What is left on the stack, bottom to top, is the path.',
    },
    {
      q: 'Evaluate the postfix expression `3 4 + 2 *`. Which structure fits?',
      options: ['A stack of operands', 'A queue of operators', 'A `HashMap` from operator to value', 'A sorted array'],
      answer: 0,
      explain: 'Each operator applies to the two most recent operands and its result becomes a new operand: push, pop, pop, push.',
    },
    {
      q: 'Repeatedly remove adjacent equal letters until none remain (“abbaca” → “ca”). Which approach is O(n)?',
      options: [
        'A stack of characters: pop when the next character equals the top, else push',
        'Rescan the string from the start after each removal',
        'Sort the characters and remove pairs',
        'A sliding window of size 2',
      ],
      answer: 0,
      explain: 'Removing a pair can make new neighbours adjacent; the stack top is always the character that would now touch the next one.',
    },
    {
      q: 'Valid Parentheses on a string of length n uses…',
      options: ['O(n) time and O(n) space', 'O(n) time and O(1) space', 'O(n^2) time and O(n) space', 'O(n log n) time and O(n) space'],
      answer: 0,
      explain: 'One push or pop per character. With three bracket types you need the stack; an input of all opening brackets fills it to n.',
    },
    {
      q: 'In a Min Stack that pushes `{value, minSoFar}` pairs, what does `getMin()` cost?',
      options: ['O(1)', 'O(n)', 'O(log n)', 'O(1) amortised, O(n) worst case'],
      answer: 0,
      explain: 'The top pair already holds the minimum of everything beneath it, so it is a single `peek`.',
    },
    {
      q: 'A queue built from two stacks moves all of `in` into `out` only when `out` is empty. The cost per dequeue is…',
      options: ['O(1) amortised', 'O(n) every time', 'O(log n)', 'O(1) worst case'],
      answer: 0,
      explain: 'Each element is pushed and popped at most twice in total. A single dequeue can be O(n), but spread over all operations it is O(1).',
    },
    {
      q: 'What does `evalRPN` return for `["5", "1", "2", "+", "4", "*", "+", "3", "-"]`?',
      options: ['14', '12', '20', '6'],
      answer: 0,
      explain: '1 + 2 = 3, 3 × 4 = 12, 5 + 12 = 17, 17 - 3 = 14.',
    },
    {
      q: 'What does this print?',
      code: `Deque<Integer> st = new ArrayDeque<>();
st.push(1);
st.push(2);
st.push(3);
st.pop();
st.push(4);
System.out.println(st.peek() + " " + st);`,
      options: ['4 [4, 2, 1]', '4 [1, 2, 4]', '1 [4, 2, 1]', '3 [3, 2, 1]'],
      answer: 0,
      explain: '`push` adds at the head and `pop` removes from it, so 3 is gone and 4 is on top. An `ArrayDeque` prints head first.',
    },
    {
      q: 'What does this print?',
      code: `Stack<Integer> s = new Stack<>();
s.push(1);
s.push(2);
s.push(3);
System.out.println(s + " " + s.get(0));`,
      options: ['[1, 2, 3] 1', '[3, 2, 1] 3', '[1, 2, 3] 3', '[3, 2, 1] 1'],
      answer: 0,
      explain: '`Stack` is a `Vector`: it prints bottom to top, and `get(0)` reads the bottom. That index access is one reason to avoid it.',
    },
    {
      q: 'This bracket checker returns the wrong answer for one of these inputs. Which?',
      code: `static boolean valid(String s) {
    Deque<Character> st = new ArrayDeque<>();
    for (char c : s.toCharArray()) {
        if (c == '(' || c == '[' || c == '{') st.push(c);
        else {
            if (st.isEmpty()) return false;
            char o = st.pop();
            if ((c == ')' && o != '(') || (c == ']' && o != '[') || (c == '}' && o != '{')) return false;
        }
    }
    return true;
}`,
      options: ['"(("', '"())"', '"(]"', '"()[]"'],
      answer: 0,
      explain: 'Nothing ever fails a match for “((”, and the method returns true without checking that the stack is empty. It should `return st.isEmpty()`.',
    },
    {
      q: 'This RPN operator branch returns -2 for `["4", "2", "-"]`. What is wrong?',
      code: `int a = stack.pop();
int b = stack.pop();
stack.push(a - b);`,
      options: [
        'The first pop is the right operand, so it computes 2 - 4; pop into b first, then a',
        'It should use `peek` instead of `pop`',
        '`-` must be handled with `Math.subtractExact`',
        'Postfix is evaluated right to left',
      ],
      answer: 0,
      explain: '4 was pushed first, so it is under 2. Write `int b = pop(); int a = pop(); push(a - b);`.',
    },
    {
      q: 'This two-stack Min Stack works for small numbers but `getMin()` goes stale after pushing 1000 and popping it. Why?',
      code: `Deque<Integer> st = new ArrayDeque<>();
Deque<Integer> mins = new ArrayDeque<>();
void push(int x) {
    st.push(x);
    if (mins.isEmpty() || x <= mins.peek()) mins.push(x);
}
void pop() {
    if (st.pop() == mins.peek()) mins.pop();
}`,
      options: [
        '`==` compares `Integer` references, and values outside -128..127 are different objects',
        '`x <= mins.peek()` should be `x < mins.peek()`',
        '`mins` should be a queue',
        '`push` should always push to `mins`',
      ],
      answer: 0,
      explain: 'Two boxed 1000s are not the same object, so `==` is false and `mins` keeps 1000. Use `.equals` or compare `int`s.',
    },
    {
      q: 'Why prefer `ArrayDeque` over `java.util.Stack`?',
      options: [
        '`Stack` extends `Vector`: every method is synchronized, and it exposes index methods that break LIFO',
        '`ArrayDeque` allows `null` elements',
        '`Stack` has O(n) push',
        '`Stack` was removed in Java 17',
      ],
      answer: 0,
      explain: 'The locking is wasted in single-threaded code and `get(i)`/`add(i, x)` leak through. `ArrayDeque` actually rejects `null`.',
    },
    {
      q: 'In the two-stack Min Stack, why push onto `mins` when `x <= mins.peek()` rather than `x < mins.peek()`?',
      options: [
        'So duplicate minimums are tracked: after pushing 1, 1 and popping one, the min must still be 1',
        'To keep `mins` sorted in descending order',
        'Because `<` does not compile for `Integer`',
        'It makes `push` O(1)',
      ],
      answer: 0,
      explain: 'With `<`, the second 1 is not recorded; popping it would also pop the only 1 from `mins` and report a larger minimum.',
    },
    {
      q: 'Why is a stack the right structure for matching brackets?',
      options: [
        'The most recently opened bracket must close first, which is last in, first out',
        'Brackets must be processed in sorted order',
        'A stack uses less memory than a counter',
        'It lets you look up any earlier bracket in O(1)',
      ],
      answer: 0,
      explain: 'A single counter works for one bracket type, but with several types you must know **which** bracket is innermost, and that is the top of the stack.',
    },
  ],
  'ds-monotonic-stack': [
    {
      q: 'Stock span: for each day, count the consecutive days up to and including today whose price was ≤ today’s. Which technique fits?',
      options: [
        'A monotonic stack of earlier days, popping those with price ≤ today',
        'A sliding window of fixed size',
        'A min-heap of prices',
        'Prefix sums of prices',
      ],
      answer: 0,
      explain: 'It is “previous greater element”: after popping smaller-or-equal prices, the top is the last higher day, and the span is the distance to it.',
    },
    {
      q: 'Find the largest rectangle containing only 1s in a binary matrix. Which approach is standard?',
      options: [
        'Build a histogram of column heights per row, and run Largest Rectangle in Histogram on each',
        'BFS from every 1',
        'A 2D prefix sum and a check of every rectangle',
        'Sort each row',
      ],
      answer: 0,
      explain: 'Each row turns into a histogram problem solved in O(cols) with a monotonic stack, for O(rows · cols) total.',
    },
    {
      q: 'For each element, find the first element to its right that is **smaller**. Which stack order (bottom to top) do you keep?',
      options: [
        'Increasing values; pop while the top is greater than the current element',
        'Decreasing values; pop while the top is smaller than the current element',
        'Any order; scan the stack each time',
        'A min-heap instead of a stack',
      ],
      answer: 0,
      explain: 'A smaller arrival resolves every bigger value waiting on top. The decreasing order is for next greater.',
    },
    {
      q: 'Next Greater Element with a monotonic stack has a `while` loop inside a `for` loop. Its time complexity is…',
      options: ['O(n)', 'O(n^2)', 'O(n log n)', 'O(n · k), k = stack size'],
      answer: 0,
      explain: 'Each index is pushed once and popped at most once, so the inner loop runs at most n times in total.',
    },
    {
      q: 'Daily Temperatures with a monotonic stack: what input makes the stack largest?',
      options: [
        'Strictly decreasing temperatures, such as [80, 70, 60, 50]',
        'Strictly increasing temperatures',
        'All temperatures equal to 0',
        'Alternating high and low',
      ],
      answer: 0,
      explain: 'Nothing ever gets a warmer day, so nothing is popped and all n indices stay on the stack: O(n) space.',
    },
    {
      q: 'Largest Rectangle in Histogram with a monotonic stack runs in…',
      options: ['O(n)', 'O(n^2)', 'O(n log n)', 'O(n · maxHeight)'],
      answer: 0,
      explain: 'Each bar is pushed and popped once, and its best area is computed in O(1) when it is popped.',
    },
    {
      q: 'What does `nextGreater(new int[] {2, 1, 2, 4, 3})` return?',
      code: `static int[] nextGreater(int[] nums) {
    int[] ans = new int[nums.length];
    Arrays.fill(ans, -1);
    Deque<Integer> st = new ArrayDeque<>();
    for (int i = 0; i < nums.length; i++) {
        while (!st.isEmpty() && nums[st.peek()] < nums[i]) {
            ans[st.pop()] = nums[i];
        }
        st.push(i);
    }
    return ans;
}`,
      options: ['[4, 2, 4, -1, -1]', '[4, 2, 4, -1, 3]', '[2, 2, 4, -1, -1]', '[4, 4, 4, -1, -1]'],
      answer: 0,
      explain: 'The first 2 is equal to the later 2, not smaller, so it waits for 4. The 1 is popped by the second 2. 4 and 3 have nothing greater after them.',
    },
    {
      q: 'Daily Temperatures for `[50, 40, 30, 60]` returns…',
      options: ['[3, 2, 1, 0]', '[1, 1, 1, 0]', '[3, 1, 1, 0]', '[0, 0, 0, 0]'],
      answer: 0,
      explain: '50, 40 and 30 all wait on the stack until 60 arrives at index 3; it pops them with distances 1, 2 and 3.',
    },
    {
      q: 'What does this print?',
      code: `int[] a = {5, 3, 4, 1, 2};
Deque<Integer> st = new ArrayDeque<>();
for (int x : a) {
    while (!st.isEmpty() && st.peek() < x) st.pop();
    st.push(x);
}
System.out.println(st);`,
      options: ['[2, 4, 5]', '[5, 4, 2]', '[5, 3, 4, 1, 2]', '[2, 1, 4, 3, 5]'],
      answer: 0,
      explain: '4 pops 3 and 2 pops 1, leaving 5, 4, 2 from bottom to top. `ArrayDeque` prints the top (head) first.',
    },
    {
      q: 'This Daily Temperatures uses `<=` in the pop condition. Which input gets a wrong answer?',
      code: `while (!st.isEmpty() && t[st.peek()] <= t[i]) {
    int j = st.pop();
    ans[j] = i - j;
}
st.push(i);`,
      options: ['[70, 70, 71]', '[70, 71, 72]', '[72, 71, 70]', '[70, 72, 71]'],
      answer: 0,
      explain: 'The second 70 pops the first, giving it 1 day, but 70 is not warmer than 70. The correct answer is [2, 1, 0].',
    },
    {
      q: 'This Daily Temperatures throws or gives nonsense. What is the bug?',
      code: `for (int i = 0; i < t.length; i++) {
    while (!st.isEmpty() && st.peek() < t[i]) {
        int j = st.pop();
        ans[j] = i - j;
    }
    st.push(t[i]);
}`,
      options: [
        'It pushes temperatures, not indices, so j is a temperature used as an index',
        'The comparison should be `>`',
        'It should iterate from right to left',
        '`ans` should be filled with -1',
      ],
      answer: 0,
      explain: 'With values on the stack you cannot know where a day was. Push `i` and compare `t[st.peek()] < t[i]`.',
    },
    {
      q: 'This Largest Rectangle in Histogram returns 0 for `[1, 2, 3, 4, 5]`. What is missing?',
      code: `for (int i = 0; i < h.length; i++) {
    while (!st.isEmpty() && h[st.peek()] > h[i]) {
        int height = h[st.pop()];
        int width = st.isEmpty() ? i : i - st.peek() - 1;
        best = Math.max(best, height * width);
    }
    st.push(i);
}
return best;`,
      options: [
        'Bars still on the stack at the end are never measured; run one more step with height 0 at i = n',
        'The width should be `i - st.peek()`',
        'The comparison should be `>=`',
        '`best` should be a `long`',
      ],
      answer: 0,
      explain: 'An increasing input never pops. A sentinel bar of height 0 at the end flushes the stack and finds 3 × 3 = 9.',
    },
    {
      q: 'Why is a monotonic stack solution O(n) and not O(n^2)?',
      options: [
        'Each index is pushed once and popped at most once, so the total work across all iterations is O(n)',
        'The inner loop runs at most once per iteration',
        'The stack never holds more than log n elements',
        'Java optimises nested loops',
      ],
      answer: 0,
      explain: 'One iteration can pop many indices, but those indices are gone for good. Count pushes and pops, not loop nesting.',
    },
    {
      q: 'Why store **indices** on the stack rather than values?',
      options: [
        'Answers often need a distance or width, and the value is always `nums[index]`',
        'Indices use less memory than values',
        'Values cannot be compared on a stack',
        'Indices keep the stack sorted automatically',
      ],
      answer: 0,
      explain: 'Daily Temperatures needs `i - j` and Largest Rectangle needs widths. An index gives both the position and the value.',
    },
    {
      q: 'In Largest Rectangle in Histogram, when bar `top` is popped by bar i, why is the new stack top its left boundary?',
      options: [
        'The stack is increasing, so the element below `top` is the nearest bar to the left that is shorter',
        'Because it is the tallest bar so far',
        'Because the stack holds every earlier bar',
        'Because i - 1 is always the left boundary',
      ],
      answer: 0,
      explain: 'Bars between them were popped earlier because they were taller than `top`, so the rectangle at height `h[top]` spans that whole gap.',
    },
  ],
  'ds-queues': [
    {
      q: 'Find the minimum number of knight moves from one square to another on a chessboard. Which technique fits?',
      options: ['BFS with a queue', 'DFS with a stack', 'A monotonic stack', 'Binary search on the move count'],
      answer: 0,
      explain: 'Every move costs the same, so BFS reaches squares in order of distance; the first time you reach the target is the minimum.',
    },
    {
      q: 'Return the maximum of every window of size k, in O(n). Which structure fits?',
      options: [
        'A deque of indices whose values decrease from front to back',
        'A max-heap of the whole array',
        'A prefix-max array',
        'A `HashMap` from value to count',
      ],
      answer: 0,
      explain: 'A heap needs lazy deletion and is O(n log n). A prefix max cannot forget elements that left the window.',
    },
    {
      q: 'Number of Recent Calls: `ping(t)` returns how many calls happened in `[t - 3000, t]`, with t always increasing. Which structure fits?',
      options: [
        'A queue: offer t, then poll from the front while the head is older than t - 3000',
        'A stack of timestamps',
        'A sorted array with insertion',
        'A `HashSet` of timestamps',
      ],
      answer: 0,
      explain: 'Old timestamps leave in the order they arrived, which is first in, first out. The queue size is the answer.',
    },
    {
      q: 'Sliding Window Maximum with a monotonic deque runs in…',
      options: ['O(n)', 'O(n · k)', 'O(n log k)', 'O(n log n)'],
      answer: 0,
      explain: 'Each index is added to the deque once and removed at most once.',
    },
    {
      q: 'You use an `ArrayList` as a queue, with `list.remove(0)` as the dequeue. Each dequeue costs…',
      options: ['O(n)', 'O(1)', 'O(log n)', 'O(1) amortised'],
      answer: 0,
      explain: 'Removing index 0 shifts every remaining element left. `ArrayDeque.poll()` only moves its head index.',
    },
    {
      q: 'What does this print?',
      code: `Queue<Integer> q = new ArrayDeque<>();
q.offer(1);
q.offer(2);
q.offer(3);
q.poll();
q.offer(4);
System.out.println(q.peek() + " " + q);`,
      options: ['2 [2, 3, 4]', '4 [4, 3, 2]', '1 [2, 3, 4]', '2 [4, 3, 2]'],
      answer: 0,
      explain: '`poll` removes 1 from the head and `offer` adds 4 at the tail, so the head is now 2.',
    },
    {
      q: 'What does this print?',
      code: `Deque<Integer> d = new ArrayDeque<>();
d.offer(1);
d.push(2);
d.offer(3);
System.out.println(d.poll() + " " + d.pollLast());`,
      options: ['2 3', '1 3', '3 2', '2 1'],
      answer: 0,
      explain: '`offer` adds at the tail and `push` at the head, giving [2, 1, 3]. `poll` takes the head (2) and `pollLast` the tail (3).',
    },
    {
      q: 'What happens?',
      code: `Queue<String> q = new ArrayDeque<>();
System.out.println(q.poll());
System.out.println(q.remove());`,
      options: [
        'It prints null, then throws NoSuchElementException',
        'It prints null twice',
        'It throws NoSuchElementException on the first line',
        'It throws NullPointerException on the first line',
      ],
      answer: 0,
      explain: '`poll` returns null on an empty queue; `remove` throws. The same split holds for `peek` versus `element`.',
    },
    {
      q: 'What does `maxSlidingWindow(new int[] {1, 3, 1, 2, 0, 5}, 3)` return?',
      options: ['[3, 3, 2, 5]', '[3, 3, 3, 5]', '[3, 2, 2, 5]', '[1, 3, 1, 2]'],
      answer: 0,
      explain: 'The windows are [1, 3, 1], [3, 1, 2], [1, 2, 0], [2, 0, 5], with maxima 3, 3, 2, 5.',
    },
    {
      q: 'This Sliding Window Maximum returns `[5, 5, 1]` for `[5, 1, 1, 1]`, k = 2. The answer is `[5, 1, 1]`. What is the bug?',
      code: `for (int i = 0; i < nums.length; i++) {
    if (!dq.isEmpty() && dq.peekFirst() < i - k) dq.pollFirst();
    while (!dq.isEmpty() && nums[dq.peekLast()] <= nums[i]) dq.pollLast();
    dq.offerLast(i);
    if (i >= k - 1) out[i - k + 1] = nums[dq.peekFirst()];
}`,
      options: [
        'The window is `[i - k + 1, i]`, so index `i - k` has already left; the check must be `<= i - k`',
        'The back should be popped with `<` instead of `<=`',
        'It should use `pollLast` to remove expired indices',
        'Results should be recorded from `i >= k`',
      ],
      answer: 0,
      explain: 'At i = 2 the index 0 is outside the window [1, 2], but `0 < 0` is false, so the stale 5 stays at the front.',
    },
    {
      q: 'This BFS should count the levels of a tree. On many trees it returns the wrong number. Why?',
      code: `int levels = 0;
while (!queue.isEmpty()) {
    for (int j = 0; j < queue.size(); j++) {
        TreeNode node = queue.poll();
        if (node.left != null) queue.offer(node.left);
        if (node.right != null) queue.offer(node.right);
    }
    levels++;
}`,
      options: [
        '`queue.size()` changes as nodes are polled and children added, so levels blur together; save the size before the loop',
        'It should use a stack instead of a queue',
        '`poll` should be `remove`',
        '`levels++` should be inside the for loop',
      ],
      answer: 0,
      explain: 'The bound is re-read every iteration while the queue holds this level and part of the next, so one pass of the `for` can stop early or spill over. `int size = queue.size();` fixes the level boundary.',
    },
    {
      q: 'What happens when this runs on a tree where some node has no left child?',
      code: `Deque<TreeNode> q = new ArrayDeque<>();
q.offer(root);
while (!q.isEmpty()) {
    TreeNode node = q.poll();
    visit(node);
    q.offer(node.left);
    q.offer(node.right);
}`,
      options: [
        'It throws NullPointerException: `ArrayDeque` rejects null elements',
        'It loops forever',
        'It visits the nodes in depth-first order',
        'It skips the null child and continues',
      ],
      answer: 0,
      explain: '`ArrayDeque.offer(null)` throws immediately. Check `if (node.left != null)` before offering.',
    },
    {
      q: 'Why is `ArrayDeque` usually a better queue than `LinkedList`?',
      options: [
        'It is a circular array: contiguous memory and no node object per element',
        'It allows null elements',
        'It is thread-safe',
        'Its `poll` is O(1) while `LinkedList.poll` is O(n)',
      ],
      answer: 0,
      explain: 'Both have O(1) `offer` and `poll`. `ArrayDeque` wins on memory and cache locality; it is not thread-safe and rejects null.',
    },
    {
      q: 'In Sliding Window Maximum, why pop indices with smaller-or-equal values off the back before adding i?',
      options: [
        'They can never be the maximum again: i is at least as big and stays in the window longer',
        'To keep the deque size at exactly k',
        'Because the deque must be sorted by index',
        'To remove indices that left the window',
      ],
      answer: 0,
      explain: 'Expired indices leave from the front. The back is trimmed because those candidates are dominated by the newer, larger value.',
    },
    {
      q: 'Why does BFS find the shortest path in an **unweighted** graph?',
      options: [
        'The queue hands out nodes in order of distance, so the first visit to a node is along a shortest path',
        'It explores the deepest nodes first',
        'It tries every possible path',
        'The queue keeps nodes sorted by value',
      ],
      answer: 0,
      explain: 'All distance-d nodes are dequeued before any distance-(d + 1) node. With weighted edges you need Dijkstra instead.',
    },
  ],
}
