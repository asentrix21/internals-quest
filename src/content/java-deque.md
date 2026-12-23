## The idea

A `Deque` ("deck") is a double-ended queue: add and remove at the head or the tail in O(1). That one interface covers both a **stack** (last in, first out) and a **FIFO queue**, which is why you see it in nearly every BFS, DFS and sliding-window solution.

Java gives you two general-purpose implementations, `ArrayDeque` and `LinkedList`. The Javadoc itself says `ArrayDeque` is "likely to be faster than `Stack` when used as a stack, and faster than `LinkedList` when used as a queue". Know why, and know the few cases where that flips.

## How it works inside

**`ArrayDeque` is a circular buffer.** It keeps an `Object[]` plus two indexes, `head` and `tail`. `addFirst` moves `head` one slot left, `addLast` writes at `tail` and moves it right, and both wrap around the end of the array. Nothing is ever shifted.

```text
elements: [ c | d | _ | _ | _ | a | b ]
                    ^tail       ^head        logical order: a b c d
```

When the buffer fills it grows (roughly doubling while small, then by 50%), copying once, so adds are amortised O(1). Because the elements sit in one array, iteration and `poll` walk memory the CPU has already pulled into cache.

**`LinkedList` is a doubly linked list.** Every element gets its own `Node` object with `item`, `prev` and `next` fields: about 24 bytes per node with compressed pointers, plus the element itself, versus 4 bytes per slot in an `ArrayDeque`. Nodes are scattered on the heap, so walking the list is a chain of cache misses, and every add allocates an object the GC must later collect.

**Null rules.** `ArrayDeque` rejects `null` (NPE), because `poll()` and `peek()` use `null` to mean "empty". `LinkedList` accepts `null`, which makes `poll() == null` ambiguous.

**Method pairs.** Each operation comes in two flavours, one that throws on failure and one that returns a special value:

| Operation | Throws | Returns null / false |
|---|---|---|
| Insert at tail | `addLast` / `add` | `offerLast` / `offer` |
| Remove head | `removeFirst` / `remove` / `pop` | `pollFirst` / `poll` |
| Look at head | `getFirst` / `element` | `peekFirst` / `peek` |

`push` is `addFirst` and `pop` is `removeFirst`. A stack and a queue both read from the **head**; they differ only in where they add.

**`Stack` is legacy (Java 1.0).** It extends `Vector`, so every method is `synchronized` (a lock you pay for even on one thread), and it exposes `get(i)` and `add(0, x)`, which let callers break the stack abstraction. It also iterates bottom-to-top, the opposite of `ArrayDeque`.

**When `LinkedList` still makes sense:** you need `null` elements, you need one object that is both a `List` and a `Deque`, or you remove many elements from the middle *during* iteration with a `ListIterator` (each removal is O(1) relinking, no shifting). For large lists even that often loses to `ArrayList.removeIf`.

## Code you will write

```java
import java.util.*;

record Task(String id, List<String> dependsOn) {}

class Scheduler {
    // FIFO queue: offer at the tail, poll from the head. Breadth-first order.
    static List<String> bfs(Map<String, Task> tasks, String start) {
        Deque<String> queue = new ArrayDeque<>();
        Set<String> seen = new HashSet<>();
        List<String> order = new ArrayList<>();
        queue.offer(start);
        seen.add(start);
        while (!queue.isEmpty()) {
            String id = queue.poll();
            order.add(id);
            for (String dep : tasks.get(id).dependsOn())
                if (seen.add(dep)) queue.offer(dep);
        }
        return order;
    }

    // Stack: push and pop at the head. Checks nested brackets in a request template.
    static boolean balanced(String s) {
        Deque<Character> stack = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            switch (c) {
                case '(', '[', '{' -> stack.push(c);
                case ')', ']', '}' -> {
                    if (stack.isEmpty()) return false;
                    char open = stack.pop();
                    if ("([{".indexOf(open) != ")]}".indexOf(c)) return false;
                }
                default -> { }
            }
        }
        return stack.isEmpty();
    }

    public static void main(String[] args) {
        var tasks = Map.of(
                "deploy", new Task("deploy", List.of("build", "migrate")),
                "build", new Task("build", List.of("fetch")),
                "migrate", new Task("migrate", List.of()),
                "fetch", new Task("fetch", List.of()));
        System.out.println(bfs(tasks, "deploy"));   // [deploy, build, migrate, fetch]
        System.out.println(balanced("{a:[1,(2)]}")); // true
        System.out.println(balanced("(]"));          // false
    }
}
```

