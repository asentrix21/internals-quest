import type { Question } from '../../types.ts'

// Quiz questions for ds-basics, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'ds-recursion': [
    {
      q: 'Count the ways to climb n stairs taking 1 or 2 steps at a time, with n up to 45. Which approach fits best?',
      options: [
        'Recursion on f(n-1) + f(n-2) with memoization',
        'Plain recursion on f(n-1) + f(n-2), no cache',
        'A greedy loop that always takes 2 steps',
        'Sliding window over the steps',
      ],
      answer: 0,
      explain: 'The recurrence is Fibonacci. Without a cache it makes about 2^n calls and times out at n = 45; memoization makes it O(n).',
    },
    {
      q: 'You must sum every integer in a nested list like `[1, [2, [3, 4]], 5]` of unknown depth. Which technique fits?',
      options: ['Recursion: for each element, add it or recurse into the sublist', 'Two pointers from both ends', 'Binary search on the depth', 'A prefix-sum array'],
      answer: 0,
      explain: 'The input is self-similar: a list contains lists. Recursion mirrors that structure directly.',
    },
    {
      q: 'Which problem is most naturally solved by recursion (backtracking)?',
      options: ['Generate every permutation of a string', 'Find the maximum of an array', 'Check whether an array is sorted', 'Count the vowels in a string'],
      answer: 0,
      explain: 'Permutations need a choice at each position, then the same problem on what is left. The others are single linear passes.',
    },
    {
      q: 'What is the time complexity of naive recursive Fibonacci, `fib(n) = fib(n-1) + fib(n-2)`?',
      options: ['O(2^n)', 'O(n)', 'O(n^2)', 'O(log n)'],
      answer: 0,
      explain: 'Each call branches into two and subproblems are recomputed, so the call tree roughly doubles per level (more precisely about 1.618^n).',
    },
    {
      q: 'A recursive function sums a linked list of n nodes: `sum(node) = node.val + sum(node.next)`. What is its extra space?',
      options: ['O(n), for the call stack', 'O(1), because it stores no data structure', 'O(log n)', 'O(n^2)'],
      answer: 0,
      explain: 'All n frames are on the stack at once before the base case returns. Recursion depth is space.',
    },
    {
      q: 'What is the time complexity of this power function?',
      code: `static double pow(double x, long n) {
    if (n == 0) return 1;
    if (n % 2 == 0) return pow(x, n / 2) * pow(x, n / 2);
    return x * pow(x, n - 1);
}`,
      options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(2^n)'],
      answer: 0,
      explain: 'Calling `pow(x, n / 2)` twice doubles the calls at each of the log n levels: 2^(log n) = n. Store the half in a local to get O(log n).',
    },
    {
      q: 'What does `f(4096)` return?',
      code: `static int f(int n) {
    if (n == 0) return 0;
    return n % 10 + f(n / 10);
}`,
      options: ['19', '4096', '4', '6'],
      answer: 0,
      explain: 'It adds the last digit and recurses on the rest: 6 + 9 + 0 + 4 = 19.',
    },
    {
      q: 'What does `p(3)` print?',
      code: `static void p(int n) {
    if (n == 0) return;
    p(n - 1);
    System.out.print(n + " ");
}`,
      options: ['1 2 3 ', '3 2 1 ', '3 ', '0 1 2 3 '],
      answer: 0,
      explain: 'The print runs after the recursive call returns, so the deepest frame (n = 1) prints first as the stack unwinds.',
    },
    {
      q: 'After calling `fib(4)` once, what is `calls`?',
      code: `static int calls = 0;

static int fib(int n) {
    calls++;
    if (n <= 1) return n;
    return fib(n - 1) + fib(n - 2);
}`,
      options: ['9', '5', '4', '7'],
      answer: 0,
      explain: 'calls(n) = 1 + calls(n-1) + calls(n-2), with calls(0) = calls(1) = 1. That gives 3, 5, then 9 for n = 4.',
    },
    {
      q: 'This should return n + (n-2) + (n-4) + ... down to 0. Which call crashes?',
      code: `static int sumDown(int n) {
    if (n == 0) return 0;
    return n + sumDown(n - 2);
}`,
      options: ['sumDown(5)', 'sumDown(4)', 'sumDown(0)', 'sumDown(10)'],
      answer: 0,
      explain: 'For odd n the argument goes 5, 3, 1, -1, ... and skips 0, so it recurses until `StackOverflowError`. The base case should be `n <= 0`.',
    },
    {
      q: 'This memoized Fibonacci is still exponential. Why?',
      code: `static long fib(int n, Map<Integer, Long> memo) {
    if (n <= 1) return n;
    if (memo.containsKey(n)) return memo.get(n);
    long r = fib(n - 1, memo) + fib(n - 2, memo);
    return r;
}`,
      options: [
        'It never calls `memo.put(n, r)`, so the cache stays empty',
        '`containsKey` followed by `get` does two lookups',
        'The base case should be `n == 0`',
        'The map should be keyed by `Long`',
      ],
      answer: 0,
      explain: 'The lookup never hits because nothing is ever stored. Add `memo.put(n, r)` before returning.',
    },
    {
      q: 'What goes wrong with this recursive array sum, called as `sum(a, 0)`?',
      code: `static int sum(int[] a, int i) {
    if (i == a.length) return 0;
    return a[i] + sum(a, i++);
}`,
      options: [
        '`i++` passes the old value of i, so it recurses forever and overflows the stack',
        'The base case should be `i == a.length - 1`',
        'It skips `a[0]`',
        'It double-counts the last element',
      ],
      answer: 0,
      explain: 'Post-increment evaluates to the current value, so every call gets the same i. Write `sum(a, i + 1)`.',
    },
    {
      q: 'Why can memoization speed up Fibonacci dramatically but does nothing for merge sort?',
      options: [
        'Merge sort subproblems do not overlap: each half is sorted exactly once',
        'Merge sort is iterative, not recursive',
        'Memoization only works on integer arguments',
        'Merge sort is already O(n)',
      ],
      answer: 0,
      explain: 'Memoization pays off only when the same subproblem is solved many times. Merge sort splits into disjoint halves, so there is nothing to reuse.',
    },
    {
      q: 'When should you rewrite a recursive DFS with an explicit `ArrayDeque` stack?',
      options: [
        'When the depth can reach n, such as a 100,000-node skewed tree or a long linked list',
        'Whenever the tree is balanced',
        'Whenever you need memoization',
        'When the input is sorted',
      ],
      answer: 0,
      explain: 'The JVM thread stack holds only a few thousand to tens of thousands of frames. A heap-allocated deque can grow to millions.',
    },
    {
      q: 'You move the recursive call to the very last statement (a tail call). What happens to stack usage in Java?',
      options: [
        'Nothing changes: the JVM does not eliminate tail calls, so each call still adds a frame',
        'It drops to O(1) because the JIT reuses the frame',
        'It halves, because only the return address is stored',
        'It moves the frames to the heap',
      ],
      answer: 0,
      explain: 'Unlike Scheme or Scala with `@tailrec`, Java guarantees no tail-call optimisation. Convert to a loop if depth matters.',
    },
  ],
  'ds-bits': [
    {
      q: 'Every element appears exactly twice except one. Find the single one in O(n) time and O(1) extra space.',
      options: ['XOR all the elements together', 'Sort, then scan neighbours', 'Count occurrences in a `HashMap`', 'Sum the array and divide by two'],
      answer: 0,
      explain: 'Pairs cancel because `x ^ x = 0`, leaving the single value. Sorting is O(n log n) and a map is O(n) space.',
    },
    {
      q: 'You have n ≤ 15 items and must test every possible subset for a property. What is a simple way to enumerate them?',
      options: [
        'Loop `mask` from 0 to `(1 << n) - 1`; bit i set means item i is in',
        'Two pointers from both ends',
        'A sliding window of every size',
        'Binary search on the subset size',
      ],
      answer: 0,
      explain: 'The 2^n integers below `1 << n` correspond one-to-one with the subsets of n items.',
    },
    {
      q: 'Add two integers without using `+` or `-`. Which idea works?',
      options: [
        'Repeat: sum = `a ^ b`, carry = `(a & b) << 1`, until the carry is 0',
        'Shift both right by 1 and add the halves',
        'Use `a | b`, since OR combines the bits',
        'Multiply by 2 with `<< 1` and subtract',
      ],
      answer: 0,
      explain: 'XOR adds without carrying; AND finds positions that carry, shifted into the next column. `a | b` is wrong whenever both have a 1 in the same position.',
    },
    {
      q: 'How many times does this loop run?',
      code: `int count = 0;
while (x != 0) {
    x &= x - 1;
    count++;
}`,
      options: ['Once per set bit in x', 'Always 32 times', 'log2(x) times, rounded up', 'Once per zero bit in x'],
      answer: 0,
      explain: 'Each iteration clears exactly the lowest set bit, so it stops after as many rounds as x has 1 bits.',
    },
    {
      q: 'Enumerating all subsets with masks and building each subset by checking n bits costs…',
      options: ['O(n · 2^n)', 'O(2^n)', 'O(n^2)', 'O(n!)'],
      answer: 0,
      explain: 'There are 2^n masks, and for each you test n bits to build the subset.',
    },
    {
      q: 'Counting Bits with `ans[i] = ans[i & (i - 1)] + 1` for i from 1 to n runs in…',
      options: ['O(n)', 'O(n log n)', 'O(n · 32)', 'O(log n)'],
      answer: 0,
      explain: 'Each entry is one array lookup because `i & (i - 1)` is smaller than i and already computed.',
    },
    {
      q: 'What does this print?',
      code: `System.out.println(-8 >> 1);
System.out.println(-8 >>> 28);`,
      options: ['-4 then 15', '-4 then -1', '4 then 15', '2147483644 then 15'],
      answer: 0,
      explain: '`>>` keeps the sign, so -8 >> 1 is -4. `>>>` fills with zeros: -8 is 0xFFFFFFF8, and its top 4 bits (1111) are 15.',
    },
    {
      q: 'What does this print?',
      code: `int x = 12;                 // 1100 in binary
System.out.println(x & (x - 1));
System.out.println(x & -x);`,
      options: ['8 then 4', '4 then 8', '11 then 4', '8 then 12'],
      answer: 0,
      explain: '`x & (x - 1)` clears the lowest set bit: 1100 becomes 1000 = 8. `x & -x` keeps only that bit: 0100 = 4.',
    },
    {
      q: 'What does this print?',
      code: `int[] nums = {3, 0, 1};
int r = nums.length;
for (int i = 0; i < nums.length; i++) {
    r ^= i ^ nums[i];
}
System.out.println(r);`,
      options: ['2', '3', '0', '1'],
      answer: 0,
      explain: 'r = 3 ^ (0^3) ^ (1^0) ^ (2^1). Every number from 0 to 3 that appears in both lists cancels, leaving the missing 2.',
    },
    {
      q: 'This counts the 1 bits in n. Which input makes it loop forever?',
      code: `static int countOnes(int n) {
    int c = 0;
    while (n != 0) {
        c += n & 1;
        n >>= 1;
    }
    return c;
}`,
      options: ['-1', '0', '1', 'Integer.MAX_VALUE'],
      answer: 0,
      explain: '`>>` copies the sign bit in, so a negative n never reaches 0 (-1 >> 1 is still -1). Use `>>>`.',
    },
    {
      q: 'This should report whether bit i of `mask` is set. When is it correct?',
      code: `static boolean hasBit(int mask, int i) {
    return (mask & (1 << i)) == 1;
}`,
      options: ['Only when i is 0', 'For every i from 0 to 31', 'Only for negative masks', 'Only when i is 31'],
      answer: 0,
      explain: 'For i > 0 the AND gives `1 << i` (2, 4, 8...) or 0, never 1. Compare with `!= 0` instead.',
    },
    {
      q: 'This means to set bits 3 and 35. It prints 1. What is wrong?',
      code: `long mask = 0;
for (int i : new int[] {3, 35}) {
    mask |= 1 << i;
}
System.out.println(Long.bitCount(mask));`,
      options: [
        '`1 << i` is an int shift, and Java masks the count to 5 bits, so `1 << 35` equals `1 << 3`',
        '`|=` should be `^=`',
        '`Long.bitCount` counts zero bits',
        'A `long` can only hold 32 flags',
      ],
      answer: 0,
      explain: 'Int shifts use only the low 5 bits of the count (35 & 31 = 3). Write `1L << i` for a 64-bit shift.',
    },
    {
      q: 'Why does `x & (x - 1)` clear the lowest set bit?',
      options: [
        'Subtracting 1 turns the lowest 1 into 0 and every 0 below it into 1; the AND keeps only the untouched higher bits',
        'Subtracting 1 shifts every bit right by one place',
        'It is a JVM intrinsic that the JIT recognises',
        'AND with any smaller number clears the lowest bit',
      ],
      answer: 0,
      explain: 'Example: 1100 - 1 = 1011. 1100 & 1011 = 1000. Bits above the lowest 1 are the same in both, so they survive.',
    },
    {
      q: 'Why is `x % 2 == 1` an unreliable odd test in Java?',
      options: [
        'For negative odd x, `x % 2` is -1, so the test is false',
        'The `%` operator is undefined for negative numbers',
        'It is true for even negative numbers',
        'It overflows for `Integer.MAX_VALUE`',
      ],
      answer: 0,
      explain: 'Java’s remainder takes the sign of the dividend: `-3 % 2 == -1`. Use `(x & 1) == 1` or `x % 2 != 0`.',
    },
    {
      q: 'Why is subset enumeration with masks practical only up to about n = 20 to 25?',
      options: [
        'The number of masks is 2^n, which passes tens of millions around n = 25',
        'An int has only 20 usable bits',
        'Java caps loops at 2^20 iterations',
        'Bit operations become O(n) for large masks',
      ],
      answer: 0,
      explain: '2^20 is about a million, 2^25 about 33 million, each with up to n work. An int itself has room for 31 non-sign bits.',
    },
  ],
}
