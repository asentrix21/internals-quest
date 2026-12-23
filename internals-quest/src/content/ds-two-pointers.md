## The idea

Two pointers means walking an array with two indices instead of one, so that each step **rules out** a whole set of candidates. The brute force checks every pair in O(n^2). Two pointers checks O(n) pairs and proves the rest cannot be the answer.

There are two shapes.

**Opposite ends** (needs sorted input, or a symmetric question like a palindrome). Start `l` at 0 and `r` at the end. Compare `nums[l] + nums[r]` with the target:

```text
sorted: [1, 3, 4, 6, 9]   target 10
         l           r     1 + 9 = 10  found

target 7:
         l           r     1 + 9 = 10 > 7  -> r--  (9 is too big with the smallest partner, so with any partner)
         l        r        1 + 6 = 7       found
```

If the sum is too big, the right element is too big even paired with the smallest remaining value, so drop it. If the sum is too small, the left element is too small even with the largest, so drop it. Each step discards one element for good.

**Same direction** (read/write, or fast/slow). A `read` pointer scans every element; a `write` pointer marks where the next kept element goes. This filters or compacts an array **in place** with O(1) extra space: remove duplicates from a sorted array, move zeros to the end, remove an element. The same shape with linked lists gives fast/slow cycle detection, which the linked-list module covers.

**3Sum** combines both: sort, fix one element `i`, then run opposite-ends two-sum on the rest for target `-nums[i]`. Sorting also makes duplicates adjacent, so you can skip them instead of using a set.

## Spot it in a problem

- The array is **sorted**, or sorting it does not lose what you need (you return values, not original indices).
- "Find a pair / triplet that sums to target" and the output is values.
- "Palindrome", "reverse in place", "compare from both ends".
- "In place", "O(1) extra space", "remove", "move to the end", "keep the order of the rest".
- "Maximise area / width between two lines": move the pointer that limits the answer.

## The template

```java
// Opposite ends on a sorted array.
int l = 0, r = nums.length - 1;
while (l < r) {
    int sum = nums[l] + nums[r];
    if (sum == target) { /* record; then move both, skipping duplicates */ l++; r--; }
    else if (sum < target) l++;     // need bigger: drop the smallest
    else r--;                       // need smaller: drop the largest
}

// Same direction: keep the elements that pass a test, in place.
int write = 0;
for (int read = 0; read < nums.length; read++) {
    if (keep(nums[read])) nums[write++] = nums[read];
}
// nums[0 .. write-1] now holds the kept elements in their original order.
```

## Worked example

**3Sum**: return all unique triplets `[a, b, c]` from the array with a + b + c = 0. No duplicate triplets in the answer.

1. Sort the array. Now duplicates sit next to each other and two-sum by two pointers works.
2. Fix `i` from left to right. You need two values in `i + 1 .. n - 1` summing to `-nums[i]`.
3. Skip `i` if `nums[i] == nums[i - 1]`: that value already produced every triplet it can.
4. If `nums[i] > 0`, stop: everything to its right is also positive, so no sum can be zero.
5. Run opposite-ends two pointers. On a match, record it, move both pointers, and skip any repeats of `nums[l]` so the same pair is not found twice.

```java
import java.util.*;

class Solution {
    public List<List<Integer>> threeSum(int[] nums) {
        Arrays.sort(nums);
        List<List<Integer>> result = new ArrayList<>();
        for (int i = 0; i < nums.length - 2; i++) {
            if (nums[i] > 0) break;
            if (i > 0 && nums[i] == nums[i - 1]) continue;   // dedupe the first element
            int l = i + 1, r = nums.length - 1;
            while (l < r) {
                int sum = nums[i] + nums[l] + nums[r];
                if (sum < 0) l++;
                else if (sum > 0) r--;
                else {
                    result.add(List.of(nums[i], nums[l], nums[r]));
                    l++;
                    r--;
                    while (l < r && nums[l] == nums[l - 1]) l++;   // dedupe the second element
                }
            }
        }
        return result;
    }
}
```

For `[-1, 0, 1, 2, -1, -4]` this returns `[[-1, -1, 2], [-1, 0, 1]]`.

You only need to dedupe `l`: once `nums[i]` and `nums[l]` are fixed, `nums[r]` is determined.

## Complexity

| Code | Time | Space | Why |
|---|---|---|---|
| Opposite ends | O(n) | O(1) | each step moves a pointer inward; at most n steps |
| Read/write | O(n) | O(1) | one pass, edits in place |
| 3Sum | O(n^2) | O(1) extra, or O(n) for the sort | n choices of `i`, each an O(n) scan; the sort's O(n log n) is dominated |

The hash-map alternative to two-sum is also O(n) but uses O(n) space. Two pointers wins on space once the input is sorted.

## Common mistakes

- **Using two pointers on unsorted input.** The "too big, so drop the right" argument only holds when the array is sorted.
- **`while (l <= r)`** when you need two distinct elements. It lets `l == r` pair an element with itself.
- **Forgetting to move pointers after a match**, which loops forever on the same pair.
- **Deduping with `nums[i] == nums[i + 1]`** instead of `nums[i - 1]`. That skips the first copy and loses triplets like `[-1, -1, 2]`.
- **Sorting when the problem wants original indices** (Two Sum returns indices). Sorting scrambles them; use a hash map instead.

## Interview tips

- Justify each move in one sentence: "if the sum is too small, `nums[l]` cannot be in any answer with the remaining right values." That proof is what interviewers listen for.
- Ask early whether the input is sorted and whether you need indices or values. It decides between two pointers and a hash map.
- For 3Sum, mention the generalisation: k-sum is O(n^(k-1)) by fixing k - 2 elements.
- When asked to avoid extra space, the read/write pattern is usually the answer.
- Trace a tiny input with duplicates (`[-2, 0, 0, 2, 2]`) to show your dedupe works.

## Practise it

All in "Two pointers"; find them in the Problems tab. Easiest first:

- **Valid Palindrome**: opposite ends, skipping characters that are not letters or digits.
- **Two Sum II: Input Array Is Sorted**: the opposite-ends template, returning 1-based indices.
- **3Sum**: the worked example; the dedupe is the hard part.
- **Container With Most Water**: always move the shorter line; the taller one cannot do better with a narrower width.
- **Trapping Rain Water**: track `leftMax` and `rightMax`, and move whichever side has the smaller max.
