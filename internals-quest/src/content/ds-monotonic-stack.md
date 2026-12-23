## The idea

A **monotonic stack** keeps its elements in sorted order from bottom to top. Before pushing a new element, you pop everything that would break the order. The pops are the useful part: **the element you are pushing is the answer for every element it pops**.

Take "next greater element": for each value, find the first value to its right that is larger. Keep a stack of indices still waiting for an answer, with values **decreasing** from bottom to top. When a bigger value arrives, it is the next greater element for every smaller value on top of the stack.

```text
temps:  73  74  75  71  69  72  76
index:   0   1   2   3   4   5   6

i=0 push 0                stack [73]
i=1 74 > 73: pop 0 (ans 1)  push 1   [74]
i=2 75 > 74: pop 1 (ans 1)  push 2   [75]
i=3 71 < 75: push 3                  [75 71]
i=4 69 < 71: push 4                  [75 71 69]
i=5 72 > 69: pop 4 (ans 1); 72 > 71: pop 3 (ans 2); push 5   [75 72]
i=6 76 > 72: pop 5 (ans 1); 76 > 75: pop 2 (ans 4); push 6   [76]
```

Each index is pushed once and popped at most once, so the whole thing is **O(n)** even though there is a `while` inside the `for`.

Choose the direction from the question:

| You want, for each element | Stack order (bottom to top) | Pop while |
|---|---|---|
| Next **greater** to the right | decreasing | `nums[top] < nums[i]` |
| Next **smaller** to the right | increasing | `nums[top] > nums[i]` |
| Previous greater / smaller | same orders | read the top **after** popping, before pushing |

Store **indices**, not values. You can always get the value from the index, and many answers need a distance (`i - top`) or a width.

**Largest Rectangle in Histogram** is the classic hard version. For each bar, the widest rectangle at its height stretches left to the previous smaller bar and right to the next smaller bar. An increasing stack finds both: when bar i pops bar `top`, i is the next smaller to the right, and the new top of the stack is the previous smaller to the left.

## Spot it in a problem

- "Next greater", "next warmer day", "how many days until", "first element to the right that is larger".
- "For each element, how far can it extend" before something smaller or bigger blocks it.
- "Largest rectangle", "maximal rectangle in a binary matrix" (a histogram per row).
- Stock span, "number of visible people", "remove k digits to make the smallest number".
- A brute force that, for each i, scans right until it finds something bigger or smaller: O(n^2) that wants to be O(n).

## The template

```java
// Next greater element to the right; -1 if none.
int[] nextGreater(int[] nums) {
    int n = nums.length;
    int[] ans = new int[n];
    Arrays.fill(ans, -1);
    Deque<Integer> stack = new ArrayDeque<>();      // indices; values decreasing
    for (int i = 0; i < n; i++) {
        while (!stack.isEmpty() && nums[stack.peek()] < nums[i]) {
            ans[stack.pop()] = nums[i];             // i resolves everything smaller
        }
        stack.push(i);                              // i waits for its own answer
    }
    return ans;                                     // indices left in the stack keep -1
}
```

## Worked example

**Daily Temperatures**: given daily temperatures, return for each day how many days you wait for a warmer one, or 0 if none comes.

1. "First warmer day to the right" is next greater element. The answer is a **distance**, so store indices.
2. Walk the days left to right with a stack of days still waiting, temperatures decreasing from bottom to top.
3. On day i, while today is warmer than the day on top, pop that day `j` and set `answer[j] = i - j`.
4. Push day i. It waits for its own warmer day.
5. Days still in the stack at the end never got a warmer day; their answer stays 0.

```java
import java.util.*;

class Solution {
    public int[] dailyTemperatures(int[] temperatures) {
        int[] answer = new int[temperatures.length];        // defaults to 0
        Deque<Integer> stack = new ArrayDeque<>();
        for (int i = 0; i < temperatures.length; i++) {
            while (!stack.isEmpty() && temperatures[stack.peek()] < temperatures[i]) {
                int j = stack.pop();
                answer[j] = i - j;
            }
            stack.push(i);
        }
        return answer;
    }
}
```

`[73, 74, 75, 71, 69, 72, 76, 73]` gives `[1, 1, 4, 2, 1, 1, 0, 0]`.

The strict `<` matters: an equal temperature is not warmer, so it must not pop.

## Complexity

| Code | Time | Space | Why |
|---|---|---|---|
| Next greater element | O(n) | O(n) | each index pushed once, popped at most once |
| Daily Temperatures | O(n) | O(n) | same; a decreasing input never pops, so the stack can hold n |
| Largest Rectangle in Histogram | O(n) | O(n) | each bar pushed and popped once; area computed at pop time |
| Brute force scan right | O(n^2) | O(1) | for each i, up to n - i steps |

## Common mistakes

- **Storing values instead of indices**, then being unable to compute a distance or a width.
- **Wrong comparison direction or strictness.** `<=` versus `<` decides how equal values behave; read the problem's "strictly warmer" or "at least as tall".
- **Forgetting the leftovers.** Indices still on the stack need a default answer, or (in Largest Rectangle) need a final flush with a sentinel height of 0.
- **Computing the width wrong in Largest Rectangle.** After popping `top`, the width is `i` if the stack is empty, otherwise `i - stack.peek() - 1`.
- **Thinking the nested loop is O(n^2)** and abandoning a correct solution. Count pushes and pops instead.

## Interview tips

- Name the pattern: "this is next greater element, so a monotonic decreasing stack of indices."
- Give the amortised argument: "each index is pushed once and popped once, so O(n) total."
- Say what the stack means at any moment: "indices still waiting for a warmer day, coldest on top."
- For Largest Rectangle, explain "each bar's rectangle is bounded by the previous and next smaller bars" before coding; the code follows from that.
- Mention the circular variant (Next Greater Element II): loop i from 0 to 2n - 1 and use `i % n`.

## Practise it

Find them in the Problems tab. Easiest first:

- **Daily Temperatures**: the worked example; answer is `i - j`.
- **Car Fleet**: sort by position, closest to the target first; push a car's arrival time only if it is slower than the fleet on top. The stack size is the fleet count.
- **Largest Rectangle in Histogram**: increasing stack; area at pop time with a 0-height sentinel at the end.
- **Trapping Rain Water**: also solvable with a decreasing stack; water fills between the popped bar's neighbours.
