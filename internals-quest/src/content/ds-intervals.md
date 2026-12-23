## The idea

Interval problems give you pairs `[start, end]`: meetings, bookings, ranges of numbers. Unsorted, every pair could overlap every other pair, which is O(n²) to check. **Sort first** and overlaps can only happen between neighbours, so one pass is enough.

The overlap condition, for closed intervals `[a1, b1]` and `[a2, b2]`:

```text
overlap  ⇔  a1 <= b2  &&  a2 <= b1

  [a1 ------ b1]
         [a2 ------ b2]      overlap: each starts before the other ends

  [a1 -- b1]
                [a2 -- b2]   no overlap: a2 > b1
```

Once sorted by start (`a1 <= a2`), the test shrinks to `a2 <= b1`: does the next interval start before the current one ends? Whether touching endpoints (`a2 == b1`) count as overlap depends on the problem. Meetings `[1, 2]` and `[2, 3]` can share a room; for Merge Intervals, `[1, 2]` and `[2, 3]` merge into `[1, 3]`. Read the examples.

Which key you sort by depends on the question:

| Question | Sort by | Why |
|---|---|---|
| Merge overlapping intervals | start | the next overlap is always the next interval |
| Insert into a sorted list | already sorted | three phases: before, overlapping, after |
| Remove fewest to make non-overlapping | **end** | keeping the interval that ends first leaves the most room |
| Minimum rooms / platforms / arrows | start (plus a heap), or a sweep line | count how many are open at once |

**Non-overlapping Intervals** is the interval-scheduling greedy: sort by end, keep an interval if it starts at or after the last kept end, otherwise remove it. The exchange argument: the interval that ends first can replace the first interval of any optimal answer without causing a new clash.

**Meeting Rooms II** asks for the most meetings running at once. Sort by start and keep a min-heap of end times for rooms in use. Before placing a meeting, free the room that ends earliest if it has ended. The heap's size at the end is the room count. The **sweep line** alternative: sort all starts and all ends separately and walk both with two pointers, `+1` on a start and `-1` on an end.

## Spot it in a problem

- Input is a list of `[start, end]` pairs: meetings, bookings, ranges, balloons.
- "Merge", "overlap", "conflict", "free time", "insert a new interval".
- "Minimum number of rooms / platforms / servers" means maximum overlap at any moment.
- "Remove the fewest" or "keep the most" non-overlapping means sort by end and go greedy.
- Queries "which interval covers point x" suggests sorting both intervals and queries, then a heap.

## The template

```java
// Merge Intervals: sort by start, then extend the last merged interval or start a new one.
int[][] merge(int[][] intervals) {
    Arrays.sort(intervals, (x, y) -> Integer.compare(x[0], y[0]));
    List<int[]> out = new ArrayList<>();
    for (int[] cur : intervals) {
        if (out.isEmpty() || out.getLast()[1] < cur[0]) {
            out.add(cur);                                        // gap: new interval
        } else {
            out.getLast()[1] = Math.max(out.getLast()[1], cur[1]);  // overlap: extend
        }
    }
    return out.toArray(new int[0][]);
}
```

`List.getLast()` is Java 21. Use `Integer.compare` in the comparator rather than `x[0] - y[0]`, which overflows for large negative and positive values.

## Worked example

**Meeting Rooms II**: given meeting times `[start, end]`, return the minimum number of rooms so no two meetings in the same room overlap. A meeting ending at time t frees the room for one starting at t.

1. Sort meetings by start, so you assign rooms in the order meetings begin.
2. Keep a min-heap of end times, one per room in use. The top is the room that frees up first.
3. For each meeting: if the earliest end is `<= start`, that room is free; `poll` it. Then `offer` this meeting's end (reusing or opening a room).
4. The heap never shrinks below the number of meetings running at once, and it only grows when every room is busy. Its final size is the answer.

```java
int minMeetingRooms(int[][] intervals) {
    Arrays.sort(intervals, (x, y) -> Integer.compare(x[0], y[0]));
    var ends = new PriorityQueue<Integer>();       // end times of rooms in use
    for (int[] m : intervals) {
        if (!ends.isEmpty() && ends.peek() <= m[0]) {
            ends.poll();                           // earliest room is free: reuse it
        }
        ends.offer(m[1]);
    }
    return ends.size();
}
```

`[[0, 30], [5, 10], [15, 20]]` returns 2. `[[7, 10], [2, 4]]` returns 1.

## Complexity

| Algorithm | Time | Space | Why |
|---|---|---|---|
| Merge Intervals | O(n log n) | O(n) | the sort dominates; output can hold n intervals |
| Insert Interval (input sorted) | O(n) | O(n) | one pass, no sort needed |
| Non-overlapping Intervals | O(n log n) | O(1) extra | sort by end, one pass |
| Meeting Rooms II, heap | O(n log n) | O(n) | sort, plus one heap operation per meeting |
| Meeting Rooms II, sweep line | O(n log n) | O(n) | two sorted arrays of starts and ends |

## Common mistakes

- **Forgetting to sort.** Merge Intervals on `[[2, 6], [1, 3]]` then misses the overlap.
- **Replacing the end instead of taking the max.** `[[1, 10], [2, 3]]` must stay `[1, 10]`, not shrink to `[1, 3]`.
- **Comparator `a[0] - b[0]`.** It overflows for values near `Integer.MIN_VALUE` / `MAX_VALUE`; use `Integer.compare`.
- **Wrong boundary for touching intervals.** `<` versus `<=` decides whether `[1, 2]` and `[2, 3]` clash. Check the examples.
- **Sorting by start for Non-overlapping Intervals.** A long interval that starts early blocks many short ones; sort by end.
- **Mutating the input** when merging in place, if the caller still needs it. Say it out loud or copy.

## Interview tips

- Ask first: "are the intervals sorted?" and "do touching endpoints overlap?". Both change the code.
- Draw the intervals on a number line. Overlaps and the right sort key become obvious.
- For Meeting Rooms II, mention both the heap and the sweep line, and say they have the same complexity.
- Follow-ups: "return which room each meeting uses" (store room ids in the heap), "stream of intervals" (a `TreeMap` keyed by start).

## Practise it

Find them in the Problems tab. Meeting Rooms and Meeting Rooms II need LeetCode Premium; NeetCode has free versions.

- **Meeting Rooms**: sort by start; any overlap between neighbours means false.
- **Merge Intervals**: the template.
- **Insert Interval**: already sorted; copy before, merge the overlaps, copy after.
- **Non-overlapping Intervals**: sort by end, count the ones you must drop.
- **Meeting Rooms II**: the worked example.
- **Minimum Interval to Include Each Query**: sort intervals and queries, min-heap by interval size.
