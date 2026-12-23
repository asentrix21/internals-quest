## The idea

"Find the k largest" does not need a full sort. Keep a heap of the **best k seen so far** and let it reject everything else. The trick is the direction: to keep the k **largest**, use a **min-heap**. Its root is the weakest of your survivors, the one to throw out when something better arrives.

```text
k = 3, stream: 5 1 9 3 7 2

after 5 1 9    heap = {1, 5, 9}   root 1
3 arrives      {1, 3, 5, 9} → poll 1 → {3, 5, 9}
7 arrives      {3, 5, 7, 9} → poll 3 → {5, 7, 9}
2 arrives      {2, 5, 7, 9} → poll 2 → {5, 7, 9}
answer: {5, 7, 9}, and peek() = 5 is the 3rd largest
```

Each item costs one `offer` and at most one `poll` on a heap of size k, so the whole run is **O(n log k)** time and **O(k)** space. That beats sorting (O(n log n)) when k is small, and it works on a stream you cannot hold in memory.

| You want | Heap type | Root is |
|---|---|---|
| k largest | min-heap | the smallest kept, evict it |
| k smallest / k closest | max-heap | the largest kept, evict it |

There are two alternatives worth naming:

- **Quickselect** partitions the array like quicksort but only recurses into one side. O(n) on average, O(n²) worst case, and it needs the whole array in memory.
- **Bucket sort** for "top k frequent". Frequencies are between 1 and n, so make `n + 1` buckets indexed by count and read them from the top. O(n) total.

```java
List<Integer>[] buckets = new List[nums.length + 1];
for (var e : count.entrySet()) {
    int f = e.getValue();
    if (buckets[f] == null) buckets[f] = new ArrayList<>();
    buckets[f].add(e.getKey());
}
// walk buckets from nums.length down to 1, collecting until you have k
```

## Spot it in a problem

- "k largest", "k smallest", "kth largest", "top k", "k closest", "k most frequent".
- A stream with repeated "add a value, report the kth largest".
- n is huge and k is small (top 10 of a billion log lines).
- The ranking key is computed: distance, frequency, score. That is your comparator.

## The template

```java
// k largest values: min-heap capped at size k.
PriorityQueue<Integer> heap = new PriorityQueue<>();      // min-heap
for (int x : nums) {
    heap.offer(x);
    if (heap.size() > k) heap.poll();                       // drop the weakest
}
int kthLargest = heap.peek();

// Any ranking: pass a comparator that puts the WORST kept item at the root.
// k smallest by score -> max-heap by score:
PriorityQueue<Item> worstFirst = new PriorityQueue<>(
    Comparator.comparingInt(Item::score).reversed());
```

Use `Integer.compare` or `Comparator.comparingInt` instead of `(a, b) -> a - b`. Subtraction overflows for values far apart.

## Worked example

**K Closest Points to Origin.** Given points `[x, y]` and an integer k, return any k points nearest to `(0, 0)`.

Reasoning:

1. "Closest" means smallest distance, so this is k **smallest**. Use a max-heap, so the farthest kept point sits on top.
2. Compare squared distances, `x*x + y*y`. Square roots are slow and add floating-point noise, and the order is the same.
3. Push each point; if the heap grows past k, poll the farthest.
4. What remains is the answer, in no particular order. The problem accepts any order.

```java
public int[][] kClosest(int[][] points, int k) {
    PriorityQueue<int[]> heap = new PriorityQueue<>(
        (a, b) -> Integer.compare(dist(b), dist(a)));    // max-heap by distance
    for (int[] p : points) {
        heap.offer(p);
        if (heap.size() > k) heap.poll();                // evict the farthest
    }
    return heap.toArray(new int[0][]);
}

private int dist(int[] p) {
    return p[0] * p[0] + p[1] * p[1];
}
```

For `[[3, 3], [5, -1], [-2, 4]]` and k = 2, the squared distances are 18, 26 and 20, so the answer is `[3, 3]` and `[-2, 4]`.

## Complexity

| Approach | Time | Space |
|---|---|---|
| Heap of size k | O(n log k) | O(k) |
| Sort everything | O(n log n) | O(n) or O(log n) |
| Quickselect | O(n) average, O(n²) worst | O(1) extra |
| Bucket sort (top k frequent) | O(n) | O(n) |

- The heap never holds more than k + 1 items, so each operation is O(log k).
- Bucket sort works because counts are bounded by n, which turns sorting into indexing.

## Common mistakes

- Using a max-heap for k largest. You then evict the largest each time and keep the k smallest.
- Polling before offering (`if (size == k) poll(); offer(x);`). That throws out the current kth best even when the new item is worse.
- `(a, b) -> a - b` comparators that overflow on large or negative values.
- Assuming the heap's iteration order is sorted. Only repeated `poll()` comes out in order; sort the result if the problem asks.
- Computing `Math.sqrt` for distances, or squaring coordinates that can overflow `int` without checking the bounds.

## Interview tips

- Say the direction out loud: "k largest, so a min-heap of size k; its root is the kth largest".
- Give the complexity as O(n log k) and point out that it handles streams with O(k) memory.
- Mention quickselect as the O(n) average alternative, and say why you might still choose the heap: no worst case, and no need to hold or reorder the input.
- For top k frequent, offer bucket sort as the O(n) follow-up.

## Practise it

Find them in the Problems tab:

- **Kth Largest Element in a Stream**: the template inside a class; `add` returns `peek()`.
- **Last Stone Weight**: a max-heap simulation, a warm-up for heap mechanics.
- **Top K Frequent Elements**: count with a map, then a heap of size k or buckets.
- **K Closest Points to Origin**: the worked example.
- **Kth Largest Element in an Array**: heap of size k, or quickselect for O(n) average.
