## The idea

A recursive function solves a problem by calling itself on a **smaller version** of the same problem. It needs two parts:

- A **base case**: an input small enough to answer directly, with no further calls.
- A **recursive step**: shrink the input, call yourself, and combine the answer.

Each call gets its own **stack frame**: a slot on the thread's call stack that holds the parameters, local variables and the return address. Frames pile up as you go deeper and pop off as calls return. Nothing is shared between frames unless you pass it in or store it in a field.

```text
fact(3)                      stack (top at the bottom)
  -> 3 * fact(2)             [fact n=3]
         -> 2 * fact(1)      [fact n=3][fact n=2]
                -> 1         [fact n=3][fact n=2][fact n=1]   base case
         <- 2 * 1 = 2        [fact n=3][fact n=2]
  <- 3 * 2 = 6               [fact n=3]
```

The stack is finite. A Java thread's stack is usually 512 KB to 1 MB (set with `-Xss`), which in practice gives you thousands to tens of thousands of frames, depending on how big each frame is. Go deeper and the JVM throws `StackOverflowError`. Java does **not** do tail-call optimisation, so writing the call last does not save you.

That limit is why you should know how to turn recursion into a loop. Every recursive function can be rewritten with an explicit stack (`ArrayDeque`) that you manage yourself. When the recursion only goes one way (a tail call, like walking a linked list), a plain `while` loop is enough.

Some recursions repeat work. Naive Fibonacci calls `fib(n-2)` from both `fib(n)` and `fib(n-1)`, so the call tree has about 2^n nodes. Caching each answer the first time you compute it (**memoization**) collapses that to n distinct calls. That is the bridge to dynamic programming, which gets its own module.

## Spot it in a problem

- The input is **self-similar**: a tree, a nested list, a directory, a JSON document.
- The answer for n is defined in terms of the answer for n-1 or n/2 ("the number of ways to climb n stairs").
- "Generate all" subsets, permutations or combinations: a choice at each step, then recurse.
- Divide and conquer: split the input in half, solve each half, merge (merge sort, fast power).
- The iterative version needs you to remember "where you were" at several levels: that is a stack, and recursion gives you one for free.

## The template

```java
static int solve(int n) {
    // 1. Base case: the smallest input, answered directly.
    if (n <= 1) return n;

    // 2. Shrink the problem and trust the recursive call.
    int smaller = solve(n - 1);

    // 3. Combine the sub-answer into this level's answer.
    return smaller + n;
}

// With memoization: same shape, plus a cache checked first.
static long fib(int n, Map<Integer, Long> memo) {
    if (n <= 1) return n;
    Long cached = memo.get(n);
    if (cached != null) return cached;
    long result = fib(n - 1, memo) + fib(n - 2, memo);
    memo.put(n, result);
    return result;
}
```

Write the base case first. Then assume the recursive call already works for the smaller input (the "leap of faith") and only think about one level.

## Worked example

**Pow(x, n)**: compute x raised to the integer power n, where n can be negative and as large as 2^31 - 1.

1. Multiplying x by itself n times is O(n), and n can be two billion. Too slow.
2. Notice that x^n = (x^(n/2))^2 when n is even, and x * (x^(n/2))^2 when n is odd. Each step halves n, so there are about log2(n) levels.
3. Compute the half power **once** and square it. Calling `pow(x, n/2) * pow(x, n/2)` would make two calls per level and bring you back to O(n).
4. Negative n: x^-n = 1 / x^n. Careful: `-Integer.MIN_VALUE` overflows back to itself, so widen n to `long` before negating.
5. Base case: n == 0 returns 1.

```java
class Solution {
    public double myPow(double x, int n) {
        long N = n;                 // widen first: -(-2^31) overflows an int
        if (N < 0) {
            x = 1 / x;
            N = -N;
        }
        return fastPow(x, N);
    }

    private double fastPow(double x, long n) {
        if (n == 0) return 1.0;     // base case
        double half = fastPow(x, n / 2);   // one call, reused
        return (n % 2 == 0) ? half * half : half * half * x;
    }
}
```

The depth is about 31 frames even for the largest input, so stack overflow is not a concern here.

## Complexity

| Code | Time | Space | Why |
|---|---|---|---|
| Linear recursion `solve(n - 1)` | O(n) | O(n) | n frames, each O(1) work, all on the stack at once |
| Naive `fib(n)` | O(2^n) | O(n) | the call tree doubles per level, but only one path is on the stack at a time |
| Memoized `fib(n)` | O(n) | O(n) | each n computed once; the map and the stack both hold n entries |
| `myPow` | O(log n) | O(log n) | n halves every call; one frame per halving |

Rule of thumb: time = number of calls × work per call. Space = maximum depth × frame size, plus whatever you cache.

## Common mistakes

- **Missing or unreachable base case.** `if (n == 0)` with an input that skips zero (n goes 3, 1, -1...) recurses until `StackOverflowError`.
- **Not shrinking the input.** Calling `solve(n)` from `solve(n)`, or passing the same list instead of a sublist.
- **Calling the same subproblem twice per level**, as in `pow(x, n/2) * pow(x, n/2)`. Store it in a local first.
- **Integer overflow on negation**: `-n` when n is `Integer.MIN_VALUE`. Widen to `long`.
- **Sharing a mutable list across branches** without undoing the change (in backtracking, `add` then forget to `remove`), so later branches see stale items.
- **Recursing a million deep** on a skewed tree or a long linked list and blowing the stack. Use an explicit stack when depth can reach n.

## Interview tips

- State the base case and the recurrence out loud before writing code: "f(n) = f(n-1) + f(n-2), base cases f(0) = 0 and f(1) = 1."
- Always mention stack space. "This is O(n) extra space because of the call stack" is a point interviewers listen for.
- Expect the follow-up "can you do it iteratively?" Know how to replace the call stack with an `ArrayDeque`.
- If the same arguments repeat, say "these subproblems overlap, so I'll memoize" before the interviewer has to ask.
- Draw the call tree for a small input (n = 4). It shows the repeated work and the depth at a glance.

## Practise it

Find them in the Problems tab. These are recursive at heart, easiest first:

- **Climbing Stairs**: the Fibonacci recurrence; memoize it or it times out.
- **Reverse Linked List**: write it recursively, then iteratively, and compare stack space.
- **Maximum Depth of Binary Tree**: one-line recursion over the left and right subtrees.
- **Pow(x, n)**: the worked example; watch the `Integer.MIN_VALUE` edge.
- **Subsets**: include or skip each element, recurse on the rest.