## Coming from Rails

- A Ruby `Array` with `push`/`pop` is a stack, and with `push`/`shift` a queue. Ruby's `shift` is O(1) too because MRI moves a start offset, much like `ArrayDeque`'s `head`.
- Ruby has no linked list in its core library, and you rarely miss it. Treat `LinkedList` in Java the same way: a special-purpose tool.
- Sidekiq or a Redis list is a queue *between processes*. Within one JVM, a queue between threads is a `BlockingQueue` (`ArrayBlockingQueue`, `LinkedBlockingQueue`), not an `ArrayDeque`, which is not thread-safe.
- Ruby arrays happily hold `nil`. `ArrayDeque` refuses `null`; use `Optional` or a sentinel record if you need "no value".

## Gotchas

- **`push` in a BFS.** `push` adds at the head, so the "queue" becomes a stack and you get depth-first order. Use `offer`/`poll` for FIFO and `push`/`pop` for LIFO, and don't mix them.
- **`pop()` on an empty deque throws** `NoSuchElementException`. Use `poll()` and check for `null`, or test `isEmpty()` first.
- **`offer(null)` on `ArrayDeque` throws NPE.** Filter nulls before they reach the deque.
- **Using `Stack` in new code.** Swap in `Deque<Integer> stack = new ArrayDeque<>()`; the `push`/`pop`/`peek` names stay the same, but `toString` and iteration order flip to top-first.
- **`linkedList.get(i)` in a loop** is O(n) per call, O(n²) total. Iterate with for-each, or use an `ArrayList`.
- **Sharing an `ArrayDeque` across threads** corrupts it. Use `ConcurrentLinkedDeque` or a `BlockingQueue`.

## Interview questions

**Why is `ArrayDeque` faster than `LinkedList` as a queue?** Both are O(1), but `ArrayDeque` stores elements in one contiguous array with no per-element node, so it allocates less, uses less memory and stays in CPU cache. `LinkedList` allocates a node per element and chases pointers.

**Why shouldn't you use `java.util.Stack`?** It extends `Vector`, so it is synchronized for no benefit and leaks list operations like `get(i)` that break the abstraction. `Deque` via `ArrayDeque` is the recommended replacement.

**Why does `ArrayDeque` reject null?** `poll` and `peek` return `null` to signal an empty deque. Allowing null elements would make that signal ambiguous.

**When would you pick `LinkedList`?** When you need null elements, a single type that is both `List` and `Deque`, or O(1) removal at an iterator's position. Otherwise `ArrayList` or `ArrayDeque` wins.

## Try it

In `jshell`:

```java
var s = new Stack<Integer>();
var d = new ArrayDeque<Integer>();
for (int i = 1; i <= 3; i++) { s.push(i); d.push(i); }
s                     // [1, 2, 3]: bottom first
d                     // [3, 2, 1]: top first
s.pop() == d.pop()    // true: both give 3
d.offer(9); d         // [2, 1, 9]: offer goes to the tail
d.offer(null)         // NullPointerException
```

Then time a million `offer`/`poll` pairs on an `ArrayDeque` and on a `LinkedList`. Expect `ArrayDeque` to come out ahead, and watch the GC log (`-Xlog:gc`) fill up faster for the linked list.
