import type { Question } from '../../types.ts'

// Quiz questions for ds-dp, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'ds-dp-1d': [
    {
      q: 'Count the distinct ways to tile a 2 × n board with 1 × 2 dominoes. The first vertical domino leaves a 2 × (n-1) board; two horizontal ones leave 2 × (n-2). Which technique fits best?',
      options: ['1D DP with `dp[n] = dp[n-1] + dp[n-2]`', 'Greedy: place as many horizontal dominoes as possible', 'Sliding window over the board', 'Binary search on the number of dominoes'],
      answer: 0,
      explain: 'The answer for n is built from the answers for n-1 and n-2: the same recurrence as Climbing Stairs.',
    },
    {
      q: 'Fewest coins to make an amount, with coin values like `[1, 3, 4]`. Which approach is correct in general?',
      options: ['Take the largest coin that fits, repeat', '1D DP over amounts: `dp[a] = min(dp[a - c] + 1)`', 'Sort the coins and use two pointers', 'Binary search on the coin count'],
      answer: 1,
      explain: 'Greedy fails here: for 6 it picks 4 + 1 + 1 (3 coins) while 3 + 3 uses 2. DP tries every last coin for every amount.',
    },
    {
      q: 'A frog starts on stone 0 and can jump 1, 2 or 3 stones forward. Landing on stone i costs `cost[i]`. You want the minimum total cost to reach the last stone. Which state definition works?',
      options: ['`dp[i]` = minimum total cost to land on stone i', '`dp[i]` = number of jumps used to reach stone i', '`dp[i]` = `cost[i]`', '`dp[i]` = number of ways to reach stone i'],
      answer: 0,
      explain: 'The state must be the quantity you optimise. Then `dp[i] = cost[i] + min(dp[i-1], dp[i-2], dp[i-3])`.',
    },
    {
      q: 'Plain recursion with no cache: `ways(n) = ways(n - 1) + ways(n - 2)`. Time complexity?',
      options: ['O(n)', 'O(n log n)', 'O(n²)', 'Exponential, roughly O(2^n)'],
      answer: 3,
      explain: 'Each call branches into two and nothing is reused, so the call tree grows exponentially. A memo makes it O(n).',
    },
    {
      q: 'Bottom-up Coin Change with amount A and k coin types. Time complexity?',
      options: ['O(A + k)', 'O(A · k)', 'O(k^A)', 'O(A log k)'],
      answer: 1,
      explain: 'There are A + 1 states and each one tries all k coins.',
    },
    {
      q: 'Top-down House Robber with a memo array of size n. Space complexity, counting the call stack?',
      options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
      answer: 2,
      explain: 'The memo holds n entries and the recursion can go n calls deep. Both are O(n).',
    },
    {
      q: 'What does this print?',
      code: `int a = 1, b = 2;        // ways(1), ways(2)
for (int i = 3; i <= 5; i++) {
    int c = a + b;
    a = b;
    b = c;
}
System.out.println(b);`,
      options: ['5', '8', '13', '3'],
      answer: 1,
      explain: 'b goes 3, 5, 8 for steps 3, 4, 5. There are 8 ways to climb 5 stairs in steps of 1 or 2.',
    },
    {
      q: 'What does this print?',
      code: `int[] coins = {1, 3, 4};
int amount = 6;
int[] dp = new int[amount + 1];
Arrays.fill(dp, amount + 1);
dp[0] = 0;
for (int a = 1; a <= amount; a++)
    for (int c : coins)
        if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
System.out.println(dp[amount]);`,
      options: ['3', '2', '1', '7'],
      answer: 1,
      explain: '3 + 3 = 6 uses two coins. A greedy "largest first" would give 3 (4 + 1 + 1); the DP tries every last coin.',
    },
    {
      q: 'What does `decode("2611")` return?',
      code: `int decode(String s) {
    int n = s.length();
    int[] dp = new int[n + 1];
    dp[0] = 1;
    for (int i = 1; i <= n; i++) {
        if (s.charAt(i - 1) != '0') dp[i] += dp[i - 1];
        if (i >= 2) {
            int two = Integer.parseInt(s.substring(i - 2, i));
            if (two >= 10 && two <= 26) dp[i] += dp[i - 2];
        }
    }
    return dp[n];
}`,
      options: ['2', '3', '4', '5'],
      answer: 2,
      explain: '2-6-1-1, 26-1-1, 2-6-11, 26-11. Both "26" and "11" are valid two-digit codes, "61" is not.',
    },
    {
      q: 'This House Robber returns 22 for `[2, 7, 9, 3, 1]` instead of 12. What is wrong?',
      code: `int rob(int[] nums) {
    int prev2 = 0, prev1 = 0;
    for (int x : nums) {
        prev1 = Math.max(prev1, prev2 + x);
        prev2 = prev1;
    }
    return prev1;
}`,
      options: ['`prev2` is assigned the new `prev1`, so the old value is lost and adjacent houses get added', 'The loop should start from the second element', '`Math.max` should be `Math.min`', 'Both variables should start at `nums[0]`'],
      answer: 0,
      explain: 'Save the new value in a temporary first: `cur = max(...)`, then `prev2 = prev1`, then `prev1 = cur`. As written, every house gets added.',
    },
    {
      q: 'Which input makes this Coin Change return a wrong answer?',
      code: `int coinChange(int[] coins, int amount) {
    int[] dp = new int[amount + 1];
    Arrays.fill(dp, Integer.MAX_VALUE);
    dp[0] = 0;
    for (int a = 1; a <= amount; a++)
        for (int c : coins)
            if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
    return dp[amount] == Integer.MAX_VALUE ? -1 : dp[amount];
}`,
      options: ['`coins = [2], amount = 3`', '`coins = [1, 2, 5], amount = 11`', '`coins = [3], amount = 0`', '`coins = [1], amount = 5`'],
      answer: 0,
      explain: '`dp[1]` stays `MAX_VALUE`, and `dp[1] + 1` overflows to `Integer.MIN_VALUE`, which wins the `min` for `dp[3]`. Use `amount + 1` as the "impossible" marker.',
    },
    {
      q: 'This memoised House Robber gives correct answers but times out on one kind of input. Which?',
      code: `int[] memo = new int[n];   // all zeros
int rob(int[] nums, int i) {
    if (i < 0) return 0;
    if (memo[i] != 0) return memo[i];
    return memo[i] = Math.max(rob(nums, i - 1),
                              rob(nums, i - 2) + nums[i]);
}`,
      options: ['A long array of all zeros', 'A long array of positive numbers', 'An array of length 1', 'An array sorted in decreasing order'],
      answer: 0,
      explain: 'When the real answer is 0, the memo entry still looks "not computed", so every call recurses again and the run is exponential. Use -1 as the sentinel.',
    },
    {
      q: 'Why does House Robber II (houses in a circle) run the linear solution twice?',
      options: ['The first and last houses are adjacent; excluding one of them turns the circle back into a line', 'To check the answer is the same in both directions', 'Because the circular version needs O(n²) states', 'To handle negative values'],
      answer: 0,
      explain: 'Run on `nums[1..n-1]` and on `nums[0..n-2]` and take the max. Every valid robbery skips at least one of the two ends.',
    },
    {
      q: 'In Java, when should you prefer the bottom-up table over top-down recursion with a memo?',
      options: ['When n can be large, like 100,000, because deep recursion can throw `StackOverflowError`', 'When only a few states are reachable', 'When the recurrence is hard to see', 'When you need the answer for one state only'],
      answer: 0,
      explain: 'Java does not optimise tail calls, so recursion depth n can overflow the default stack. A loop has no depth limit.',
    },
    {
      q: 'When is the O(1) rolling-variables version possible?',
      options: ['When `dp[i]` depends on a fixed number of earlier states, like the last two', 'Whenever the answer is a single number', 'Only when the input is sorted', 'When the recurrence uses `min` instead of `max`'],
      answer: 0,
      explain: 'You keep only the states the recurrence reads. Coin Change reads `dp[a - c]` for any coin, so it needs the full array.',
    },
  ],
  'ds-dp-2d': [
    {
      q: 'Given `s1`, `s2` and `s3`, decide whether `s3` is formed by interleaving the characters of `s1` and `s2` in order. Which approach is reliable?',
      options: ['2D DP: `dp[i][j]` = can the first `i` of `s1` and `j` of `s2` form the first `i + j` of `s3`', 'Two pointers, always advancing whichever string matches the next char', 'Sliding window over `s3`', 'Sort all three strings and compare'],
      answer: 0,
      explain: 'When both strings match the next char, greedy two pointers must guess and can guess wrong. The DP tries both choices.',
    },
    {
      q: 'Return the longest palindromic substring using O(1) extra space. Which technique?',
      options: ['Expand outwards from each of the `2n - 1` centres', 'A `boolean[n][n]` table of "is s[i..j] a palindrome"', 'A sliding window that shrinks when the window stops being a palindrome', 'Reverse the string and take the longest common subsequence'],
      answer: 0,
      explain: 'The table works but is O(n²) space. Expanding from each centre is the same O(n²) time with constant space.',
    },
    {
      q: 'A grid of non-negative costs; you start top-left, move only right or down, and want the minimum total cost to the bottom-right. Best fit?',
      options: ['2D DP: `dp[r][c] = grid[r][c] + min(dp[r-1][c], dp[r][c-1])`', 'Greedy: always step to the cheaper neighbour', 'BFS for the fewest steps', 'Binary search on the answer'],
      answer: 0,
      explain: 'Moves are only right/down, so the table fills in one pass. Greedy can walk into an expensive corridor; BFS ignores costs, and every path has the same step count anyway.',
    },
    {
      q: 'Unique Paths on an m × n grid, keeping only one row of the table. Space complexity?',
      options: ['O(1)', 'O(n)', 'O(m · n)', 'O(m + n) for the recursion stack'],
      answer: 1,
      explain: 'Each row only reads the row above (now the same array) and the cell to its left, so one array of length n is enough.',
    },
    {
      q: 'Longest Palindromic Substring with expand-around-centre. Time complexity?',
      options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(n³)'],
      answer: 2,
      explain: 'There are `2n - 1` centres and each can expand up to O(n). Checking every substring separately would be O(n³).',
    },
    {
      q: 'Edit Distance between strings of length m and n, bottom-up. Time complexity?',
      options: ['O(m + n)', 'O(m · n)', 'O(2^(m+n))', 'O(m · n · min(m, n))'],
      answer: 1,
      explain: 'There are (m + 1)(n + 1) cells and each takes the min of three neighbours in O(1).',
    },
    {
      q: 'What does this print?',
      code: `int m = 3, n = 3;
int[] row = new int[n];
Arrays.fill(row, 1);
for (int r = 1; r < m; r++)
    for (int c = 1; c < n; c++)
        row[c] += row[c - 1];
System.out.println(row[n - 1]);`,
      options: ['4', '6', '9', '3'],
      answer: 1,
      explain: 'Rows go [1,1,1] → [1,2,3] → [1,3,6]. `row[c] += row[c - 1]` is "from above" plus "from the left".',
    },
    {
      q: 'What does `minDistance("abc", "yabd")` return, using the standard Edit Distance (insert, delete, replace)?',
      options: ['1', '2', '3', '4'],
      answer: 1,
      explain: 'Insert `y` at the front, then replace `c` with `d`. One edit cannot work: the lengths differ by one and the strings differ in more than one place.',
    },
    {
      q: 'What does this print?',
      code: `String s = "aaa";
int count = 0;
for (int c = 0; c < 2 * s.length() - 1; c++) {
    int l = c / 2, r = l + c % 2;
    while (l >= 0 && r < s.length() && s.charAt(l) == s.charAt(r)) {
        count++;
        l--;
        r++;
    }
}
System.out.println(count);`,
      options: ['3', '4', '6', '9'],
      answer: 2,
      explain: 'Three "a", two "aa" and one "aaa". Even `c` values are character centres, odd ones are the gaps between characters.',
    },
    {
      q: 'This longest-palindrome function returns a wrong answer for one input. Which?',
      code: `String longest(String s) {
    String best = "";
    for (int c = 0; c < s.length(); c++) {
        int l = c, r = c;
        while (l >= 0 && r < s.length()
               && s.charAt(l) == s.charAt(r)) { l--; r++; }
        if (r - l - 1 > best.length()) best = s.substring(l + 1, r);
    }
    return best;
}`,
      options: ['`"abba"`', '`"racecar"`', '`"a"`', '`"abc"`'],
      answer: 0,
      explain: 'It only expands from characters, so it never finds even-length palindromes. For `"abba"` it returns `"a"`. Also expand from each gap (`l = c, r = c + 1`).',
    },
    {
      q: 'This counts palindromic substrings but returns 3 for `"aba"` instead of 4. What is wrong?',
      code: `boolean[][] dp = new boolean[n][n];
for (int i = 0; i < n; i++) {
    for (int j = i; j < n; j++) {
        dp[i][j] = s.charAt(i) == s.charAt(j)
                && (j - i < 2 || dp[i + 1][j - 1]);
        if (dp[i][j]) count++;
    }
}`,
      options: ['`i` runs upwards, so `dp[i + 1][j - 1]` is read before it is filled', '`j - i < 2` should be `j - i < 3`', 'The table should be `(n + 1) × (n + 1)`', '`j` should start at `i + 1`'],
      answer: 0,
      explain: 'Row `i` needs row `i + 1`. Loop `i` from `n - 1` down to 0 (or fill by increasing length) and the dependency is ready.',
    },
    {
      q: 'What does `uniquePaths(3, 3)` return?',
      code: `int uniquePaths(int m, int n) {
    int[][] dp = new int[m][n];
    dp[0][0] = 1;
    for (int r = 1; r < m; r++)
        for (int c = 1; c < n; c++)
            dp[r][c] = dp[r - 1][c] + dp[r][c - 1];
    return dp[m - 1][n - 1];
}`,
      options: ['0', '6', '1', '4'],
      answer: 0,
      explain: 'The first row and first column are never set to 1, and the loops skip them, so every cell sums zeros. Base cases must cover the whole edge.',
    },
    {
      q: 'For two strings of lengths m and n, why size the table `(m + 1) × (n + 1)`?',
      options: ['Row 0 and column 0 represent empty prefixes, giving base cases without index -1 checks', 'Java arrays need one extra slot for the terminator', 'To leave room for the answer', 'It makes the algorithm faster'],
      answer: 0,
      explain: '`dp[i][0]` and `dp[0][j]` are the answers for "one string is empty", which every recurrence eventually reaches.',
    },
    {
      q: 'In the one-row Edit Distance, why save the old `dp[j]` into a `diag` variable before overwriting it?',
      options: ['The next cell needs it as its diagonal `dp[i-1][j-1]`, and `dp[j - 1]` already holds the new row', 'To undo the write if the characters match', 'To keep the array sorted', 'Java forbids reading and writing the same index in one expression'],
      answer: 0,
      explain: 'Before the write, `dp[j]` is `dp[i-1][j]`. For column `j + 1` that value is the up-left neighbour, and it would otherwise be lost.',
    },
    {
      q: 'Why does expand-around-centre use `2n - 1` centres rather than `n`?',
      options: ['Even-length palindromes are centred between two characters, so the `n - 1` gaps are centres too', 'Each character is checked twice for safety', 'To cover both reading directions', 'The last character needs two passes'],
      answer: 0,
      explain: '`"abba"` has no middle character; its centre is the gap between the two `b`s.',
    },
  ],
  'ds-knapsack': [
    {
      q: 'Split an array of positive integers into two groups so the difference between their sums is as small as possible. Which approach fits?',
      options: ['0/1 knapsack over reachable sums, then take the reachable sum closest to `total / 2`', 'Greedy: sort descending, add each number to the currently smaller group', 'Sort and use two pointers from both ends', 'Sliding window for the subarray closest to `total / 2`'],
      answer: 0,
      explain: 'The groups are subsets, not subarrays, and greedy assignment has counter-examples (`[3, 3, 2, 2, 2]`). Subset-sum DP checks every reachable sum.',
    },
    {
      q: 'Count the ways to make an amount from unlimited coins, where `1 + 2` and `2 + 1` count as the same way. Which loop structure?',
      options: ['Coins in the outer loop, amounts upwards in the inner loop', 'Amounts in the outer loop, coins in the inner loop', 'Coins in the outer loop, amounts downwards in the inner loop'],
      answer: 0,
      explain: 'Coins outer adds each coin in a fixed order, so each combination is built once. Amounts outer counts orders separately; a downward loop forbids reuse.',
    },
    {
      q: 'Assign `+` or `-` to every number so the expression equals `target`; count the assignments. What is the standard reduction?',
      options: ['Count subsets with sum `(total + target) / 2`', 'Count subsets with sum `target`', 'Find the longest subarray with sum `target`', 'Sort and count pairs summing to `target`'],
      answer: 0,
      explain: 'With `P` the plus-set and `N` the minus-set, `P - N = target` and `P + N = total`, so `P = (total + target) / 2`.',
    },
    {
      q: 'Partition Equal Subset Sum with n numbers whose total is S. Time complexity of the DP?',
      options: ['O(n · S)', 'O(2^n)', 'O(n log n)', 'O(S)'],
      answer: 0,
      explain: 'n items × about S / 2 capacities, O(1) per cell. Brute force over subsets would be O(2^n).',
    },
    {
      q: 'A 0/1 knapsack with n items and capacity T, rolled into one array. Space complexity?',
      options: ['O(T)', 'O(n · T)', 'O(n)', 'O(1)'],
      answer: 0,
      explain: 'One array indexed by capacity. Each item\'s pass overwrites it in place.',
    },
    {
      q: 'Subset sum with n = 20 numbers and a target up to 10^9. Which is the practical choice?',
      options: ['Enumerate all 2^20 subsets (about a million)', 'The O(n · T) table, about 2 × 10^10 cells', 'Sort and binary search', 'Greedy largest-first'],
      answer: 0,
      explain: 'The table is pseudo-polynomial: huge T makes it impossible. With small n, 2^n search (or meet-in-the-middle) wins.',
    },
    {
      q: 'What does `countSubsets(new int[]{1, 1, 2}, 2)` return?',
      code: `int countSubsets(int[] nums, int target) {
    int[] dp = new int[target + 1];
    dp[0] = 1;
    for (int w : nums)
        for (int c = target; c >= w; c--)
            dp[c] += dp[c - w];
    return dp[target];
}`,
      options: ['1', '2', '3', '4'],
      answer: 1,
      explain: '`{1, 1}` and `{2}`. The two 1s are different elements, and the downward loop uses each element at most once.',
    },
    {
      q: 'What does this print?',
      code: `int[] coins = {1, 2};
int amount = 3;
int[] dp = new int[amount + 1];
dp[0] = 1;
for (int w : coins)
    for (int c = w; c <= amount; c++)
        dp[c] += dp[c - w];
System.out.println(dp[amount]);`,
      options: ['1', '2', '3', '4'],
      answer: 1,
      explain: 'Upward loop = unbounded, coins outer = combinations: `1+1+1` and `1+2`.',
    },
    {
      q: 'What does this print?',
      code: `int[] coins = {1, 2};
int amount = 3;
int[] dp = new int[amount + 1];
dp[0] = 1;
for (int a = 1; a <= amount; a++)
    for (int c : coins)
        if (c <= a) dp[a] += dp[a - c];
System.out.println(dp[amount]);`,
      options: ['2', '3', '4', '1'],
      answer: 1,
      explain: 'Amounts outer counts ordered sequences: `1+1+1`, `1+2` and `2+1`. That is Combination Sum IV, not Coin Change II.',
    },
    {
      q: 'This `canPartition` gives a wrong answer for one input. Which?',
      code: `boolean canPartition(int[] nums) {
    int total = 0;
    for (int x : nums) total += x;
    if (total % 2 != 0) return false;
    int half = total / 2;
    boolean[] dp = new boolean[half + 1];
    dp[0] = true;
    for (int x : nums)
        for (int c = x; c <= half; c++)
            dp[c] = dp[c] || dp[c - x];
    return dp[half];
}`,
      options: ['`[1, 3]`', '`[1, 5, 11, 5]`', '`[1, 2, 3, 5]`', '`[2, 2]`'],
      answer: 0,
      explain: 'The upward loop lets the `1` be used twice, so sum 2 looks reachable and it returns `true`. Loop `c` from `half` down to `x`.',
    },
    {
      q: 'Coin Change II (combinations) code returns 3 for `coins = [1, 2], amount = 3`; the expected answer is 2. What is wrong?',
      code: `for (int a = 1; a <= amount; a++)
    for (int c : coins)
        if (c <= a) dp[a] += dp[a - c];`,
      options: ['The loops are nested the wrong way: with amounts outer, `1 + 2` and `2 + 1` are both counted', '`dp[0]` should be 0', 'The inner loop must run downwards', '`c <= a` should be `c < a`'],
      answer: 0,
      explain: 'Put coins in the outer loop so each combination is built in one fixed coin order.',
    },
    {
      q: 'This Target Sum returns a wrong count for one input. Which?',
      code: `int findTargetSumWays(int[] nums, int target) {
    int total = 0;
    for (int x : nums) total += x;
    if (Math.abs(target) > total) return 0;
    int p = (total + target) / 2;
    int[] dp = new int[p + 1];
    dp[0] = 1;
    for (int x : nums)
        for (int c = p; c >= x; c--) dp[c] += dp[c - x];
    return dp[p];
}`,
      options: ['`nums = [1, 1, 1], target = 2`', '`nums = [1, 1, 1, 1, 1], target = 3`', '`nums = [1], target = 1`', '`nums = [2, 3], target = 1`'],
      answer: 0,
      explain: '`total + target = 5` is odd, so no assignment works, but `5 / 2` rounds to 2 and it returns 3. Add `if ((total + target) % 2 != 0) return 0`.',
    },
    {
      q: 'Why does the 1D 0/1 knapsack loop over capacities from high to low?',
      options: ['So `dp[c - w]` still holds the value from before this item, and each item is used at most once', 'Larger capacities are more likely to be the answer, so it finishes sooner', 'It avoids an `ArrayIndexOutOfBoundsException`', 'It is needed to count combinations rather than permutations'],
      answer: 0,
      explain: 'Low to high would read a `dp[c - w]` already updated with this item, which means using it again: the unbounded variant.',
    },
    {
      q: 'Why is Partition Equal Subset Sum the same as "find a subset summing to `total / 2`"?',
      options: ['If one subset sums to half, the remaining elements sum to the other half automatically', 'Because the array can be sorted first', 'Because both halves must have the same number of elements', 'Because the middle element splits the array'],
      answer: 0,
      explain: 'You only need to choose one side. The complement is the other side, with sum `total - total / 2`.',
    },
    {
      q: 'Why does putting coins in the outer loop count combinations rather than permutations?',
      options: ['All uses of coin 1 are added before coin 2 is considered, so every combination is built in one fixed coin order', 'Because the outer loop runs fewer times', 'Because each coin can only be used once that way', 'Because `dp[0] = 1` removes duplicates'],
      answer: 0,
      explain: 'A sum like `2 + 1` can never be formed as "2 first, then 1", since coin 1 was already processed when coin 2 arrives.',
    },
  ],
  'ds-subsequences': [
    {
      q: 'Envelopes `(w, h)` fit inside each other only if both dimensions are strictly smaller. Find the longest chain of nested envelopes. Which approach?',
      options: ['Sort by width ascending (height descending on ties), then LIS on the heights', 'Sort by area and take the longest run', 'Greedy: always pick the smallest envelope that fits', 'LCS of the widths and heights'],
      answer: 0,
      explain: 'Sorting fixes one dimension, so the problem becomes LIS on the other. Descending heights on equal widths stop two same-width envelopes from chaining.',
    },
    {
      q: 'Find the minimum number of character deletions (from either string) that make two strings equal. Which quantity gives the answer?',
      options: ['`m + n - 2 * LCS(a, b)`', '`EditDistance(a, b)`', '`m + n - 2 * LongestCommonSubstring(a, b)`', '`|m - n|`'],
      answer: 0,
      explain: 'You keep the longest common subsequence and delete everything else from both strings. Edit distance also allows replacements, so it can be smaller.',
    },
    {
      q: 'Decide whether a string can be split into a sequence of words from a dictionary (words can repeat). Best fit?',
      options: ['Prefix DP: `dp[i]` = the first i chars can be split', 'Greedy: repeatedly take the longest dictionary word that matches', 'Two pointers from both ends', 'Sort the dictionary and binary search each character'],
      answer: 0,
      explain: 'Greedy can commit to a word that blocks the rest of the string. The prefix DP tries every last word.',
    },
    {
      q: 'Time complexity of LIS with the `tails` array and binary search?',
      options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(n² log n)'],
      answer: 1,
      explain: 'One binary search over `tails` (at most n long) per element.',
    },
    {
      q: 'LCS of strings of length m and n, keeping only the previous row. Time and space?',
      options: ['O(m · n) time, O(n) space', 'O(m + n) time, O(1) space', 'O(m · n) time, O(1) space', 'O((m + n) log n) time, O(n) space'],
      answer: 0,
      explain: 'Every cell is still computed once; each row only reads the one above, so one row (plus a diagonal variable) is enough.',
    },
    {
      q: 'Word Break checking every split point `j < i`, with no limit on word length, counting the cost of building and hashing each substring. Worst-case time?',
      options: ['O(n)', 'O(n²)', 'O(n³)', 'O(2^n)'],
      answer: 2,
      explain: 'O(n²) pairs `(j, i)`, and `s.substring(j, i)` plus its hash costs up to O(n). Capping `i - j` at the longest word length L gives O(n² · L) or better.',
    },
    {
      q: 'After this runs on `[3, 1, 4, 1, 5, 9, 2, 6]`, what is in `tails[0..size)`?',
      code: `int[] tails = new int[nums.length];
int size = 0;
for (int x : nums) {
    int lo = 0, hi = size;
    while (lo < hi) {
        int mid = (lo + hi) >>> 1;
        if (tails[mid] < x) lo = mid + 1;
        else hi = mid;
    }
    tails[lo] = x;
    if (lo == size) size++;
}`,
      options: ['`[1, 2, 5, 6]`', '`[1, 4, 5, 9]`', '`[3, 4, 5, 9]`', '`[1, 4, 5, 6]`'],
      answer: 0,
      explain: 'The 2 replaces the 4 and the 6 replaces the 9. The length 4 is right, but `[1, 2, 5, 6]` is not a real subsequence: 2 comes after 5 in the input.',
    },
    {
      q: 'What is `lcs("AGGTAB", "GXTXAYB")`?',
      code: `int lcs(String a, String b) {
    int[][] dp = new int[a.length() + 1][b.length() + 1];
    for (int i = 1; i <= a.length(); i++)
        for (int j = 1; j <= b.length(); j++)
            dp[i][j] = a.charAt(i - 1) == b.charAt(j - 1)
                ? dp[i - 1][j - 1] + 1
                : Math.max(dp[i - 1][j], dp[i][j - 1]);
    return dp[a.length()][b.length()];
}`,
      options: ['3', '4', '5', '2'],
      answer: 1,
      explain: '`GTAB` appears in order in both strings.',
    },
    {
      q: 'For `s = "catsandog"` and the dictionary `{cats, dog, sand, and, cat}`, how many entries of `dp` end up `true`?',
      code: `boolean[] dp = new boolean[s.length() + 1];
dp[0] = true;
for (int i = 1; i <= s.length(); i++)
    for (int j = 0; j < i; j++)
        if (dp[j] && dict.contains(s.substring(j, i))) {
            dp[i] = true;
            break;
        }`,
      options: ['3', '4', '5', '10'],
      answer: 1,
      explain: '`dp[0]`, `dp[3]` ("cat"), `dp[4]` ("cats") and `dp[7]` ("cat sand" or "cats and"). "og" and "sandog" never match, so `dp[9]` is false.',
    },
    {
      q: 'This O(n²) LIS gives a wrong answer for one input. Which?',
      code: `int lengthOfLIS(int[] nums) {
    int n = nums.length;
    int[] dp = new int[n];
    for (int i = 0; i < n; i++) {
        dp[i] = 1;
        for (int j = 0; j < i; j++)
            if (nums[j] < nums[i]) dp[i] = Math.max(dp[i], dp[j] + 1);
    }
    return dp[n - 1];
}`,
      options: ['`[5, 6, 1]`', '`[1, 2, 3]`', '`[3, 2, 1]`', '`[2, 2, 3]`'],
      answer: 0,
      explain: '`dp[i]` is the LIS ending at i. `[5, 6]` has length 2, but the last element 1 has `dp = 1`. Return the max over all `dp[i]`.',
    },
    {
      q: 'In the `tails` version of LIS, the comparison was changed to `if (tails[mid] <= x) lo = mid + 1;`. Which input now gives a wrong answer for strictly increasing LIS?',
      options: ['`[7, 7, 7]`', '`[1, 2, 3]`', '`[3, 2, 1]`', '`[10, 9, 2, 5, 3, 7, 101, 18]`'],
      answer: 0,
      explain: 'That is an upper bound: an equal value appends instead of replacing, so `[7, 7, 7]` returns 3 (the non-decreasing length). Inputs without duplicates are unaffected.',
    },
    {
      q: 'This is meant to return the length of the longest common **substring**. For `"abcde"` and `"ace"` it returns 3 instead of 1. What is wrong?',
      code: `for (int i = 1; i <= m; i++)
    for (int j = 1; j <= n; j++) {
        if (a.charAt(i - 1) == b.charAt(j - 1))
            dp[i][j] = dp[i - 1][j - 1] + 1;
        else
            dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
        best = Math.max(best, dp[i][j]);
    }`,
      options: ['On a mismatch it should set `dp[i][j] = 0`, because a substring must be contiguous', 'The match case should be `dp[i - 1][j] + 1`', '`best` should only be read at `dp[m][n]`', 'The loops should start at 0'],
      answer: 0,
      explain: 'Carrying the max forward is the subsequence (LCS) recurrence. For substrings, a mismatch breaks the run, so it resets.',
    },
    {
      q: 'Why does patience sorting keep the **smallest** tail for each length?',
      options: ['A smaller tail can be extended by more of the numbers still to come', 'It keeps the array small', 'Binary search only works on the smallest values', 'It reconstructs the actual subsequence'],
      answer: 0,
      explain: 'Any number that extends a run ending in 5 also extends a run of the same length ending in 3, but not the other way round.',
    },
    {
      q: 'Why is the O(n²) LIS state "longest subsequence **ending at** i" rather than "longest subsequence within the first i elements"?',
      options: ['To extend a subsequence you must know its last value; "ending at i" pins that value to `nums[i]`', 'It uses less memory', 'It avoids sorting the input', 'It makes the answer `dp[n - 1]`'],
      answer: 0,
      explain: 'The recurrence checks `nums[j] < nums[i]`, which only makes sense when `dp[j]` ends at `nums[j]`. The price is taking a max over all i at the end.',
    },
    {
      q: 'Why does greedy longest-match fail for Word Break with `s = "cars"` and dictionary `{car, ca, rs}`?',
      options: ['It takes "car", leaving "s", which is not a word; the valid split is "ca" + "rs"', 'It takes "ca" and then fails on "rs"', 'It loops forever on repeated words', 'It cannot handle words that share a prefix'],
      answer: 0,
      explain: 'A locally longest word can block the rest. The DP considers every possible last word, so `dp[4]` becomes true through `dp[2]`.',
    },
  ],
}
