## The idea

Binary search throws away half of the remaining candidates with every comparison. A sorted array of 1,000,000 items needs at most 20 steps. It works whenever you can look at one middle element and know for sure which half cannot hold the answer.

Keep two indexes, `lo` and `hi`, that bracket every position the answer could still be. Look at `mid`, decide which side is dead, and move one boundary past it. The loop ends when the bracket is empty or has shrunk to one spot.

```text
target 7, nums = [1, 3, 5, 7, 9, 11, 13]
 lo=0 hi=7   mid=3 → 7 ≥ 7, answer is at 3 or left   → hi=3
 lo=0 hi=3   mid=1 → 3 < 7, answer is right of 1     → lo=2
 lo=2 hi=3   mid=2 → 5 < 7, answer is right of 2     → lo=3
 lo=3 hi=3   empty bracket, answer = 3
```

Compute `mid` as `lo + (hi - lo) / 2`. The textbook `(lo + hi) / 2` overflows `int` once `lo + hi` passes `Integer.MAX_VALUE`, and the result goes negative.

Three variants cover most problems:

- **Exact match**: is `target` present, and where?
- **Lower bound**: the first index with `nums[i] >= target`. This is also the insertion point.
- **Upper bound**: the first index with `nums[i] > target`. `upper - lower` counts copies of `target`.

A sorted `m × n` matrix (each row starts after the previous row ends) is a sorted array of length `m * n` in disguise. Index `k` lives at `matrix[k / n][k % n]`, so you binary search over `0 .. m*n - 1` without copying anything.

## Spot it in a problem

- The input is **sorted**, or sorted and then **rotated**.
- "Find the first / last position", "insertion point", "count occurrences" in a sorted array.
- The required time is **O(log n)**. That is a strong hint on its own.
- "Largest value ≤ x" or "smallest value ≥ x", such as looking up the latest timestamp at or before `t`.
- A 2D grid where every row and column is sorted, or rows chain end-to-start.
- Not sorted, but a test on `mid` still tells you which side to drop (peak element, rotated minimum).

## The template

Half-open bracket `[lo, hi)`. It never reads `nums[hi]` and returns the insertion point when the target is missing.

```java
// First index i with nums[i] >= target. Returns nums.length if every value is smaller.
int lowerBound(int[] nums, int target) {
    int lo = 0, hi = nums.length;            // answer lies in [lo, hi]
    while (lo < hi) {                        // stop when the bracket has one spot
        int mid = lo + (hi - lo) / 2;        // overflow-safe midpoint
        if (nums[mid] < target) lo = mid + 1; // mid is too small: drop it and the left side
        else hi = mid;                        // mid might be the answer: keep it
    }
    return lo;
}
```

**Upper bound** is the same loop with `nums[mid] <= target`. For an exact match, call `lowerBound` and check `i < nums.length && nums[i] == target`.

## Worked example

**Search in Rotated Sorted Array**: a sorted array of distinct values was rotated at an unknown pivot, for example `[4,5,6,7,0,1,2]`. Return the index of `target`, or -1, in O(log n).

1. The whole array is not sorted, so the plain comparison cannot tell you which side to drop.
2. Split at `mid`. At least **one half is always sorted**. If `nums[lo] <= nums[mid]`, the left half `lo..mid` is sorted. Otherwise the right half `mid..hi` is.
3. In the sorted half you can check in O(1) whether `target` lies inside its range. If it does, search there. If not, search the other half.
4. Use a closed bracket `[lo, hi]` here, because the test reads `nums[hi]`.

```java
int search(int[] nums, int target) {
    int lo = 0, hi = nums.length - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (nums[mid] == target) return mid;
        if (nums[lo] <= nums[mid]) {                     // left half is sorted
            if (nums[lo] <= target && target < nums[mid]) hi = mid - 1;
            else lo = mid + 1;
        } else {                                         // right half is sorted
            if (nums[mid] < target && target <= nums[hi]) lo = mid + 1;
            else hi = mid - 1;
        }
    }
    return -1;
}
```

The `<=` in `nums[lo] <= nums[mid]` matters. When `lo == mid` the "left half" is a single element, which is sorted. With `<` the code would treat the right half as sorted and miss targets in a two-element range like `[3,1]`.

## Complexity

| Code | Time | Space | Why |
|---|---|---|---|
| `lowerBound` / `upperBound` | O(log n) | O(1) | The bracket halves each step, with no extra storage |
| Rotated search | O(log n) | O(1) | Still one half discarded per step |
| 2D matrix as 1D | O(log(m·n)) | O(1) | One binary search over `m * n` positions |

A recursive version costs O(log n) stack space. Prefer the loop.

## Common mistakes

- **Mixing bracket styles.** `hi = nums.length` belongs with `while (lo < hi)` and `hi = mid`. `hi = nums.length - 1` belongs with `while (lo <= hi)` and `hi = mid - 1`. Mixing them reads out of bounds or skips the last element.
- **`lo = mid` in a `lo < hi` loop.** When `hi = lo + 1`, `mid == lo`, so the bracket never shrinks and the loop spins forever.
- **`(lo + hi) / 2`.** It overflows once `lo + hi` passes `Integer.MAX_VALUE`: rare with array indexes, common when you search a range of values. Use `lo + (hi - lo) / 2` everywhere so the habit sticks.
- **Forgetting the bounds check after `lowerBound`.** It can return `nums.length`. Check before reading `nums[i]`.
- **Rotated arrays with duplicates.** `[1,1,1,0,1]` breaks the "one half is sorted" test. You need an extra `lo++` when `nums[lo] == nums[mid] == nums[hi]`, which makes the worst case O(n).

## Interview tips

- Say the invariant out loud: "The answer is always in `[lo, hi]`, and I only read indexes below `hi`." Then every update has a one-line justification.
- Name the variant before coding: exact, lower bound or upper bound. Interviewers often follow up with "now return the last occurrence", which is `upperBound - 1`.
- Test on a one-element and a two-element array. Most binary search bugs only show up there.
- In Java, mention `Arrays.binarySearch`. It returns `-(insertionPoint) - 1` when the key is missing, and with duplicates it may return any matching index, so you still write lower bound by hand.

## Practise it

Find them in the Problems tab, easiest first:

- **Binary Search**: the plain exact-match search. Get the loop condition right.
- **Search a 2D Matrix**: map index `k` to `matrix[k / n][k % n]`.
- **Find Minimum in Rotated Sorted Array**: compare `nums[mid]` with `nums[hi]` to see which side holds the drop.
- **Search in Rotated Sorted Array**: the worked example above.
- **Time Based Key-Value Store**: upper bound on the timestamps for one key, then step back one.
- **Median of Two Sorted Arrays**: binary search over where to cut the smaller array, not over values.
