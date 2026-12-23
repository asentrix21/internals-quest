## The idea

Sometimes there is no sorted array to search, but the **answer itself** lives in a sorted range. "What is the smallest eating speed that finishes in time?" The speed is somewhere in `1 .. max(piles)`, and that range is sorted.

The trick needs a yes/no test, `feasible(x)`, that is **monotonic**: once it says yes, it says yes for every larger `x`. Lay the answers out and the test looks like this:

```text
x:          1  2  3  4  5  6  7 ...
feasible:   F  F  F  T  T  T  T ...
                     ^ smallest x that works
```

Find the first `T` with binary search. Each probe costs one call to `feasible`, which is usually a greedy O(n) simulation. You pay `O(n)` per probe and `O(log range)` probes, instead of trying every value.

The same shape works the other way round. For "largest value that still works" the pattern is `T T T T F F`, and you want the last `T`.

## Spot it in a problem

- "Find the **minimum** X such that ..." or "the **maximum** X such that ...".
- "Minimise the largest ..." or "maximise the smallest ...". These min-max phrasings almost always mean binary search on the answer.
- Checking one candidate is cheap (a greedy pass), but building the best answer directly is hard.
- Making X bigger only ever helps (or only ever hurts). That is your monotonic predicate.
- The answer range is huge (up to 10^9) but the input is small. A loop over every value would time out.

## The template

```java
// Smallest x in [lo, hi] with feasible(x) == true.
// Requires: feasible is monotonic (F...F T...T) and feasible(hi) is true.
int minFeasible(int lo, int hi) {
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;   // rounds down
        if (feasible(mid)) hi = mid;    // mid works: the answer is mid or smaller
        else lo = mid + 1;              // mid fails: everything ≤ mid fails
    }
    return lo;
}

// Largest x in [lo, hi] with feasible(x) == true (pattern T...T F...F).
int maxFeasible(int lo, int hi) {
    while (lo < hi) {
        int mid = lo + (hi - lo + 1) / 2; // rounds UP, or lo = mid loops forever
        if (feasible(mid)) lo = mid;
        else hi = mid - 1;
    }
    return lo;
}
```

Pick `lo` and `hi` so the answer is guaranteed inside. `lo` is the smallest value that could possibly work, and `hi` is one that surely works.

## Worked example

**Koko Eating Bananas**: there are `piles[i]` bananas in each pile and `h` hours. Each hour Koko picks one pile and eats up to `k` bananas from it. Find the smallest integer `k` that lets her finish within `h` hours.

1. **The answer range.** `k = 1` is the slowest possible speed. `k = max(piles)` always works, because each pile then takes one hour and `h >= piles.length` is guaranteed.
2. **The test.** At speed `k`, a pile of `p` takes `ceil(p / k)` hours. In integer maths that is `(p + k - 1) / k`. Sum over all piles and compare with `h`.
3. **Monotonic?** A faster speed never needs more hours. So the pattern is `F F F T T T`.
4. **Search** for the first `T` with `minFeasible`.
5. **Watch the sum.** With 10^4 piles of 10^9 bananas and `k = 1`, total hours reach 10^13. Use `long`.

```java
int minEatingSpeed(int[] piles, int h) {
    int lo = 1, hi = 0;
    for (int p : piles) hi = Math.max(hi, p);
    while (lo < hi) {
        int k = lo + (hi - lo) / 2;
        if (hoursAt(piles, k) <= h) hi = k;   // fast enough: try slower
        else lo = k + 1;                      // too slow
    }
    return lo;
}

long hoursAt(int[] piles, int k) {
    long hours = 0;
    for (int p : piles) hours += (p + k - 1) / k;   // ceil(p / k) without doubles
    return hours;
}
```

`piles = [3,6,7,11], h = 8` returns 4. At `k = 4` the hours are 1 + 2 + 2 + 3 = 8. At `k = 3` they are 1 + 2 + 3 + 4 = 10.

**Capacity To Ship Packages Within D Days** has the same skeleton. The range is `max(weights) .. sum(weights)`, and the test greedily fills each day until the next package would overflow. The lower bound must be the heaviest package, or the greedy check has no valid day for it.

## Complexity

| Problem | Time | Space | Why |
|---|---|---|---|
| Template | O(log R × cost of `feasible`) | O(1) | R is the size of the answer range |
| Koko | O(n log M) | O(1) | M = largest pile; each probe sums n piles |
| Ship packages | O(n log S) | O(1) | S = sum of weights; each probe is one greedy pass |

Trying every speed from 1 to M would be O(n·M), which is 10^13 operations in the worst case.

## Common mistakes

- **Rounding the wrong way.** `p / k` floors, so a pile of 7 at speed 4 counts as 1 hour instead of 2. Use `(p + k - 1) / k`.
- **`int` overflow in the test.** Sums of hours, days or weights can exceed 2^31. Accumulate in `long`.
- **A `hi` that might not work.** If `feasible(hi)` is false, the loop still returns `hi`, which is wrong. Prove `hi` is feasible, or check it after the loop.
- **Bad lower bound.** For shipping, starting at 1 means a capacity smaller than one package. The greedy test then gives nonsense.
- **`lo = mid` with a rounded-down `mid`.** In the max variant this loops forever when `hi = lo + 1`. Round up.
- **A predicate that isn't monotonic.** "Finish in exactly h hours" is not monotonic, so binary search can skip the answer.

## Interview tips

- Say the three parts before coding: the answer range, the feasibility test, and why the test is monotonic. That is the whole solution.
- Give the brute force first ("try every k from 1 to max"), then point out that the test is monotonic, so binary search cuts it to O(n log M).
- Expect "why is `hi` correct?" Have the one-line argument ready.
- When the answer is a real number (minimise a distance), loop a fixed 100 times or until `hi - lo < 1e-6` instead of `lo < hi`.

## Practise it

The module's list has one of these. Find it in the Problems tab:

- **Koko Eating Bananas**: the worked example. Speed range `1 .. max(piles)`.

The others are not on the list. Look them up on LeetCode:

- **Capacity To Ship Packages Within D Days** (1011): range `max .. sum`, greedy day-filling test.
- **Split Array Largest Sum** (410): the same as shipping, phrased as "minimise the largest part".
- **Magnetic Force Between Two Balls** (1552): maximise the minimum gap, so use the `maxFeasible` variant.
