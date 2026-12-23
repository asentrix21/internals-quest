## The idea

Dynamic programming is recursion that remembers. You solve a problem by combining answers to smaller versions of the same problem, and you store each smaller answer so you never compute it twice.

Take climbing stairs: you can climb 1 or 2 steps at a time, so the ways to reach step `n` are `ways(n - 1) + ways(n - 2)`. Written as plain recursion, the same calls repeat over and over:

```text
                 ways(5)
               /         \
          ways(4)       ways(3)      <- ways(3) is computed twice,
          /     \        /    \         ways(2) three times...
     ways(3)  ways(2) ways(2) ways(1)
```

That tree grows like `2^n`. There are only `n` distinct subproblems, though, so if you cache each one the whole thing costs O(n).

Every DP answer has three parts. Say them out loud in this order:

1. **State**: what `dp[i]` means, in one sentence. "`dp[i]` = the most money you can rob from houses `0..i`."
2. **Recurrence**: how `dp[i]` is built from smaller states. "Either skip house `i` (`dp[i-1]`) or rob it (`dp[i-2] + nums[i]`)."
3. **Base case**: the smallest states you know without thinking. "`dp[0] = nums[0]`."

You can then write it three ways:

| Style | How | When to use it |
|---|---|---|
| Top-down memo | recursion + a `HashMap` or array cache | fastest to write from the recurrence; only visits states you need |
| Bottom-up table | a loop that fills `dp[0..n]` in order | no recursion depth limit, easy to reason about the fill order |
| Rolling variables | keep only the last one or two values | when `dp[i]` depends on a fixed number of previous states: O(1) space |

## Spot it in a problem

- "How many ways…", "minimum cost to…", "maximum amount…", "is it possible to…".
- A choice at each step (take or skip, 1 step or 2, which coin) where the choices interact.
- Greedy feels tempting but you can find a counter-example.
- The brute force is a recursion that revisits the same arguments.
- Input is a single sequence (array or string) and the answer for a prefix helps the answer for a longer prefix.

**Finding the state in an interview**: write the brute-force recursion first. Whatever changes between calls (usually an index, sometimes an index plus a small flag) is your state. If the arguments are one integer, you have a 1D DP.

## The template

```java
// Bottom-up 1D DP. Fill dp[] in an order where every dependency is already computed.
int solve(int[] nums) {
    int n = nums.length;
    if (n == 0) return 0;                  // guard the empty input
    int[] dp = new int[n];                 // dp[i] = answer for the prefix ending at i
    dp[0] = nums[0];                       // base case(s)
    for (int i = 1; i < n; i++) {
        int prev2 = i >= 2 ? dp[i - 2] : 0;
        dp[i] = Math.max(dp[i - 1], prev2 + nums[i]);   // the recurrence
    }
    return dp[n - 1];                      // the state that answers the question
}

// Top-down version of the same recurrence. memo[] filled with -1 means "not computed".
int rob(int[] nums, int i, int[] memo) {
    if (i < 0) return 0;
    if (memo[i] != -1) return memo[i];
    return memo[i] = Math.max(rob(nums, i - 1, memo), rob(nums, i - 2, memo) + nums[i]);
}
```

## Worked example

**House Robber**: houses in a row hold `nums[i]` money. You can't rob two adjacent houses. Return the most you can take.

1. Brute force: at house `i`, rob it (then skip `i - 1`) or skip it. The changing argument is `i`, so the state is `dp[i]` = best total from houses `0..i`.
2. Recurrence: `dp[i] = max(dp[i - 1], dp[i - 2] + nums[i])`.
3. Base cases: `dp[-1] = 0` (no houses), `dp[0] = nums[0]`.
4. `dp[i]` only reads the two previous values, so replace the array with two variables, `prev2` and `prev1`, and slide them forward.

```java
int rob(int[] nums) {
    int prev2 = 0;              // best up to house i - 2
    int prev1 = 0;              // best up to house i - 1
    for (int x : nums) {
        int cur = Math.max(prev1, prev2 + x);
        prev2 = prev1;
        prev1 = cur;
    }
    return prev1;
}
```

`rob([2, 7, 9, 3, 1])` walks through `2, 7, 11, 11, 12` and returns `12` (houses 0, 2 and 4).

**Coin Change** is the same idea with a different recurrence: `dp[a]` = fewest coins that make amount `a`, `dp[a] = min over coins c of dp[a - c] + 1`, base `dp[0] = 0`, and an "impossible" marker (`amount + 1`) for unreachable amounts. **Decode Ways** reads one or two characters back: `dp[i] = (s[i-1] != '0' ? dp[i-1] : 0) + (s[i-2..i-1] in 10..26 ? dp[i-2] : 0)`.

## Complexity

| Approach | Time | Space | Why |
|---|---|---|---|
| Plain recursion | O(2^n) | O(n) | each call branches twice; stack depth n |
| Memo or table | O(n) | O(n) | n states, O(1) work each |
| Rolling variables | O(n) | O(1) | only the last two states are kept |
| Coin Change | O(amount × coins) | O(amount) | each amount tries every coin |

General rule: **time = number of states × work per state**.

## Common mistakes

- **Forgetting the empty or single-element case.** `dp[1] = max(nums[0], nums[1])` throws on a one-house input.
- **Updating rolling variables in the wrong order.** Writing `prev1 = cur` before `prev2 = prev1` loses the old value.
- **Using `Integer.MAX_VALUE` as "impossible" and then adding 1.** It overflows to a negative number and wins every `min`. Use `amount + 1`.
- **Off-by-one between `dp` index and string index.** In Decode Ways, `dp[i]` usually means "first `i` characters", so the current char is `s.charAt(i - 1)`.
- **Memoising with a sentinel that is a real answer.** If 0 is a valid result, initialise the memo with -1, not 0.

## Interview tips

- Start with the brute-force recursion out loud, point at the repeated calls, then say "these overlap, so I'll cache them". That shows you understand why DP applies.
- State the meaning of `dp[i]` in one sentence before writing any loop. Most DP bugs come from a fuzzy state.
- Offer the space optimisation as a follow-up: "This is O(n) space; since `dp[i]` only needs the last two, I can make it O(1)."
- Expect "what if houses are in a circle?" (House Robber II): run the linear version twice, once without the first house and once without the last.

## Practise it

Find them in the Problems tab.

- **Climbing Stairs**: the Fibonacci recurrence; base cases `ways(1) = 1`, `ways(2) = 2`.
- **Min Cost Climbing Stairs**: same shape, `min` instead of `+`, and you may start at step 0 or 1.
- **House Robber**: the worked example.
- **House Robber II**: circular street; two linear passes.
- **Decode Ways**: one- and two-character lookback; zeros are the trap.
- **Coin Change**: unbounded choices per amount; needs an "impossible" marker.
- **Maximum Product Subarray**: track both the max and the min ending here, because a negative flips them.
