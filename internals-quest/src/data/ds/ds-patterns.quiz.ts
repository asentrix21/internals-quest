import type { Question } from '../../types.ts'

// Quiz questions for ds-patterns, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'ds-greedy': [
    {
      q: '`nums[i]` is the maximum jump length from index i. Return whether you can reach the last index. Best approach?',
      options: ['One pass tracking the farthest reachable index', 'Backtracking over every jump length', 'Sort the array, then binary search', 'Two pointers from both ends'],
      answer: 0,
      explain: 'Any index up to `far` is reachable, so you only need the max of `i + nums[i]` so far. O(n) time, O(1) space.',
    },
    {
      q: 'Find the largest sum of a contiguous subarray (values can be negative). Best approach?',
      options: ['Kadane: keep the best sum ending at the current index', 'Sort and add all positive numbers', 'Prefix sums plus binary search', 'Two pointers shrinking from both ends'],
      answer: 0,
      explain: 'Adding the positives ignores contiguity. Kadane is O(n) and handles negatives by restarting the running sum.',
    },
    {
      q: 'For which of these problems is a greedy choice **not** safe?',
      options: ['Fewest coins to make 6 with coins `[1, 3, 4]`', 'Maximum subarray sum', 'Can you reach the last index in Jump Game', 'Maximum number of non-overlapping intervals (pick by earliest end)'],
      answer: 0,
      explain: 'Largest-coin-first gives `4 + 1 + 1` (3 coins), but `3 + 3` uses 2. The coin choices interact, so it needs DP.',
    },
    {
      q: 'Gas Station with the one-pass "restart after a negative tank" algorithm. Time complexity?',
      options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(n · max(gas))'],
      answer: 0,
      explain: 'Each station is visited once and the start only moves forward. Trying every start separately would be O(n²).',
    },
    {
      q: 'Extra space used by Kadane\'s algorithm?',
      options: ['O(1)', 'O(n)', 'O(log n)', 'O(n²)'],
      answer: 0,
      explain: 'It keeps two integers: the best sum ending here and the best overall.',
    },
    {
      q: 'Hand of Straights: count cards in a `TreeMap`, then repeatedly start a group at the smallest remaining card. Time complexity for n cards?',
      options: ['O(n log n)', 'O(n)', 'O(n²)', 'O(2^n)'],
      answer: 0,
      explain: 'Every card is decremented once, and each `TreeMap` operation costs O(log n).',
    },
    {
      q: 'What does `maxSubArray(new int[]{5, -9, 6, -2, 3})` return?',
      code: `int maxSubArray(int[] nums) {
    int best = nums[0], cur = 0;
    for (int x : nums) {
        cur = Math.max(x, cur + x);
        best = Math.max(best, cur);
    }
    return best;
}`,
      options: ['6', '7', '9', '3'],
      answer: 1,
      explain: '`cur` goes 5, -4, 6, 4, 7. After -9 the sum restarts at 6, then `6 - 2 + 3 = 7`.',
    },
    {
      q: 'Jump Game II (minimum jumps). What does this return for `[1, 2, 1, 1, 1]`?',
      code: `int jump(int[] nums) {
    int jumps = 0, end = 0, far = 0;
    for (int i = 0; i < nums.length - 1; i++) {
        far = Math.max(far, i + nums[i]);
        if (i == end) {          // finished the current jump's range
            jumps++;
            end = far;
        }
    }
    return jumps;
}`,
      options: ['2', '3', '4', '5'],
      answer: 1,
      explain: 'A best path is 0 → 1 → 3 → 4: three jumps. Each `end` marks the edge of one BFS level, and `jumps` counts the levels.',
    },
    {
      q: 'What does `canCompleteCircuit(new int[]{5, 1, 2, 3, 4}, new int[]{4, 4, 1, 5, 1})` return?',
      code: `int canCompleteCircuit(int[] gas, int[] cost) {
    int total = 0, tank = 0, start = 0;
    for (int i = 0; i < gas.length; i++) {
        int diff = gas[i] - cost[i];
        total += diff;
        tank += diff;
        if (tank < 0) { start = i + 1; tank = 0; }
    }
    return total >= 0 ? start : -1;
}`,
      options: ['0', '2', '4', '-1'],
      answer: 2,
      explain: 'The diffs are 1, -3, 1, -2, 3 (total 0, so a start exists). The tank goes negative at stations 1 and 3, so the start moves to 2, then 4.',
    },
    {
      q: 'Which input makes this Kadane return a wrong answer?',
      code: `int maxSubArray(int[] nums) {
    int best = 0, cur = 0;
    for (int x : nums) {
        cur = Math.max(x, cur + x);
        best = Math.max(best, cur);
    }
    return best;
}`,
      options: ['`[-3, -1, -2]`', '`[1, 2, 3]`', '`[-1, 5]`', '`[2, -1, 2]`'],
      answer: 0,
      explain: 'The subarray must be non-empty, so the answer is -1, but `best` never drops below its starting 0. Start `best` at `nums[0]`.',
    },
    {
      q: 'This Jump Game always returns `true`. Which input shows the bug?',
      code: `boolean canJump(int[] nums) {
    int far = 0;
    for (int i = 0; i < nums.length; i++) {
        far = Math.max(far, i + nums[i]);
        if (i > far) return false;
    }
    return true;
}`,
      options: ['`[0, 1]`', '`[2, 3, 1, 1, 4]`', '`[0]`', '`[1, 0]`'],
      answer: 0,
      explain: 'After `far = max(far, i + nums[i])`, `far >= i` always, so the check never fires. Check `i > far` before updating; then `[0, 1]` correctly fails at index 1.',
    },
    {
      q: 'What is wrong with this Gas Station solution?',
      code: `int canCompleteCircuit(int[] gas, int[] cost) {
    int tank = 0, start = 0;
    for (int i = 0; i < gas.length; i++) {
        tank += gas[i] - cost[i];
        if (tank < 0) { start = i + 1; tank = 0; }
    }
    return start;
}`,
      options: ['With no valid start it still returns an index; it needs the total-gas check to return -1', 'It should restart at `start + 1`, not `i + 1`', 'The tank should be reset to `gas[i]`', 'It must loop around the circle twice'],
      answer: 0,
      explain: 'For `gas = [2, 3, 4], cost = [3, 4, 3]` it returns 2, but the total is negative so no start works. Track `total` and return -1 when it is below 0.',
    },
    {
      q: 'Why does Kadane drop the running sum when it becomes negative?',
      options: ['A negative prefix only makes any subarray that extends it smaller', 'Negative numbers can never be in the answer', 'It keeps the sum from overflowing', 'So the algorithm can stop early'],
      answer: 0,
      explain: 'Starting fresh at `x` beats `cur + x` whenever `cur < 0`. Negative numbers can still be inside the best subarray, as in `[3, -1, 3]`.',
    },
    {
      q: 'In Gas Station, the tank goes negative at station i. Why can the next candidate start jump straight to `i + 1`?',
      options: ['Every station between the old start and i was reached with a tank of at least 0, so starting there with 0 fails at i too', 'Stations before i have no gas left', 'The answer is always after the station with the largest cost', 'Because the total gas is non-negative'],
      answer: 0,
      explain: 'Starting later only removes a non-negative surplus, so you still run dry by station i. That is what makes the algorithm O(n).',
    },
    {
      q: 'What does an exchange argument show about a greedy algorithm?',
      options: ['Any optimal solution can be changed to include the greedy choice without getting worse', 'The greedy solution is the only optimal one', 'The algorithm runs in linear time', 'Greedy and DP give the same complexity'],
      answer: 0,
      explain: 'If the swap never hurts, some optimal solution starts with the greedy choice, and you can repeat the argument on the rest.',
    },
  ],
  'ds-intervals': [
    {
      q: 'Balloons span `[xStart, xEnd]` on a line. An arrow shot at x bursts every balloon with `xStart <= x <= xEnd`. Find the minimum number of arrows. Which approach?',
      options: ['Sort by end; shoot at the end of the first unburst balloon and skip all balloons it hits', 'Sort by start, merge overlapping balloons, count the merged groups', 'BFS over balloons', 'Binary search on the number of arrows'],
      answer: 0,
      explain: 'Merging by union is wrong: `[1, 3], [2, 5], [4, 6]` merge into one group but need two arrows. Sorting by end is the interval-scheduling greedy.',
    },
    {
      q: 'Given entry and exit times for every visitor, find the most people inside a building at the same time. Best fit?',
      options: ['Sweep line over sorted starts and ends (or a min-heap of end times)', 'Merge the intervals and count the merged groups', 'Sort visits by duration and take the longest', 'Two pointers over the unsorted list'],
      answer: 0,
      explain: 'This is Meeting Rooms II: the maximum number of intervals open at once. Merging tells you the busy periods, not how many overlap inside them.',
    },
    {
      q: 'You get a list of **sorted, non-overlapping** intervals and one new interval to add, merging where needed. Most efficient approach?',
      options: ['One pass: copy intervals ending before it, merge the overlapping ones, copy the rest', 'Append it and re-run Merge Intervals with a sort', 'Binary search for its position and insert without merging', 'Put everything into a min-heap'],
      answer: 0,
      explain: 'The input is already sorted, so one O(n) pass works. Re-sorting is correct but O(n log n); inserting without merging leaves overlaps.',
    },
    {
      q: 'Meeting Rooms II using a sort and a min-heap of end times. Time complexity?',
      options: ['O(n log n)', 'O(n)', 'O(n²)', 'O(n log² n)'],
      answer: 0,
      explain: 'Sorting is O(n log n), and each meeting does at most one `poll` and one `offer`, O(log n) each.',
    },
    {
      q: 'Insert Interval on an already sorted list of n intervals. Time complexity?',
      options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(n²)'],
      answer: 0,
      explain: 'One pass over the list. Binary search could find the spot in O(log n), but building the output is still O(n).',
    },
    {
      q: 'Meeting Rooms (can one person attend every meeting?) with n meetings in arbitrary order. Best time complexity of the standard approach?',
      options: ['O(n log n)', 'O(n)', 'O(n²)', 'O(log n)'],
      answer: 0,
      explain: 'Sort by start, then check each neighbour pair once. Comparing every pair without sorting is O(n²).',
    },
    {
      q: 'What does `merge(new int[][]{{1, 4}, {2, 3}, {5, 7}, {6, 8}})` return?',
      code: `int[][] merge(int[][] intervals) {
    Arrays.sort(intervals, (x, y) -> Integer.compare(x[0], y[0]));
    List<int[]> out = new ArrayList<>();
    for (int[] cur : intervals) {
        if (out.isEmpty() || out.getLast()[1] < cur[0]) out.add(cur);
        else out.getLast()[1] = Math.max(out.getLast()[1], cur[1]);
    }
    return out.toArray(new int[0][]);
}`,
      options: ['`[[1, 4], [5, 8]]`', '`[[1, 3], [5, 8]]`', '`[[1, 8]]`', '`[[1, 4], [5, 7], [6, 8]]`'],
      answer: 0,
      explain: '`[2, 3]` sits inside `[1, 4]` (the `max` keeps 4), and `[6, 8]` overlaps `[5, 7]`. The gap between 4 and 5 keeps two groups.',
    },
    {
      q: 'What does `minMeetingRooms` return for `[[1, 5], [2, 6], [5, 8], [6, 9], [8, 10]]`?',
      code: `int minMeetingRooms(int[][] intervals) {
    Arrays.sort(intervals, (x, y) -> Integer.compare(x[0], y[0]));
    var ends = new PriorityQueue<Integer>();
    for (int[] m : intervals) {
        if (!ends.isEmpty() && ends.peek() <= m[0]) ends.poll();
        ends.offer(m[1]);
    }
    return ends.size();
}`,
      options: ['1', '2', '3', '5'],
      answer: 1,
      explain: 'At most two meetings run at once. `[5, 8]` reuses the room freed at 5, `[6, 9]` the one freed at 6, `[8, 10]` the one freed at 8.',
    },
    {
      q: 'What does this return for `[[1, 100], [11, 22], [1, 11], [2, 12]]`?',
      code: `int eraseOverlapIntervals(int[][] intervals) {
    Arrays.sort(intervals, (x, y) -> Integer.compare(x[1], y[1]));
    int removed = 0, lastEnd = Integer.MIN_VALUE;
    for (int[] iv : intervals) {
        if (iv[0] >= lastEnd) lastEnd = iv[1];
        else removed++;
    }
    return removed;
}`,
      options: ['1', '2', '3', '0'],
      answer: 1,
      explain: 'Sorted by end: keep `[1, 11]`, drop `[2, 12]`, keep `[11, 22]` (touching is fine), drop `[1, 100]`.',
    },
    {
      q: 'This merge gives a wrong result for one input. Which?',
      code: `Arrays.sort(intervals, (x, y) -> Integer.compare(x[0], y[0]));
List<int[]> out = new ArrayList<>();
for (int[] cur : intervals) {
    if (out.isEmpty() || out.getLast()[1] < cur[0]) out.add(cur);
    else out.getLast()[1] = cur[1];
}`,
      options: ['`[[1, 10], [2, 3]]`', '`[[1, 3], [2, 6], [8, 10]]`', '`[[1, 4], [4, 5]]`', '`[[5, 6], [1, 2]]`'],
      answer: 0,
      explain: 'It overwrites the end instead of taking the max, so `[1, 10]` shrinks to `[1, 3]`. Use `Math.max(out.getLast()[1], cur[1])`.',
    },
    {
      q: 'A merge sorts with `(x, y) -> x[0] - y[0]`. Which input can it get wrong?',
      options: ['`[[-2000000000, 0], [2000000000, 2000000001]]`', '`[[1, 3], [2, 4]]`', '`[[-5, -1], [-3, 2]]`', '`[[5, 6], [1, 2]]`'],
      answer: 0,
      explain: '`-2000000000 - 2000000000` overflows to a positive int, so the comparator puts the larger start first and the merge goes wrong. `Integer.compare` never overflows.',
    },
    {
      q: 'This Meeting Rooms II returns 2 for `[[1, 5], [5, 10]]`, where a meeting ending at 5 frees the room for one starting at 5. What is wrong?',
      code: `for (int[] m : intervals) {
    if (!ends.isEmpty() && ends.peek() < m[0]) ends.poll();
    ends.offer(m[1]);
}`,
      options: ['`<` should be `<=`, so a room that ends exactly at the start is reused', 'The heap should be a max-heap', 'It should poll after offering', 'It should sort by end time'],
      answer: 0,
      explain: 'With `<`, the room ending at 5 is still treated as busy at 5. The boundary choice must match the problem\'s definition of overlap.',
    },
    {
      q: 'Why does Non-overlapping Intervals sort by **end** rather than by start?',
      options: ['Keeping the interval that ends first leaves the most room for the rest', 'Sorting by start is slower', 'Intervals are usually given sorted by end', 'It makes the overlap check use `<` instead of `<=`'],
      answer: 0,
      explain: 'An early-starting long interval like `[1, 100]` would block everything if chosen first. The earliest end can always replace the first pick of an optimal answer.',
    },
    {
      q: 'Why does sorting by start let Merge Intervals finish in one pass?',
      options: ['Later intervals start no earlier, so anything overlapping the current block must come next', 'Sorted intervals never overlap', 'Sorting groups intervals by length', 'It lets you binary search for each overlap'],
      answer: 0,
      explain: 'Once an interval starts after the current block ends, every later one does too, so the block is final.',
    },
    {
      q: 'In Meeting Rooms II, why is the heap a **min**-heap of end times?',
      options: ['The top is the room that frees up first; if even that one is busy, every room is', 'So the longest meeting is processed first', 'To keep the meetings sorted by start', 'A max-heap would use more memory'],
      answer: 0,
      explain: 'You only ever need to know whether any room is free, and the earliest end answers that in O(1) with `peek`.',
    },
  ],
  'ds-backtracking': [
    {
      q: 'Return **every** way to split a string into substrings that are all palindromes. Which technique fits best?',
      options: ['Backtracking: choose a palindromic prefix, recurse on the rest, undo', 'A 1D DP that counts the partitions', 'Greedy: always take the longest palindromic prefix', 'Sliding window'],
      answer: 0,
      explain: 'The output itself can be exponential, so you have to enumerate. A DP count gives the number but not the partitions; greedy misses most of them.',
    },
    {
      q: 'Return all orderings of `[1, 2, 3]`. How should the recursion track which elements are available?',
      options: ['A `boolean[] used` array, looping over all indices at every level', 'A `start` index that only moves forward', 'Sort the array and skip equal neighbours', 'A sliding window of size 3'],
      answer: 0,
      explain: 'A permutation can put any unused element next, including earlier ones. A forward-only `start` index generates combinations, not orderings.',
    },
    {
      q: 'Count the subsets of 200 numbers (each between 1 and 100) that sum to 5,000. Best approach?',
      options: ['0/1 knapsack DP over sums', 'Backtracking over all subsets with pruning', 'Greedy, largest numbers first', 'Sort, then two pointers'],
      answer: 0,
      explain: '2^200 subsets is far too many even with pruning. You only need a count and the sums are small, so the O(n · target) DP works.',
    },
    {
      q: 'Generating all subsets of n distinct elements, including copying each into the output. Time complexity?',
      options: ['O(n · 2^n)', 'O(2^n)', 'O(n!)', 'O(n²)'],
      answer: 0,
      explain: 'There are 2^n subsets and copying each costs up to O(n). You cannot do better, because that is the size of the output.',
    },
    {
      q: 'Generating all permutations of n distinct elements. Time complexity?',
      options: ['O(n · n!)', 'O(2^n)', 'O(n^2)', 'O(n · 2^n)'],
      answer: 0,
      explain: 'n! permutations, each O(n) to copy. For n = 10 that is already about 36 million element copies.',
    },
    {
      q: 'Subsets via backtracking. Extra space used besides the output list?',
      options: ['O(n)', 'O(2^n)', 'O(1)', 'O(n²)'],
      answer: 0,
      explain: 'The recursion is at most n deep and the shared `path` holds at most n elements.',
    },
    {
      q: 'What does `out.size()` end up as for `nums = [1, 2, 2]` (already sorted)?',
      code: `void backtrack(int[] nums, int start, List<Integer> path,
               List<List<Integer>> out) {
    out.add(new ArrayList<>(path));
    for (int i = start; i < nums.length; i++) {
        if (i > start && nums[i] == nums[i - 1]) continue;
        path.add(nums[i]);
        backtrack(nums, i + 1, path, out);
        path.removeLast();
    }
}`,
      options: ['6', '8', '5', '4'],
      answer: 0,
      explain: '`[]`, `[1]`, `[1,2]`, `[1,2,2]`, `[2]`, `[2,2]`. Without the skip there would be 8, with `[1,2]` and `[2]` appearing twice.',
    },
    {
      q: 'How many combinations does `combinationSum(new int[]{2, 3, 5}, 8)` return?',
      code: `void dfs(int[] c, int start, int remain,
         List<Integer> path, List<List<Integer>> out) {
    if (remain == 0) { out.add(new ArrayList<>(path)); return; }
    for (int i = start; i < c.length; i++) {
        if (c[i] > remain) break;
        path.add(c[i]);
        dfs(c, i, remain - c[i], path, out);
        path.removeLast();
    }
}`,
      options: ['2', '3', '4', '5'],
      answer: 1,
      explain: '`[2,2,2,2]`, `[2,3,3]` and `[3,5]`. Starting from `i` (not 0) means `[3,3,2]` is never built.',
    },
    {
      q: 'What does `count(4, 0, new HashSet<>(), new HashSet<>(), new HashSet<>())` return?',
      code: `int count(int n, int r, Set<Integer> cols,
          Set<Integer> d1, Set<Integer> d2) {
    if (r == n) return 1;
    int total = 0;
    for (int c = 0; c < n; c++) {
        if (cols.contains(c) || d1.contains(r - c) || d2.contains(r + c)) continue;
        cols.add(c); d1.add(r - c); d2.add(r + c);
        total += count(n, r + 1, cols, d1, d2);
        cols.remove(c); d1.remove(r - c); d2.remove(r + c);
    }
    return total;
}`,
      options: ['0', '1', '2', '4'],
      answer: 2,
      explain: 'This counts N-Queens solutions. A 4 × 4 board has two: queens in columns `1, 3, 0, 2` and its mirror `2, 0, 3, 1`.',
    },
    {
      q: 'What does `subsets([1, 2])` return with this code?',
      code: `void backtrack(int[] nums, int start, List<Integer> path,
               List<List<Integer>> out) {
    out.add(path);
    for (int i = start; i < nums.length; i++) {
        path.add(nums[i]);
        backtrack(nums, i + 1, path, out);
        path.removeLast();
    }
}`,
      options: ['`[[], [], [], []]`', '`[[], [1], [1, 2], [2]]`', '`[[1, 2], [1, 2], [1, 2], [1, 2]]`', '`[[1, 2]]`'],
      answer: 0,
      explain: 'All four entries are the same `path` object, which is empty once the search finishes. Add `new ArrayList<>(path)` instead.',
    },
    {
      q: 'Subsets II (input may contain duplicates) returns only `[[], [1]]` for `[1, 1]`, missing `[1, 1]`. What is wrong?',
      code: `Arrays.sort(nums);
// ...
for (int i = start; i < nums.length; i++) {
    if (i > 0 && nums[i] == nums[i - 1]) continue;
    path.add(nums[i]);
    backtrack(nums, i + 1, path, out);
    path.removeLast();
}`,
      options: ['The skip should test `i > start`, so equal values are only skipped at the same depth', 'The array should not be sorted', 'It should recurse with `i` instead of `i + 1`', '`continue` should be `break`'],
      answer: 0,
      explain: 'With `i > 0`, the second 1 is skipped even when it is the first choice at a deeper level, which is exactly how `[1, 1]` is built.',
    },
    {
      q: 'This permutations code returns only `[[1, 2, 3]]` for `[1, 2, 3]`. What is the bug?',
      code: `void permute(int[] nums, boolean[] used, List<Integer> path,
             List<List<Integer>> out) {
    if (path.size() == nums.length) { out.add(new ArrayList<>(path)); return; }
    for (int i = 0; i < nums.length; i++) {
        if (used[i]) continue;
        used[i] = true;
        path.add(nums[i]);
        permute(nums, used, path, out);
        path.removeLast();
    }
}`,
      options: ['`used[i]` is never reset to `false` after the recursive call', 'The base case should check `path.size() == 0`', 'The loop should start at a `start` index', 'It should add `path` without copying'],
      answer: 0,
      explain: 'Un-choose must undo every part of "choose". Once all `used` flags stay true, no other branch can place an element.',
    },
    {
      q: 'Why record `new ArrayList<>(path)` instead of `path` itself?',
      options: ['`path` is one shared list that keeps changing; a copy freezes the current answer', 'Copying is faster than adding a reference', 'Java lists cannot be nested without copying', 'It removes duplicates'],
      answer: 0,
      explain: 'Every add and remove later in the search would change the stored answer too. By the end the shared list is empty.',
    },
    {
      q: 'In Subsets II, why skip `nums[i] == nums[i - 1]` only when `i > start`?',
      options: ['Equal values chosen at the same depth produce identical subtrees; at a deeper depth they build new answers like `[1, 1]`', 'It avoids an index out of bounds at `i = 0`', 'It is faster than checking `i > 0`', 'Because the array is sorted in descending order'],
      answer: 0,
      explain: 'At one level, picking the first or the second `1` leads to the same results, so only the first is explored. Deeper down, the second `1` is a genuinely new choice.',
    },
    {
      q: 'In Combination Sum with sorted candidates, why is it safe to `break` (not just `continue`) when `c[i] > remain`?',
      options: ['Every later candidate is at least as large, so none of them can fit either', 'The recursion would otherwise run forever', 'Because each candidate may be used only once', 'Because `remain` can never be negative'],
      answer: 0,
      explain: 'Sorting makes the loop monotonic, so one failed candidate rules out the rest of that level. That pruning is why the sort is worth O(n log n).',
    },
  ],
}
