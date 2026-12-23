## The idea

A stack is **last in, first out**: you `push` onto the top, `pop` from the top, and `peek` at the top without removing it. All three are O(1).

Reach for a stack when the most recent unfinished thing is the one you must deal with next. An opening bracket waits until its matching close arrives, and the most recent open bracket must close first. An RPN operator applies to the two most recent operands. A function call returns to the most recent caller.

```text
input: ( [ { } ] )
push (       [ (
push [       [ ( [
push {       [ ( [ {
read }  top is {  -> pop    [ ( [
read ]  top is [  -> pop    [ (
read )  top is (  -> pop    [ ]       empty at the end: valid
```

**Use `ArrayDeque`, not `Stack`.** `java.util.Stack` extends `Vector`, so every method is `synchronized` (a lock you pay for and do not need), and it inherits `get(i)`, `add(i, x)` and `remove(i)`, which let callers break the LIFO rule. Its iteration order is bottom to top, which surprises people. The Javadoc itself says to prefer `Deque`. `ArrayDeque` is a resizable circular array: fast, cache-friendly, no locks.

With `Deque<Integer> stack = new ArrayDeque<>()`:

| Stack operation | `Deque` method | When empty |
|---|---|---|
| push | `push(x)` (same as `addFirst`) | n/a |
| pop | `pop()` | throws `NoSuchElementException` |
| peek | `peek()` | returns `null` |
| is empty | `isEmpty()` | n/a |

`ArrayDeque` rejects `null` elements, which is a feature: `peek()` returning `null` always means empty.

A stack can also carry **extra state per entry**. Min Stack pushes the current minimum alongside each value, so `getMin()` is O(1) and stays correct after pops.

## Spot it in a problem

- **Matching pairs**: brackets, tags, "remove adjacent duplicates", "backspace string compare".
- **Postfix or nested expressions**: Reverse Polish Notation, a basic calculator, decoding `3[a2[c]]`.
- "Undo the most recent", "go back to the previous", "simplify a path with `..`".
- Turning recursion into iteration (DFS with an explicit stack).
- "O(1) min / max while pushing and popping": a stack with auxiliary state.

## The template

```java
Deque<Character> stack = new ArrayDeque<>();
for (char c : s.toCharArray()) {
    if (opensSomething(c)) {
        stack.push(c);                       // remember what is still open
    } else {
        if (stack.isEmpty()) return false;   // nothing to match against
        char open = stack.pop();
        if (!matches(open, c)) return false;
    }
}
return stack.isEmpty();                      // nothing left unclosed
```

## Worked example

**Evaluate Reverse Polish Notation**: given tokens like `["2", "1", "+", "3", "*"]`, evaluate the expression. Operators are `+ - * /`, division truncates toward zero.

1. In postfix, an operator applies to the two values right before it. "Most recent two" means a stack.
2. Number: push it.
3. Operator: pop twice. The **first** pop is the right operand, the second is the left. Order matters for `-` and `/`.
4. Push the result back; it becomes an operand for the next operator.
5. At the end, the stack holds one value: the answer.

```java
import java.util.*;

class Solution {
    public int evalRPN(String[] tokens) {
        Deque<Integer> stack = new ArrayDeque<>();
        for (String t : tokens) {
            switch (t) {
                case "+", "-", "*", "/" -> {
                    int b = stack.pop();     // right operand comes off first
                    int a = stack.pop();
                    stack.push(switch (t) {
                        case "+" -> a + b;
                        case "-" -> a - b;
                        case "*" -> a * b;
                        default -> a / b;    // Java int division truncates toward zero
                    });
                }
                default -> stack.push(Integer.parseInt(t));
            }
        }
        return stack.pop();
    }
}
```

`["2", "1", "+", "3", "*"]` gives 9, and `["4", "13", "5", "/", "+"]` gives 6 (13 / 5 = 2, then 4 + 2).

**Min Stack** in the same style: push an `int[] {value, minSoFar}` pair, where `minSoFar = Math.min(value, stack.peek()[1])`. `getMin()` reads the top's second slot.

## Complexity

| Code | Time | Space | Why |
|---|---|---|---|
| `push` / `pop` / `peek` on `ArrayDeque` | O(1) amortised | O(n) total | array access at the head; occasional doubling |
| Valid Parentheses | O(n) | O(n) | one push or pop per character; all opens in the worst case |
| Evaluate RPN | O(n) | O(n) | each token pushed once and popped at most once |
| Min Stack, every operation | O(1) | O(n) | one extra int per entry |

## Common mistakes

- **Popping an empty stack.** `")"` alone or `"())"` makes `pop()` throw. Check `isEmpty()` first.
- **Forgetting the final `isEmpty()` check.** `"(("` never fails a match but is not valid.
- **Swapping operands.** `a - b` with `a` popped first computes the wrong sign for `["4", "2", "-"]`.
- **Comparing `Integer` with `==`** in a min stack (`stack.peek() == minStack.peek()`). It fails for values outside -128..127. Use `.equals` or store ints in an `int[]`.
- **Using `Stack` and iterating it**, expecting top-first order. `Stack` iterates bottom to top; `ArrayDeque` used with `push` iterates top to bottom.
- **Storing only the global minimum** in Min Stack, so popping the minimum leaves a stale value.

## Interview tips

- Say why a stack: "the most recently opened bracket must close first; that is last in, first out."
- Mention `ArrayDeque` over `Stack` and give the reason (synchronised `Vector`, leaky API). Interviewers notice.
- For RPN, call out operand order and truncating division before writing the code.
- For Min Stack, offer both designs: a pair per entry, or a second stack that only pushes when the value is a new minimum.
- Walk through an invalid input (`"(]"`, `"(("`) to show each failure path.

## Practise it

All in "Stack"; find them in the Problems tab. Easiest first:

- **Valid Parentheses**: the template, with a map from each closer to its opener.
- **Min Stack**: store the minimum with each entry.
- **Evaluate Reverse Polish Notation**: the worked example; pop order decides `-` and `/`.
- **Generate Parentheses**: backtracking, but the "never close more than you opened" rule is the same invariant as a stack's depth.

Daily Temperatures, Car Fleet and Largest Rectangle in Histogram use a monotonic stack; see the next level.
