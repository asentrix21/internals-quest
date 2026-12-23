import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'ds-greedy',
    track: 'ds',
    module: 'ds-patterns',
    title: 'Greedy',
    blurb: 'Commit to the local best choice, and know when that is safe',
    lesson: [
      'Greedy takes the locally best choice and never revisits it. It is correct only when that choice is **safe**.',
      '- Exchange argument: swap the greedy choice into any optimal answer; if it is never worse, greedy is optimal.',
      '- Kadane: `cur = max(x, cur + x)`, `best = max(best, cur)`. Drop a negative running sum.',
      '- Jump Game: track the farthest reachable index; fail when `i > far`. Gas Station: when the tank goes negative at i, restart at i + 1.',
      '- Greedy fails when choices interact (coins `[1, 3, 4]`, amount 6). Then use DP.',
    ],
    quizSize: 5,
  },
  {
    id: 'ds-intervals',
    track: 'ds',
    module: 'ds-patterns',
    title: 'Intervals',
    blurb: 'Sort once, then merge, insert, drop or count rooms in one pass',
    lesson: [
      'Sort intervals and overlaps can only happen between neighbours. Overlap of `[a1, b1]` and `[a2, b2]`: `a1 <= b2 && a2 <= b1`.',
      '- Merge: sort by **start**; extend the last merged end with `max`, or start a new interval.',
      '- Remove the fewest to stop overlaps: sort by **end**, keep each interval that starts at or after the last kept end.',
      '- Meeting Rooms II: sort by start, min-heap of end times; poll when the earliest end `<= start`. Heap size = rooms.',
      '- Sweep line alternative: sorted starts and sorted ends, two pointers, +1 / -1.',
      '- Comparator: `Integer.compare(x[0], y[0])`, never `x[0] - y[0]`.',
    ],
    quizSize: 5,
  },
  {
    id: 'ds-backtracking',
    track: 'ds',
    module: 'ds-patterns',
    title: 'Backtracking',
    blurb: 'Choose, explore, un-choose: generate every valid answer',
    lesson: [
      'Backtracking is DFS over a tree of choices: **choose** (add to `path`), **explore** (recurse), **un-choose** (remove).',
      '- Record answers as copies: `out.add(new ArrayList<>(path))`, since `path` is shared and keeps changing.',
      '- Subsets / combinations pass `start`; permutations use `boolean[] used`; reuse allowed → recurse with `i`, not `i + 1`.',
      '- Duplicates: sort, then skip `i > start && nums[i] == nums[i - 1]` (same depth only).',
      '- Prune early: on sorted input, `break` once a candidate exceeds the remaining target. N-Queens: sets for columns, `r - c` and `r + c`.',
      '- Cost follows the output: subsets O(n · 2^n), permutations O(n · n!).',
    ],
    quizSize: 5,
  },
]
