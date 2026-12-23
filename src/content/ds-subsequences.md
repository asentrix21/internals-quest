## The idea

A **subsequence** keeps elements in order but may skip any of them: `ace` is a subsequence of `abcde`. A **substring** (or subarray) must be contiguous: `bcd` is, `ace` is not. That one word changes the DP:

- Substring problems usually track "the best run **ending exactly here**" and reset when the run breaks.
- Subsequence problems carry the best answer forward even when the current element is skipped.

Two classics cover most interview questions.

**Longest Increasing Subsequence (LIS).** State: `dp[i]` = length of the longest increasing subsequence that **ends at** `nums[i]`. Recurrence: `dp[i] = 1 + max(dp[j])` over `j < i` with `nums[j] < nums[i]`. The answer is the max over all `i`, not `dp[n - 1]`. That is O(n²).

The O(n log n) version is **patience sorting**. Keep an array `tails` where `tails[k]` is the smallest possible tail of an increasing subsequence of length `k + 1`. `tails` is always sorted, so for each number you binary search for the first tail `>= x` and replace it, or append if `x` is bigger than every tail.

```text
nums:  10  9  2  5  3  7  101  18
tails: [10] [9] [2] [2,5] [2,3] [2,3,7] [2,3,7,101] [2,3,7,18]   length 4
```

`tails` is not itself a valid LIS; only its length is guaranteed.

**Longest Common Subsequence (LCS).** State: `dp[i][j]` = LCS of the first `i` chars of `a` and the first `j` chars of `b`. If the last chars match, `dp[i][j] = dp[i-1][j-1] + 1`. Otherwise drop one of them: `max(dp[i-1][j], dp[i][j-1])`.

**Word Break** is a related prefix DP: `dp[i]` = "the first `i` characters can be split into dictionary words". `dp[i]` is true if some `j < i` has `dp[j]` true and `s[j..i)` in the dictionary.

## Spot it in a problem

- "Longest / count of subsequences" with an order constraint (increasing, common to two strings, matching a pattern).
- "Delete the fewest characters so that…": often `length - LCS` or `n - LIS`.
- Pairs that must nest (envelopes, boxes): sort by one dimension, then LIS on the other.
- "Can the string be segmented into…": prefix DP like Word Break.
- n up to 10^5 with "longest increasing": O(n²) is too slow, use patience sorting.

## The template

```java
// LCS: two-string prefix DP. Works for "common", "matching", "deleting" variants.
int lcs(String a, String b) {
    int m = a.length(), n = b.length();
    int[][] dp = new int[m + 1][n + 1];          // row/col 0 = empty prefix = 0
    for (int i = 1; i <= m; i++) {
        for (int j = 1; j <= n; j++) {
            if (a.charAt(i - 1) == b.charAt(j - 1)) dp[i][j] = dp[i - 1][j - 1] + 1;
            else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
        }
    }
    return dp[m][n];
}
```

## Worked example

**Longest Increasing Subsequence**: return the length of the longest strictly increasing subsequence of `nums`.

1. O(n²) first: `dp[i]` = LIS ending at `i`. Every `dp[i]` starts at 1 (the element alone). For each `j < i` with `nums[j] < nums[i]`, try `dp[j] + 1`.
2. Faster: notice that for a given length, only the **smallest tail** matters. A smaller tail can be extended by more future numbers.
3. Keep `tails` sorted. For each `x`, find the leftmost index with `tails[k] >= x` (lower bound). Replace it with `x`, or append when `k == size`.
4. The answer is `size`.

Using `>=` (lower bound) keeps the subsequence strictly increasing: an equal number replaces, it does not extend.

```java
int lengthOfLIS(int[] nums) {
    int[] tails = new int[nums.length];
    int size = 0;
    for (int x : nums) {
        int lo = 0, hi = size;               // search in tails[0..size)
        while (lo < hi) {
            int mid = (lo + hi) >>> 1;
            if (tails[mid] < x) lo = mid + 1;
            else hi = mid;
        }
        tails[lo] = x;                       // replace, or append when lo == size
        if (lo == size) size++;
    }
    return size;
}

// The O(n²) version, for comparison:
int lengthOfLISQuadratic(int[] nums) {
    int[] dp = new int[nums.length];
    int best = 0;
    for (int i = 0; i < nums.length; i++) {
        dp[i] = 1;
        for (int j = 0; j < i; j++)
            if (nums[j] < nums[i]) dp[i] = Math.max(dp[i], dp[j] + 1);
        best = Math.max(best, dp[i]);
    }
    return best;
}
```

`[10, 9, 2, 5, 3, 7, 101, 18]` returns 4 (for example `2, 3, 7, 18`). `[7, 7, 7]` returns 1.

## Complexity

| Algorithm | Time | Space | Why |
|---|---|---|---|
| LIS, DP | O(n²) | O(n) | each `i` scans all `j < i` |
| LIS, patience sorting | O(n log n) | O(n) | one binary search per element |
| LCS | O(m · n) | O(m · n), or O(n) with one row | one cell per pair of prefixes |
| Word Break | O(n² · L) | O(n) | n² split points, substring + hash of length up to L |

## Common mistakes

- **Returning `dp[n - 1]` for LIS.** The longest subsequence need not end at the last element; return the max over all `i`.
- **Upper bound instead of lower bound.** Searching for the first tail `> x` lets equal values extend the sequence, which gives the non-decreasing length.
- **Treating `tails` as the actual subsequence.** To rebuild one, store a parent index per element.
- **Confusing substring with subsequence.** Longest common **substring** resets to 0 on a mismatch; LCS takes the max of the neighbours.
- **Word Break with `dp` sized `n`.** You need `n + 1` entries; `dp[0] = true` is the empty prefix.

## Interview tips

- Clarify first: "subsequence or substring?", "strictly increasing or non-decreasing?". Both change the code.
- Present O(n²) LIS first, then offer patience sorting. Explain it as "for each length I keep the smallest possible tail".
- For Word Break, mention putting the dictionary in a `HashSet` and limiting `j` to the longest word length.
- If asked to print the LCS, walk back from `dp[m][n]`: diagonal on a match, otherwise towards the larger neighbour.

## Practise it

Find them in the Problems tab.

- **Word Break**: prefix DP with a dictionary lookup.
- **Longest Increasing Subsequence**: the worked example; do both versions.
- **Longest Common Subsequence**: the template.
- **Distinct Subsequences**: count how many times `t` appears as a subsequence of `s`.
