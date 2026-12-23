## The idea

Knapsack is the family of problems where you pick items, each with a size (weight, value, coin face), to hit or stay under a capacity. The state is **(items considered so far, capacity used)**, so the table is `dp[i][c]`. Two variants cover almost every interview question:

- **0/1 knapsack**: each item is used at most once. "Can a subset of `nums` sum to `target`?"
- **Unbounded knapsack**: each item can be used any number of times. "Fewest coins that make the amount", "ways to make the amount".

The 2D recurrence for 0/1 "can we reach sum `c`":

```text
dp[i][c] = dp[i-1][c]              skip item i
        || dp[i-1][c - w[i]]       take item i (once), from the previous row
```

Row `i` only reads row `i - 1`, so you can roll it into a single array `dp[c]`. The catch is the **direction of the inner loop**:

```text
0/1:        for c = target down to w     dp[c - w] is still last row's value
unbounded:  for c = w up to target       dp[c - w] may already include this item
```

Going downwards, when you write `dp[c]` the smaller index `dp[c - w]` has not been touched in this pass, so it still means "without this item". Going upwards, `dp[c - w]` was already updated in this pass, so it may already contain the item, which is exactly "use it again".

The loop **nesting** matters too when you count. For Coin Change II (number of combinations):

- **Coins outer, amounts inner**: each coin is introduced once, so `1 + 2` and `2 + 1` are counted as the same combination.
- **Amounts outer, coins inner**: every order is counted separately. That is Combination Sum IV (permutations).

## Spot it in a problem

- "Choose a subset of the numbers so that the sum equals / is at most X."
- "Split the array into two groups with equal sum" or "minimum difference between two groups".
- "Assign `+` or `-` to each number to reach a target": rewrite it as a subset sum.
- "Coins / items can be reused" (unbounded) versus "each element once" (0/1).
- A capacity small enough to index an array (say up to 10^4).

## The template

```java
// 0/1 knapsack, rolled to one row. Counts subsets of nums that sum to target.
int countSubsets(int[] nums, int target) {
    int[] dp = new int[target + 1];
    dp[0] = 1;                                   // the empty subset makes sum 0
    for (int w : nums) {                          // items outer
        for (int c = target; c >= w; c--) {      // DOWNWARDS: each item at most once
            dp[c] += dp[c - w];
        }
    }
    return dp[target];
}

// Unbounded: identical except the inner loop runs upwards.
// for (int c = w; c <= target; c++) dp[c] += dp[c - w];
```

Swap `+=` for `||` to get "is it possible", or for `Math.min(dp[c], dp[c - w] + 1)` to get "fewest items".

## Worked example

**Partition Equal Subset Sum**: can `nums` be split into two subsets with equal sums?

1. If the total is odd, no. Otherwise the question becomes "is there a subset summing to `total / 2`?" The other subset is then automatically the other half.
2. State: `dp[c]` = some subset of the items seen so far sums to `c`.
3. Base: `dp[0] = true`.
4. Each number is used at most once, so this is 0/1: loop `c` downwards.
5. Stop early once `dp[half]` becomes true.

```java
boolean canPartition(int[] nums) {
    int total = 0;
    for (int x : nums) total += x;
    if (total % 2 != 0) return false;
    int half = total / 2;
    boolean[] dp = new boolean[half + 1];
    dp[0] = true;
    for (int x : nums) {
        for (int c = half; c >= x; c--) {
            dp[c] = dp[c] || dp[c - x];
        }
        if (dp[half]) return true;
    }
    return dp[half];
}
```

`[1, 5, 11, 5]` gives `true` (`11` and `1 + 5 + 5`); `[1, 2, 3, 5]` gives `false` (total 11 is odd).

**Target Sum** reduces the same way: if `P` is the set with `+` and `N` the set with `-`, then `P - N = target` and `P + N = total`, so `P = (total + target) / 2`. Count subsets that sum to `P` with the template. If `total + target` is odd or `|target| > total`, the answer is 0.

## Complexity

| Problem | Time | Space | Why |
|---|---|---|---|
| 0/1 or unbounded, full table | O(n · T) | O(n · T) | n items × T capacities |
| Rolled to one row | O(n · T) | O(T) | each row only reads the previous one |
| Partition Equal Subset Sum | O(n · S) | O(S) | S = total / 2 |
| Coin Change II | O(k · A) | O(A) | k coins × A amounts |

This is **pseudo-polynomial**: it depends on the numeric value `T`, not only on `n`. With `T` around 10^9 the table is too big, and you fall back to search or meet-in-the-middle.

## Common mistakes

- **Upward inner loop on a 0/1 problem.** The same item gets reused; `[1]` with target 2 "succeeds".
- **Wrong nesting in Coin Change II.** Amounts outer, coins inner counts `1 + 2` and `2 + 1` twice.
- **Forgetting `dp[0] = 1` (or `true`).** Every count is then 0.
- **Skipping the parity / range check in Target Sum.** `(total + target) / 2` on an odd number silently rounds down; a negative index throws.
- **Integer overflow in counts.** Number-of-ways tables can grow fast; check the constraints, use `long` if needed.

## Interview tips

- Say the reduction out loud: "equal partition is subset sum to half the total", "Target Sum is subset sum to `(total + target) / 2`". Interviewers listen for that step.
- When you roll to 1D, explain the loop direction in one sentence. It is the most common follow-up question on this topic.
- Mention pseudo-polynomial time and ask about the value range. It shows you know when the table stops being practical.
- Combinations versus permutations: confirm which one the problem wants before you pick the loop nesting.

## Practise it

Find them in the Problems tab.

- **Partition Equal Subset Sum**: the worked example; 0/1, boolean table.
- **Coin Change**: unbounded, `min` instead of `||`.
- **Coin Change II**: unbounded count; coins outer so combinations are not double-counted.
- **Target Sum**: algebra turns it into a 0/1 count of subsets.
