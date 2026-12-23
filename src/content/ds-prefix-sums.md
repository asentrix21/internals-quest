## The idea

A **prefix sum** array stores running totals: `prefix[i]` is the sum of the first i elements. Build it once in O(n), and the sum of any range becomes one subtraction.

```text
nums     =    [ 3,  1,  4,  1,  5]
index         0   1   2   3   4
prefix   = [0, 3,  4,  8,  9, 14]     prefix[i] = nums[0] + ... + nums[i-1]

sum(nums[1..3]) = prefix[4] - prefix[1] = 9 - 3 = 6     (1 + 4 + 1)
```

The extra leading 0 is deliberate. With `prefix` of length n + 1, the sum of `nums[l..r]` (inclusive) is always `prefix[r + 1] - prefix[l]`, and a range starting at 0 needs no special case.

The bigger idea is that a **subarray sum is a difference of two prefix sums**. If the running total now is `sum`, then a subarray ending here sums to k exactly when an earlier prefix equalled `sum - k`. That turns "count subarrays with sum k" from O(n^2) into one pass with a `HashMap` of prefix counts. It works with negative numbers, which is where sliding window fails.

The same running-accumulator idea works for other operations:

- **Products**: Product of Array Except Self multiplies a prefix product (everything to the left) by a suffix product (everything to the right), without division.
- **Counts**: prefix counts of vowels, of 1s, or of a balance (+1 for one kind, -1 for the other) answer "how many in this range" in O(1).
- **2D**: `P[r][c]` = sum of the rectangle from (0, 0) to (r - 1, c - 1); any rectangle sum is four lookups.

## Spot it in a problem

- "Sum of elements between i and j", asked **many times** on an array that does not change.
- "Count / find subarrays whose sum equals k", especially when values can be **negative**.
- "Subarray sum divisible by k": store prefix sums modulo k.
- "Equal number of 0s and 1s": map 0 to -1 and look for a repeated prefix sum.
- "Product of everything except me" with no division allowed.

## The template

```java
// Range sums: build once, answer each query in O(1).
int[] prefix = new int[nums.length + 1];
for (int i = 0; i < nums.length; i++) prefix[i + 1] = prefix[i] + nums[i];
int rangeSum = prefix[r + 1] - prefix[l];      // sum of nums[l..r]

// Subarrays with sum k: count earlier prefixes equal to (sum - k).
Map<Integer, Integer> seen = new HashMap<>();
seen.put(0, 1);                                 // the empty prefix
int sum = 0, count = 0;
for (int x : nums) {
    sum += x;
    count += seen.getOrDefault(sum - k, 0);     // subarrays ending here
    seen.merge(sum, 1, Integer::sum);           // record this prefix after counting
}
```

## Worked example

**Subarray Sum Equals K** (LeetCode 560): given an integer array and k, return how many contiguous subarrays sum to k. Values can be negative.

1. Brute force: try every (start, end) pair and keep a running sum. O(n^2).
2. Sliding window does not work: with negatives, growing the window can shrink the sum, so you never know which side to move.
3. Let `sum` be the prefix sum up to index j. A subarray `(i, j]` sums to k exactly when `prefix[i] = sum - k`.
4. So, at each j, the number of good subarrays ending at j equals the number of earlier prefixes with value `sum - k`. Keep those counts in a map.
5. Seed the map with `{0: 1}`. Without it you miss subarrays that start at index 0 (where the "earlier prefix" is the empty one).
6. Count first, then add the current prefix. Adding first would let k = 0 match the empty subarray.

```java
import java.util.*;

class Solution {
    public int subarraySum(int[] nums, int k) {
        Map<Integer, Integer> prefixCount = new HashMap<>();
        prefixCount.put(0, 1);
        int sum = 0, count = 0;
        for (int x : nums) {
            sum += x;
            count += prefixCount.getOrDefault(sum - k, 0);
            prefixCount.merge(sum, 1, Integer::sum);
        }
        return count;
    }
}
```

For `[1, 1, 1]` and k = 2 this returns 2. For `[1, -1, 0]` and k = 0 it returns 3: `[1, -1]`, `[0]` and `[1, -1, 0]`.

**Product of Array Except Self** uses the same shape with products. Fill `answer[i]` with the product of everything left of i in one pass, then sweep from the right with a running suffix product and multiply it in. O(n) time, O(1) extra space besides the output.

## Complexity

| Code | Time | Space | Why |
|---|---|---|---|
| Build prefix array | O(n) | O(n) | one addition per element |
| Range sum query | O(1) | O(1) | two lookups and a subtraction |
| Subarray Sum Equals K | O(n) | O(n) | one pass; the map can hold n distinct prefixes |
| Product Except Self | O(n) | O(1) extra | left pass and right pass; the output array does not count |
| 2D prefix | O(R·C) build, O(1) query | O(R·C) | one cell per grid cell |

## Common mistakes

- **Forgetting `seen.put(0, 1)`**, so subarrays that start at index 0 are never counted.
- **Off-by-one in the range formula.** With a length n + 1 array it is `prefix[r + 1] - prefix[l]`; mixing that with a length n array gives the wrong range.
- **Updating the map before counting**, which counts the empty subarray when k = 0.
- **Overflow.** A million values near 10^9 overflow an `int` prefix. Use `long[]` when the totals can exceed about 2.1 billion.
- **Reaching for sliding window with negative numbers.** The window's sum is no longer monotonic, so shrinking has no clear rule.
- **Negative remainders.** For "divisible by k", Java's `%` can return a negative number; normalise with `((sum % k) + k) % k`.

## Interview tips

- Say the identity out loud: "sum of i..j equals prefix of j + 1 minus prefix of i." Most of the solution follows from it.
- Explain why the map is seeded with zero before the interviewer asks.
- When asked "why not sliding window?", answer with negatives: the sum stops being monotonic in the window size.
- Mention immutability: prefix sums suit static arrays; with updates you need a Fenwick tree or segment tree (O(log n) per update and query).
- For Product Except Self, mention the zero case: division breaks with one zero, and prefix/suffix products handle it with no special code.

## Practise it

The module's list has one prefix-sum problem; find it in the Problems tab. The others are well-known LeetCode problems not in the list:

- **Product of Array Except Self** (in the list): prefix products from the left, suffix products from the right, no division.
- **Range Sum Query - Immutable** (LeetCode 303): the plain prefix array.
- **Subarray Sum Equals K** (LeetCode 560): the worked example.
- **Contiguous Array** (LeetCode 525): map 0 to -1, store the first index of each prefix sum, maximise the distance.
