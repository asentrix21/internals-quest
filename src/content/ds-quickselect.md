## The idea

Quickselect finds the k-th smallest (or largest) element without sorting everything. It borrows quicksort's partition step and then **recurses into one side only**.

After one partition the pivot sits at its final sorted position `p`. Everything left of `p` is smaller or equal, everything right is larger or equal. If you want index `target`:

- `p == target`: done, the pivot is the answer.
- `p < target`: the answer is on the right. Ignore the left.
- `p > target`: the answer is on the left. Ignore the right.

```text
find index 3 (4th smallest) in [7 2 9 4 5 1]
partition around 5 → [2 4 1 | 5 | 7 9]    p = 3 → answer 5
```

Quicksort does both sides and costs n log n. Quickselect keeps one side, so on average the work is n + n/2 + n/4 + ... ≈ 2n, which is **O(n)**. A bad pivot every time (the max on each round) shrinks the range by one and costs O(n²). Picking the pivot **at random** makes that practically impossible on any input.

The k-th **largest** is the element at index `n - k` in ascending order. Convert once at the start and the rest of the code thinks in ascending indexes.

**Two partition schemes:**

- **Lomuto**: pivot is the last element, one pointer `i` marks the end of the "smaller" zone. Easy to write. Many duplicates make it lopsided, because every value equal to the pivot lands on one side.
- **Hoare**: two pointers move inward from both ends and swap misplaced pairs. Fewer swaps, and equal values split evenly. Harder to get right, and the pivot does not end at a known index.

## Spot it in a problem

- "Find the **k-th largest / smallest**" in an unsorted array, asked once.
- "Return the **k closest / most frequent** items, in any order." Partition and keep one side.
- "Find the median" of an unsorted array (k = n / 2).
- The expected time is better than O(n log n), and you may modify the input.
- If the data **streams in** or you may not reorder the input, reach for a heap of size k instead.

## The template

Iterative, ascending order, Lomuto partition with a random pivot.

```java
int quickselect(int[] a, int target) {          // returns the value at sorted index target
    var rnd = new Random();
    int lo = 0, hi = a.length - 1;
    while (true) {
        int p = partition(a, lo, hi, lo + rnd.nextInt(hi - lo + 1));
        if (p == target) return a[p];
        if (p < target) lo = p + 1;              // answer is to the right
        else hi = p - 1;                         // answer is to the left
    }
}

int partition(int[] a, int lo, int hi, int pivotIndex) {
    swap(a, pivotIndex, hi);                     // move the pivot out of the way
    int pivot = a[hi], i = lo;                   // a[lo..i) holds values < pivot
    for (int j = lo; j < hi; j++) {
        if (a[j] < pivot) swap(a, i++, j);
    }
    swap(a, i, hi);                              // pivot lands at its final index
    return i;
}

void swap(int[] a, int i, int j) { int t = a[i]; a[i] = a[j]; a[j] = t; }
```

## Worked example

**Kth Largest Element in an Array**: return the k-th largest value in `nums`. For `[3,2,1,5,6,4]` and `k = 2` the answer is 5.

1. Sorted ascending, the k-th largest sits at index `n - k`. Here that is `6 - 2 = 4`.
2. Partition around a random pivot. Suppose it is 3. The array becomes `[2,1,3,5,6,4]` and `p = 2`.
3. `2 < 4`, so drop the left part and continue on indexes `3..5`.
4. Suppose the next pivot is 5. `[...,4,5,6]` gives `p = 4`. That is the target, so return 5.

```java
int findKthLargest(int[] nums, int k) {
    return quickselect(nums, nums.length - k);
}
```

The heap alternative, for comparison. A **min-heap** of size k keeps the k largest seen so far, and its top is the k-th largest:

```java
int findKthLargestHeap(int[] nums, int k) {
    var heap = new PriorityQueue<Integer>();     // min-heap
    for (int x : nums) {
        heap.offer(x);
        if (heap.size() > k) heap.poll();        // evict the smallest of the k+1
    }
    return heap.peek();
}
```

## Complexity

| Approach | Average time | Worst time | Extra space | Modifies input |
|---|---|---|---|---|
| Sort, then index | O(n log n) | O(n log n) | O(log n) | Yes (or copy it) |
| Quickselect, random pivot | O(n) | O(n²), very unlikely | O(1) iterative | Yes |
| Min-heap of size k | O(n log k) | O(n log k) | O(k) | No |

Quickselect is O(n) because each round handles a range about half the previous one. The heap is O(n log k) because each of n items costs one push and maybe one pop on a heap of size k.

## Common mistakes

- **Wrong target index.** For the k-th largest in an ascending partition, the target is `n - k`, not `k - 1`. `k - 1` gives the k-th smallest.
- **Moving the wrong boundary.** `p < target` means go **right** (`lo = p + 1`). Swapping the two branches discards the side that holds the answer.
- **Choosing a random pivot but not swapping it to `hi`.** Lomuto assumes the pivot is the last element.
- **`rnd.nextInt(hi - lo)`.** It never picks `hi`, and it throws `IllegalArgumentException` when `lo == hi`. The bound is `hi - lo + 1`.
- **Ignoring duplicates.** On `[5,5,5,...,5]` Lomuto with `<` returns `lo` every time, giving O(n²). A three-way partition (less, equal, greater) fixes it.
- **Using a max-heap of all n items** and polling k times. That works, but it holds all n items in memory instead of k, so say why you chose it.

## Interview tips

- Offer both: "A min-heap of size k is O(n log k) and works on a stream. Quickselect is O(n) on average but reorders the array." Then ask which constraint matters.
- Say why the pivot is random: it defends against sorted or adversarial input.
- Expect "what is the worst case?" Answer O(n²), then mention median-of-medians, which guarantees O(n) but is slower in practice. You do not need to code it.
- Quickselect leaves the k largest in `a[n-k..n-1]`, unordered. That gives you "top k in any order" for free.

## Practise it

From the heaps module. Find them in the Problems tab:

- **Kth Largest Element in an Array**: the worked example. Write both versions.
- **K Closest Points to Origin**: quickselect on squared distance, then return the first k points.
- **Kth Largest Element in a Stream**: the data keeps arriving, so here the min-heap of size k is the right tool and quickselect is not.
- **Top K Frequent Elements** (arrays module): count with a `HashMap`, then quickselect or bucket sort the counts.
