import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'ds-recursion',
    track: 'ds',
    module: 'ds-basics',
    title: 'Recursion & the call stack',
    blurb: 'Write a base case, trust the call, and know when the stack runs out',
    lesson: [
      'A recursive function solves a smaller copy of the problem and combines the answer; it needs a **base case** that stops it.',
      '- Each call pushes a **stack frame** (params, locals, return address). Depth n means O(n) stack space.',
      '- Java has no tail-call optimisation; too deep (thousands to tens of thousands of frames) throws `StackOverflowError`.',
      '- Any recursion can become a loop with an explicit `ArrayDeque` stack.',
      '- Overlapping subproblems (naive `fib`) are exponential; **memoize** to compute each once.',
      '- Divide and conquer (`pow(x, n/2)` reused once) gives O(log n) depth.',
    ],
    quizSize: 5,
  },
  {
    id: 'ds-bits',
    track: 'ds',
    module: 'ds-basics',
    title: 'Bit manipulation',
    blurb: 'Use AND, OR, XOR and shifts to solve problems in O(1) space',
    lesson: [
      'An `int` is 32 bits in two’s complement; bit tricks test, set and flip them in O(1).',
      '- `x & (x - 1)` clears the lowest set bit; `x & -x` isolates it.',
      '- `x ^ x = 0`, `x ^ 0 = x`: XOR a list and every pair cancels out.',
      '- `>>` copies the sign bit in; `>>>` fills with 0. Loop on negatives with `>>>`.',
      '- Read bit i with `(x >> i) & 1`; set with `x | (1 << i)`. Use `1L << i` past bit 31.',
      '- Masks `0 .. (1 << n) - 1` enumerate every subset of n items.',
    ],
    quizSize: 5,
  },
]
