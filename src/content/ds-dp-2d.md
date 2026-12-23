## The idea

A 2D DP has a state with two changing numbers. Usually that is a cell `(r, c)` in a grid, or a pair of positions `(i, j)` in two strings, or the two ends `(i, j)` of a substring. The table is `dp[rows][cols]` and every cell is built from cells you have already filled.

Unique Paths is the smallest example. A robot moves only right or down; the ways to reach a cell are the ways to reach the cell above plus the cell to the left:

```text
  1   1   1   1
  1   2   3   4
  1   3   6  10      dp[r][c] = dp[r-1][c] + dp[r][c-1]
```

Three decisions make or break a 2D DP:

1. **Dimensions.** For two strings of lengths `m` and `n`, use `(m + 1) × (n + 1)`. Row 0 and column 0 mean "empty prefix", which gives you clean base cases and no `i - 1 < 0` checks.
2. **Fill order.** Every cell must be computed after the cells it reads. If `dp[i][j]` reads up, left and up-left, fill row by row, left to right. If it reads `dp[i + 1][j - 1]` (substrings), fill by increasing length or loop `i` downwards.
3. **Space.** If a row only reads the row above, keep one or two rows instead of the whole table: O(n) instead of O(m × n).

Not every 2D-looking problem needs a table. **Longest Palindromic Substring** has an `O(n²)` table (`dp[i][j]` = "is `s[i..j]` a palindrome"), but **expand around centre** does the same work in O(1) space: every palindrome has a centre, there are `2n - 1` centres (each char and each gap), and from each centre you grow outwards while the two ends match.

## Spot it in a problem

- A grid where you move only right/down (or another fixed direction), counting paths or minimising cost.
- Two strings and a question about transforming, matching or interleaving them: "minimum edits", "is s3 an interleaving of s1 and s2", "does the pattern match".
- "Longest palindromic…" or "count palindromic substrings": state is a substring `(i, j)`, or use expand-around-centre.
- Your brute-force recursion has two arguments that both change, like `f(i, j)`.

## The template

```java
// Two-sequence DP over prefixes. dp[i][j] = answer for a[0..i) and b[0..j).
int twoSeq(String a, String b) {
    int m = a.length(), n = b.length();
    int[][] dp = new int[m + 1][n + 1];
    for (int i = 0; i <= m; i++) dp[i][0] = i;     // base column: b is empty
    for (int j = 0; j <= n; j++) dp[0][j] = j;     // base row: a is empty
    for (int i = 1; i <= m; i++) {                 // row by row: up, left, diagonal are ready
        for (int j = 1; j <= n; j++) {
            if (a.charAt(i - 1) == b.charAt(j - 1)) dp[i][j] = dp[i - 1][j - 1];
            else dp[i][j] = 1 + Math.min(dp[i - 1][j - 1],
                                Math.min(dp[i - 1][j], dp[i][j - 1]));
        }
    }
    return dp[m][n];
}
```

Swap the base cases and the recurrence and the same skeleton solves LCS, Interleaving String and Distinct Subsequences.

## Worked example

**Edit Distance**: return the minimum number of single-character inserts, deletes and replaces that turn `word1` into `word2`.

1. State: `dp[i][j]` = edits to turn the first `i` chars of `word1` into the first `j` chars of `word2`.
2. Base cases: `dp[i][0] = i` (delete everything), `dp[0][j] = j` (insert everything).
3. Recurrence: if the last chars match, they cost nothing: `dp[i][j] = dp[i-1][j-1]`. Otherwise take the cheapest of three moves plus one:
   - replace: `dp[i-1][j-1]`
   - delete from `word1`: `dp[i-1][j]`
   - insert into `word1`: `dp[i][j-1]`
4. Row `i` only reads row `i - 1` and the current row, so keep one array plus a variable for the old diagonal.

```java
int minDistance(String word1, String word2) {
    int m = word1.length(), n = word2.length();
    int[] dp = new int[n + 1];
    for (int j = 0; j <= n; j++) dp[j] = j;        // row 0
    for (int i = 1; i <= m; i++) {
        int diag = dp[0];                          // dp[i-1][0]
        dp[0] = i;
        for (int j = 1; j <= n; j++) {
            int up = dp[j];                        // dp[i-1][j], about to be overwritten
            if (word1.charAt(i - 1) == word2.charAt(j - 1)) dp[j] = diag;
            else dp[j] = 1 + Math.min(diag, Math.min(up, dp[j - 1]));
            diag = up;                             // becomes dp[i-1][j] for the next j
        }
    }
    return dp[n];
}
```

`minDistance("horse", "ros")` returns 3 (replace h with r, delete r, delete e).

## Complexity

| Problem | Time | Space | Why |
|---|---|---|---|
| Unique Paths, full table | O(m · n) | O(m · n) | one O(1) step per cell |
| Unique Paths, one row | O(m · n) | O(n) | each row only reads the row above |
| Edit Distance | O(m · n) | O(n) with one row | same table, rolled |
| Palindromic substring, table | O(n²) | O(n²) | one cell per `(i, j)` pair |
| Expand around centre | O(n²) | O(1) | `2n - 1` centres, up to O(n) expansion each |

## Common mistakes

- **Sizing the table `m × n` instead of `(m + 1) × (n + 1)`.** You lose the empty-prefix row and end up special-casing index -1.
- **Mixing dp and string indices.** With prefix tables, the char for `dp[i][j]` is `a.charAt(i - 1)`, not `a.charAt(i)`.
- **Wrong fill order for substring DP.** `dp[i][j]` reads `dp[i + 1][j - 1]`, so looping `i` from 0 upwards reads cells that are not filled yet.
- **Losing the diagonal in the one-row version.** `dp[j - 1]` is already the new row; save `dp[i-1][j-1]` in a variable before you overwrite it.
- **Forgetting even-length palindromes.** Expanding only from characters misses `"abba"`; also expand from each gap.

## Interview tips

- Draw a 3 × 4 table on the whiteboard and fill a few cells by hand. It catches base-case and direction bugs before you code.
- Say which neighbours each cell reads; that justifies your loop order and your space optimisation in one sentence.
- After the full-table version works, offer "I can cut space to one row", then do it only if asked.
- For palindromes, mention both: "the table is O(n²) space; expand-around-centre is the same time with O(1) space, so I'll use that."

## Practise it

Find them in the Problems tab.

- **Unique Paths**: the grid recurrence; one row of space is enough.
- **Longest Palindromic Substring**: expand around `2n - 1` centres.
- **Palindromic Substrings**: same expansion, count instead of track the longest.
- **Best Time to Buy and Sell Stock with Cooldown**: state is `(day, holding or not)`.
- **Interleaving String**: `dp[i][j]` = can the first `i` of s1 and `j` of s2 form the first `i + j` of s3.
- **Edit Distance**: the worked example.
- **Longest Increasing Path in a Matrix**: DFS + memo per cell; no fixed fill order.
- **Distinct Subsequences**: count, so add the "use it" and "skip it" cases.
- **Burst Balloons**: interval DP; fill by increasing interval length.
- **Regular Expression Matching**: two-string DP where `*` reads two columns back.
