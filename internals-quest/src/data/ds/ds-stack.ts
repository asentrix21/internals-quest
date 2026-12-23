import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'ds-stack-basics',
    track: 'ds',
    module: 'ds-stack',
    title: 'Stack problems',
    blurb: 'Match brackets, evaluate postfix and keep a min in O(1)',
    lesson: [
      'A stack is last in, first out: use it when the most recent unfinished thing must be handled next.',
      '- `Deque<T> st = new ArrayDeque<>()`: `push`, `pop` (throws if empty), `peek` (null if empty).',
      '- Avoid `java.util.Stack`: it extends synchronized `Vector` and exposes `get(i)`.',
      '- Brackets: push opens; on a close, the top must match; the stack must end empty.',
      '- RPN: on an operator, the **first** pop is the right operand.',
      '- Min Stack: store the running minimum with each entry.',
    ],
    quizSize: 5,
  },
  {
    id: 'ds-monotonic-stack',
    track: 'ds',
    module: 'ds-stack',
    title: 'Monotonic stack',
    blurb: 'Find the next greater or smaller element for every index in O(n)',
    lesson: [
      'Keep a stack of **indices** whose values stay sorted; each new element pops the ones it beats.',
      '- Next **greater**: values decreasing bottom to top; pop while `nums[top] < nums[i]`.',
      '- Next **smaller**: values increasing; pop while `nums[top] > nums[i]`.',
      '- The element doing the popping is the answer for each popped index.',
      '- O(n): each index is pushed once and popped at most once.',
      '- Largest Rectangle: when a bar is popped, the new top and i are its smaller neighbours.',
    ],
    quizSize: 5,
  },
  {
    id: 'ds-queues',
    track: 'ds',
    module: 'ds-stack',
    title: 'Queues & deques',
    blurb: 'Pick the right Queue methods and find window maxima with a deque',
    lesson: [
      'A queue is first in, first out; a deque adds and removes at both ends in O(1). Use `ArrayDeque` for both.',
      '- `offer`/`poll`/`peek` return false or null on failure; `add`/`remove`/`element` throw.',
      '- `ArrayDeque` is a **circular buffer**: head and tail indices wrap around an array. No `null` elements.',
      '- `push`/`pop` work on the head; `offer` adds at the tail. Pick one vocabulary per deque.',
      '- Sliding window max: a deque of indices with decreasing values; the front is the max.',
      '- BFS uses a queue; save `queue.size()` before each level.',
    ],
    quizSize: 5,
  },
]
