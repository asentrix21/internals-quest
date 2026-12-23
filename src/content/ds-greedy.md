## The idea

A greedy algorithm makes the locally best choice at each step and never revisits it. No table, no backtracking, usually one pass. It is correct only when the local choice is **safe**: some optimal solution agrees with it, so committing to it never closes off the best answer.

The usual way to argue that is an **exchange argument**: take any optimal solution that disagrees with your greedy choice, swap in the greedy choice, and show the result is no worse. If you can always do that swap, greedy is optimal.

```text
Optimal:  [ A ] [ X ] ...        greedy would pick G instead of X
Swap:     [ A ] [ G ] ...        still valid, no worse  →  greedy is safe
```

When the swap can make things worse, greedy fails and you need DP. Coin Change with coins `[1, 3, 4]` and amount 6 is the classic: greedy takes `4 + 1 + 1`, the optimum is `3 + 3`.

Three greedy patterns that show up often:

- **Kadane's maximum subarray.** Walk left to right keeping the best sum of a subarray **ending here**. If that running sum goes negative, drop it and start fresh, because a negative prefix only makes any future subarray smaller.
- **Jump Game.** Track the farthest index you can reach. If the loop index ever passes it, you are stuck.
- **Gas Station.** If the total gas is at least the total cost, a valid start exists. Run a tank from a candidate start; when it goes negative at station `i`, no station between the candidate and `i` can work either, so the next candidate is `i + 1`.

## Spot it in a problem

- "Maximum / minimum" with a one-pass feel, and constraints like n up to 10^5 (O(n²) DP would be too slow).
- "Can you reach the end", "minimum number of jumps", "fewest intervals / arrows / platforms".
- Choices that look independent: taking the best now cannot hurt later choices.
- Sorting by one key (end time, deadline, ratio) makes the choice obvious.
- Warning sign: "number of ways" or "all combinations". Greedy only finds one answer, it does not count.

## The template

```java
// Kadane: the best subarray ending at i either extends the best ending at i - 1, or starts at i.
int maxSubArray(int[] nums) {
    int best = nums[0];          // not 0: an all-negative array must return its largest element
    int cur = 0;                 // best sum of a subarray ending at the current index
    for (int x : nums) {
        cur = Math.max(x, cur + x);   // drop a negative running sum, start fresh at x
        best = Math.max(best, cur);
    }
    return best;
}
```

Kadane is really a 1D DP whose state only needs the previous value. Many "greedy" solutions are DPs that collapsed to one variable, which is a good way to explain why they are correct.

## Worked example

**Gas Station**: stations in a circle; `gas[i]` is fuel you collect at station `i`, `cost[i]` is fuel to drive to `i + 1`. Return the start index that lets you complete the circuit, or -1. The answer is unique if it exists.

1. If `sum(gas) < sum(cost)`, no start can work: you run out somewhere. Return -1.
2. Otherwise start at 0 with an empty tank and drive. Add `gas[i] - cost[i]` at each station.
3. If the tank goes negative at station `i`, the start failed. Every station `k` between the start and `i` also fails: you arrived at `k` with a tank of at least 0, and starting at `k` means arriving with exactly 0, which is no better. So jump the start to `i + 1` and reset the tank.
4. With total gas at least total cost, the last start candidate is the answer.

```java
int canCompleteCircuit(int[] gas, int[] cost) {
    int total = 0, tank = 0, start = 0;
    for (int i = 0; i < gas.length; i++) {
        int diff = gas[i] - cost[i];
        total += diff;
        tank += diff;
        if (tank < 0) {          // cannot reach i + 1 from start
            start = i + 1;       // nothing in [start, i] works either
            tank = 0;
        }
    }
    return total >= 0 ? start : -1;
}
```

`gas = [1, 2, 3, 4, 5], cost = [3, 4, 5, 1, 2]` returns 3. `gas = [2, 3, 4], cost = [3, 4, 3]` returns -1.

**Jump Game** in the same style:

```java
boolean canJump(int[] nums) {
    int far = 0;
    for (int i = 0; i < nums.length; i++) {
        if (i > far) return false;            // this index is unreachable
        far = Math.max(far, i + nums[i]);
    }
    return true;
}
```

## Complexity

| Algorithm | Time | Space | Why |
|---|---|---|---|
| Kadane | O(n) | O(1) | one pass, two variables |
| Jump Game | O(n) | O(1) | one pass, tracks the farthest reach |
| Gas Station | O(n) | O(1) | each station visited once; the start only moves forward |
| Sort-then-greedy | O(n log n) | O(1) to O(n) | the sort dominates |

## Common mistakes

- **Starting Kadane's `best` at 0.** For `[-3, -1, -2]` it returns 0 instead of -1.
- **Trying every start in Gas Station.** That is O(n²) and times out; the skip-ahead argument makes it O(n).
- **Checking `i > far` after updating `far`.** The unreachable index then extends the reach and the bug hides.
- **Assuming greedy works without a reason.** Test the choice on a small counter-example first (coins `[1, 3, 4]`, amount 6).
- **Maximum Product Subarray with plain Kadane.** A negative number turns the smallest product into the largest; track both max and min.

## Interview tips

- State the greedy choice in one sentence, then justify it: "if any optimal answer picks something else, swapping in mine is no worse."
- Try to break your own greedy with a 3-element example before coding. If it survives, say so.
- When greedy fails, say why and pivot: "local choices interact here, so I'll use DP."
- Expect follow-ups like "return the subarray, not just the sum" (track where `cur` restarted) or "minimum jumps" (Jump Game II, BFS-by-levels greedy).

## Practise it

Find them in the Problems tab.

- **Maximum Subarray**: Kadane, the template.
- **Jump Game**: track the farthest reach.
- **Jump Game II**: count levels: each jump covers the window up to the current farthest reach.
- **Gas Station**: the worked example.
- **Hand of Straights**: always start a group from the smallest remaining card.
- **Merge Triplets to Form Target Triplet**: keep only triplets that never exceed the target.
- **Partition Labels**: extend the current part to the last occurrence of every char in it.
- **Valid Parenthesis String**: track the range of possible open counts.
