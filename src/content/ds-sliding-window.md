## The idea

A sliding window is a **contiguous range** `[left, right]` that moves across an array or string. Instead of recomputing each range from scratch, you update a running state as one element enters on the right and one leaves on the left. Both pointers only move forward, so the whole scan is O(n).

**Fixed window** (size k): add `nums[right]`, and once the window is longer than k, remove `nums[right - k]`. Use it for "maximum sum of k consecutive", "averages of each window of size k", "is any window of length k a permutation of p".

**Variable window**: grow `right` every step; shrink `left` while the window breaks a rule. The **shrink condition** is the whole problem.

```text
"longest substring without repeats" on  a b c a b
 right=3 adds 'a' -> window "abca" has a repeat
          l     r
          a b c a
 shrink: drop 'a' at left -> "bca" is valid again
            l   r
```

Two flavours of variable window:

- **Longest valid window**: shrink while the window is invalid, then record `right - left + 1`. You record after the window is valid again.
- **Shortest valid window** (minimum window): shrink while the window is still valid, recording the length **before** each shrink. You keep squeezing until it breaks.

The running state is usually a **counts map** (or `int[128]` for ASCII), a sum, or a count of "how many requirements are currently met". Keeping that last number lets you check validity in O(1) instead of comparing two maps every step.

The window works because of **monotonicity**: when a window is invalid, every bigger window containing it is invalid too (or, for minimum window, every bigger window of a valid one is valid). With negative numbers in a sum problem, that breaks, and you need prefix sums instead.

## Spot it in a problem

- "Longest / shortest **substring** or **subarray**" with a condition: contiguity is required.
- "At most k distinct", "no repeating characters", "at most k replacements".
- "Contains all characters of t", "anagram / permutation of p appears in s".
- "Every window of size k": fixed window.
- Values are non-negative, so a sum grows as the window grows.

## The template

```java
// Variable window: longest window that satisfies a rule.
int[] count = new int[128];
int left = 0, best = 0;
for (int right = 0; right < s.length(); right++) {
    count[s.charAt(right)]++;                  // 1. take s[right] in
    while (windowIsInvalid(count)) {           // 2. shrink until valid
        count[s.charAt(left)]--;
        left++;
    }
    best = Math.max(best, right - left + 1);   // 3. record a valid window
}

// Fixed window of size k: slide by adding one and removing one.
int sum = 0, maxSum = Integer.MIN_VALUE;
for (int right = 0; right < nums.length; right++) {
    sum += nums[right];
    if (right >= k) sum -= nums[right - k];    // drop the element that left
    if (right >= k - 1) maxSum = Math.max(maxSum, sum);
}
```

## Worked example

**Minimum Window Substring**: given strings s and t, return the shortest substring of s that contains every character of t, counting duplicates. Return `""` if none exists.

1. Count what t needs: `need['A'] = 1`, `need['B'] = 1`, and so on. Let `missing = t.length()`, the number of characters still owed.
2. Move `right` across s. When `s[right]` is still needed (`need[c] > 0`), decrement `missing`. Always decrement `need[c]`; it goes negative for surplus characters.
3. When `missing == 0`, the window is valid. Record it if it is the shortest so far, then shrink from the left.
4. Shrinking gives `s[left]` back: `need[c]++`. If that makes `need[c]` positive, the window lost a required character, so `missing++` and the inner loop stops.
5. Continue until `right` reaches the end.

```java
class Solution {
    public String minWindow(String s, String t) {
        int[] need = new int[128];
        for (char c : t.toCharArray()) need[c]++;
        int missing = t.length(), left = 0, bestStart = 0, bestLen = Integer.MAX_VALUE;
        for (int right = 0; right < s.length(); right++) {
            if (need[s.charAt(right)]-- > 0) missing--;
            while (missing == 0) {                      // valid: try to shrink
                if (right - left + 1 < bestLen) {
                    bestLen = right - left + 1;
                    bestStart = left;
                }
                if (++need[s.charAt(left)] > 0) missing++;   // lost a needed char
                left++;
            }
        }
        return bestLen == Integer.MAX_VALUE ? "" : s.substring(bestStart, bestStart + bestLen);
    }
}
```

For s = `"ADOBECODEBANC"` and t = `"ABC"` this returns `"BANC"`.

## Complexity

| Code | Time | Space | Why |
|---|---|---|---|
| Fixed window | O(n) | O(1) | one add and one remove per step |
| Variable window | O(n) | O(alphabet) | `right` moves n times, `left` moves at most n times in total |
| Minimum Window Substring | O(\|s\| + \|t\|) | O(1), 128 ints | count t once, then each index enters and leaves once |

The nested `while` does not make it O(n^2): `left` never moves backwards, so all its moves add up to at most n.

## Common mistakes

- **Recording the answer in the wrong place.** For longest, record after shrinking. For shortest, record inside the shrink loop, before removing.
- **Off-by-one window length.** The length of `[left, right]` is `right - left + 1`.
- **Comparing whole count maps every step** to test validity. That makes each step O(alphabet) or worse; track a `missing` or `formed` counter.
- **Using `if` instead of `while` to shrink** in a variable window. One shrink may not be enough to restore the rule.
- **Applying a sum window to arrays with negatives.** Shrinking can increase the sum, so the rule is not monotonic.
- **Fixed window removing the wrong index.** The element leaving is `nums[right - k]`, removed once `right >= k`.

## Interview tips

- State the invariant: "the window `[left, right]` always has no repeats" or "`missing` counts characters of t not yet covered."
- Explain why it is O(n) despite the inner loop: each pointer moves forward at most n times.
- Say which flavour you are using (longest vs shortest) and therefore where you record.
- Ask about the character set. `int[128]` for ASCII, `int[26]` for lowercase, a `HashMap` for Unicode.
- If values can be negative, say sliding window does not apply and switch to prefix sums.

## Practise it

All in "Sliding window"; find them in the Problems tab. Easiest first:

- **Best Time to Buy and Sell Stock**: a window from the lowest price so far to today; track the minimum.
- **Longest Substring Without Repeating Characters**: shrink while the new character's count is above 1.
- **Longest Repeating Character Replacement**: valid while `length - maxCount <= k`; `maxCount` never needs to decrease.
- **Permutation in String**: fixed window of size `p.length()`; compare two `int[26]` counts.
- **Minimum Window Substring**: the worked example; shortest-window flavour with a `missing` counter.
- **Sliding Window Maximum**: fixed window, but needs a monotonic deque; see the "Queues & deques" level.
