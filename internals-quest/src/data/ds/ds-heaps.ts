import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'ds-top-k',
    track: 'ds',
    module: 'ds-heaps',
    title: 'Top-K problems',
    blurb: 'Keep the best k with a heap of size k, and pick the right heap direction',
    lesson: [
      'Keep the best k seen so far in a heap capped at k; its root is the weakest survivor, the one to evict.',
      '- **k largest → min-heap**; k smallest or k closest → max-heap. Offer, then poll if `size() > k`.',
      '- **O(n log k)** time and **O(k)** space, and it works on streams.',
      '- Quickselect: O(n) average, O(n²) worst, needs the whole array.',
      '- Top k frequent: counts are 1..n, so **bucket sort** by count is O(n).',
      '- Compare with `Integer.compare` / `Comparator.comparingInt`, not `a - b`.',
    ],
    quizSize: 5,
  },
  {
    id: 'ds-two-heaps',
    track: 'ds',
    module: 'ds-heaps',
    title: 'Two heaps: running median',
    blurb: 'Split a stream into two halves and read the median in O(1)',
    lesson: [
      'The median only needs the boundary between the lower and upper halves, not a full sort.',
      '- `low` is a **max-heap** of the smaller half, `high` a **min-heap** of the larger half.',
      '- Invariants: every `low` ≤ every `high`; `low` has the same size as `high` or one more.',
      '- Insert: `low.offer(x)`, `high.offer(low.poll())`, and move one back if `high` got bigger. O(log n).',
      '- Median: `low.peek()` for an odd count, else the average of both roots with `/ 2.0`. O(1).',
    ],
    quizSize: 5,
  },
  {
    id: 'ds-merge-k',
    track: 'ds',
    module: 'ds-heaps',
    title: 'Merge K sorted lists',
    blurb: 'Merge many sorted inputs with a heap of heads, and see how external sort uses it',
    lesson: [
      'The next output value is always the smallest of the k current heads, so keep the heads in a min-heap.',
      '- Poll the smallest, append it, push the next element from the **same** list. **O(N log k)** time, O(k) space.',
      '- For arrays, store `(value, list, index)` so you know which list to advance.',
      '- Divide and conquer: merge pairs, then pairs of pairs. log k rounds × N = the same O(N log k), no heap.',
      '- Merging one list at a time into a growing result is O(N·k).',
      '- External sort: sort memory-sized runs, then one k-way merge pass over disk.',
    ],
    quizSize: 5,
  },
]
