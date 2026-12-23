## The idea

You will rarely write a sort in an interview, but you will be asked how the two big ones work, what they cost, and which one Java uses. You will also sort as the first step of many solutions.

**Merge sort** splits the array in half, sorts each half, then merges the two sorted halves by repeatedly taking the smaller front element. It is always O(n log n), it is **stable** (equal elements keep their original order), and it needs an O(n) buffer.

**Quicksort** picks a pivot, **partitions** the array so smaller values go left and larger go right, then sorts each side. It works in place and is fast in practice, but it is not stable. With a bad pivot (say, always the last element on already-sorted input) every partition peels off one element, and the cost becomes O(n²). A random pivot makes that vanishingly unlikely.

```text
merge sort                     quicksort (pivot 5)
[5 2 8 1] → [5 2] [8 1]        [3 8 2 5 1 9 5]
          → [2 5] [1 8]        → [3 2 1] [5 5] [8 9]   partition
          → [1 2 5 8] merge    → sort each side
```

**What Java uses.** `Arrays.sort(int[])` and the other primitive overloads use **dual-pivot quicksort**: two pivots, three partitions, very fast on real hardware. Stability does not matter for primitives, since two equal `int`s are indistinguishable. `Arrays.sort(Object[])`, `Collections.sort` and `List.sort` use **TimSort**: a stable merge sort that finds runs that are already sorted and merges them. It is O(n) on sorted input and O(n log n) worst case.

**Comparator chains** describe multi-key orders:

```java
record Person(String name, int age) {}

Comparator<Person> byAgeThenName =
    Comparator.comparingInt(Person::age).thenComparing(Person::name);
```

`.reversed()` reverses the **whole chain** it is called on, not only the last key.

## Spot it in a problem

- "Merge overlapping intervals", "meeting rooms", "minimum arrows": sort by start or end, then sweep once.
- Pair finding (3Sum, two-sum variants): sort, then use two pointers.
- Grouping by a canonical form: sorting each word's letters gives the key for anagrams.
- "Sort by X, then by Y": a `Comparator` chain.
- "Keep the original order for ties": you need a **stable** sort.
- Values in a small known range (ages, 0..100): counting sort is O(n + k).

## The template

Merge sort. Know it well enough to write in five minutes, because the merge step reappears in linked lists, inversion counting and external sorting.

```java
void mergeSort(int[] a, int[] buf, int lo, int hi) {    // sorts a[lo..hi)
    if (hi - lo < 2) return;                            // 0 or 1 element: done
    int mid = lo + (hi - lo) / 2;
    mergeSort(a, buf, lo, mid);
    mergeSort(a, buf, mid, hi);
    int i = lo, j = mid, k = lo;
    while (i < mid && j < hi) buf[k++] = (a[i] <= a[j]) ? a[i++] : a[j++]; // <= keeps it stable
    while (i < mid) buf[k++] = a[i++];                  // copy leftovers from the left half
    while (j < hi) buf[k++] = a[j++];                   // and from the right half
    System.arraycopy(buf, lo, a, lo, hi - lo);
}
```

Call it as `mergeSort(a, new int[a.length], 0, a.length)`. Allocate the buffer once, not on every call.

## Worked example

**Merge Intervals**: given intervals like `[[1,3],[8,10],[2,6]]`, merge every overlapping pair and return the result, here `[[1,6],[8,10]]`.

1. Unsorted, any interval could overlap any other: O(n²) pairs to check.
2. Sort by start. Now an interval can only overlap the one **currently being built**, because everything later starts at or after it.
3. Sweep: if the next start is ≤ the current end, extend the end with `max`. Otherwise close the current interval and start a new one.
4. Use `Integer.compare`, not `a[0] - b[0]`, so huge or negative starts cannot overflow.

```java
int[][] merge(int[][] intervals) {
    Arrays.sort(intervals, (x, y) -> Integer.compare(x[0], y[0]));
    List<int[]> out = new ArrayList<>();
    int[] cur = intervals[0];
    for (int[] next : intervals) {
        if (next[0] <= cur[1]) {
            cur[1] = Math.max(cur[1], next[1]);   // overlap: stretch the current one
        } else {
            out.add(cur);                         // gap: close it, start fresh
            cur = next;
        }
    }
    out.add(cur);
    return out.toArray(new int[0][]);
}
```

The `max` matters: `[1,10]` followed by `[2,3]` must stay `[1,10]`, not shrink to `[1,3]`.

## Complexity

| Algorithm | Best | Average | Worst | Extra space | Stable |
|---|---|---|---|---|---|
| Merge sort | n log n | n log n | n log n | O(n) | Yes |
| Quicksort | n log n | n log n | n² | O(log n) stack | No |
| TimSort (`Object[]`) | n | n log n | n log n | O(n) | Yes |
| Dual-pivot quicksort (`int[]`) | n log n | n log n | n log n in modern JDKs | O(log n) | No |
| Counting sort | n + k | n + k | n + k | O(k) | Yes |

Merge Intervals is O(n log n) for the sort plus O(n) for the sweep. The output list is O(n) space.

Since JDK 14 the primitive sort falls back to heapsort when recursion gets too deep, so it no longer degrades to n².

## Common mistakes

- **`(a, b) -> a - b` comparators.** Subtraction overflows for values far apart, such as `Integer.MIN_VALUE` and 1, and the sort silently comes out wrong. Use `Integer.compare(a, b)` or `Comparator.comparingInt`.
- **Forgetting leftovers in the merge.** When one half runs out, the rest of the other half must still be copied.
- **`<` instead of `<=` in the merge.** Still sorted, but no longer stable.
- **Quicksort recursing on `[lo, p]` instead of `[lo, p - 1]`** with Lomuto partition. The pivot is already in place. Including it can recurse forever.
- **`.reversed()` at the end of a chain** when you only wanted one key descending. Pass `Comparator.reverseOrder()` to that one `thenComparing` instead.
- **Sorting an `int[]` with a comparator.** `Arrays.sort(int[], Comparator)` does not exist. Box to `Integer[]` or sort a stream.

## Interview tips

- When you sort as a preprocessing step, say it: "Sorting costs O(n log n), which dominates the O(n) sweep."
- Ask whether you may modify the input. If not, sort a copy and say so.
- If asked "which sort would you use?", answer with the trade-off: stability, memory, and worst case. "Merge sort when I need stable or guaranteed n log n, quicksort for in-place speed."
- Know why linked lists use merge sort: merging only relinks nodes, so it needs no random access and no extra array.

## Practise it

The search module's list has no pure sorting problems. These from the Problems tab start with a sort:

- **Contains Duplicate**: sort, then compare neighbours. O(n log n) and O(1) extra space versus the O(n) `HashSet`.
- **Meeting Rooms**: sort by start, then check each start against the previous end.
- **Merge Intervals**: the worked example.
- **Non-overlapping Intervals**: sort by end and greedily keep the earliest-ending intervals.
- **3Sum**: sort first, then fix one number and run two pointers on the rest.
