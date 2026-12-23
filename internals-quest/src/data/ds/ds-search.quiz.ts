import type { Question } from '../../types.ts'

// Quiz questions for ds-search, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'ds-binary-search': [
    {
      q: 'A sorted array has duplicates. Return the **first** index of `target` in O(log n). Which approach fits?',
      options: ['Lower-bound binary search (keep `mid` when `nums[mid] >= target`)', 'Exact-match binary search that returns as soon as it sees `target`', 'Two pointers moving inward from both ends', 'A linear scan from the left'],
      answer: 0,
      explain: 'Lower bound keeps shrinking toward the leftmost match. An exact-match search can stop on any of the copies.',
    },
    {
      q: 'A key-value store saves values with strictly increasing timestamps per key. `get(key, t)` must return the value with the largest timestamp `<= t`. What is the core of `get`?',
      options: ['Binary search the key’s timestamp list for the last timestamp `<= t`', 'Scan the key’s list backwards from the newest entry', 'Keep a `HashMap<Integer, String>` from timestamp to value', 'Sort the timestamps on every call, then scan'],
      answer: 0,
      explain: 'Appends arrive in time order, so each key’s list is already sorted. Upper bound on `t`, minus one, finds the answer in O(log n).',
    },
    {
      q: 'An array strictly increases and then strictly decreases (a mountain). Find the peak index in O(log n). What decides which half to keep?',
      options: ['Compare `nums[mid]` with `nums[mid + 1]`', 'Compare `nums[mid]` with `nums[0]`', 'Compare `nums[mid]` with the target value', 'Compare `mid` with `nums.length / 2`'],
      answer: 0,
      explain: 'If `nums[mid] < nums[mid + 1]` you are on the rising slope, so the peak is to the right. Otherwise the peak is at `mid` or to its left.',
    },
    {
      q: 'You search a sorted `m × n` matrix by treating it as one array of length `m * n`. What is the time?',
      options: ['O(log(m·n))', 'O(m log n)', 'O(m + n)', 'O(m·n)'],
      answer: 0,
      explain: 'It is a single binary search over `m * n` positions. O(log(m·n)) equals O(log m + log n).',
    },
    {
      q: 'Array `A` (size n) is sorted. For each of the m values in an unsorted array `B` you run one binary search on `A`. Total time?',
      options: ['O(m log n)', 'O(n log m)', 'O(m + n)', 'O(m·n)'],
      answer: 0,
      explain: 'm searches, each O(log n). Sorting `B` is not needed.',
    },
    {
      q: 'Iterative binary search uses O(1) extra space. What does the textbook recursive version use?',
      options: ['O(log n) for the call stack', 'O(1), the same as the loop', 'O(n) for the call stack', 'O(n) because it copies the array halves'],
      answer: 0,
      explain: 'Each call halves the range, so the recursion is log n deep. It passes indexes, not copies.',
    },
    {
      q: 'What does `lowerBound(new int[]{1, 2, 2, 2, 5}, 2)` return?',
      code: `int lowerBound(int[] nums, int target) {
    int lo = 0, hi = nums.length;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (nums[mid] < target) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}`,
      options: ['1', '2', '3', '4'],
      answer: 0,
      explain: 'Lower bound is the first index with `nums[i] >= 2`, which is index 1.',
    },
    {
      q: 'What does `upperBound(new int[]{1, 2, 2, 2, 5}, 2)` return?',
      code: `int upperBound(int[] nums, int target) {
    int lo = 0, hi = nums.length;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (nums[mid] <= target) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}`,
      options: ['4', '3', '1', '5'],
      answer: 0,
      explain: 'Upper bound is the first index with a value greater than 2, which is index 4 (the 5). `upper - lower = 4 - 1 = 3` copies of 2.',
    },
    {
      q: 'What does `f(new int[]{4, 5, 6, 7, 0, 1, 2})` return?',
      code: `int f(int[] nums) {
    int lo = 0, hi = nums.length - 1;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (nums[mid] > nums[hi]) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}`,
      options: ['4', '0', '3', '6'],
      answer: 0,
      explain: 'It finds the rotation point: the **index** of the minimum, which is 4. It returns `lo`, not `nums[lo]`, so 0 is the tempting wrong answer.',
    },
    {
      q: 'Why write `lo + (hi - lo) / 2` instead of `(lo + hi) / 2`?',
      options: ['`lo + hi` can overflow `int` and go negative when both are large', 'It rounds up instead of down, which avoids infinite loops', 'It is faster because it avoids a division', 'It keeps `mid` strictly greater than `lo`'],
      answer: 0,
      explain: 'Both forms round down when they don’t overflow. `hi - lo` never overflows for non-negative bounds, so the safe form always gives a valid midpoint.',
    },
    {
      q: 'This search sometimes never returns. Which input makes it loop forever?',
      code: `int lowerBound(int[] nums, int target) {
    int lo = 0, hi = nums.length;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (nums[mid] < target) lo = mid;
        else hi = mid;
    }
    return lo;
}`,
      options: ['`nums = [1, 3]`, `target = 3`', '`nums = [1, 3]`, `target = 1`', '`nums = [5]`, `target = 5`', '`nums = []`, `target = 7`'],
      answer: 0,
      explain: 'With `lo = 0, hi = 1`, `mid` is 0 and `1 < 3` sets `lo = 0` again. The bracket never shrinks. The fix is `lo = mid + 1`.',
    },
    {
      q: 'This closed-interval search throws for some inputs. What is the bug?',
      code: `int search(int[] nums, int target) {
    int lo = 0, hi = nums.length;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (nums[mid] == target) return mid;
        if (nums[mid] < target) lo = mid + 1;
        else hi = mid - 1;
    }
    return -1;
}`,
      options: ['`hi` should start at `nums.length - 1`; a target above every value reads `nums[nums.length]`', 'The loop should be `while (lo < hi)`; `<=` reads one element twice', '`lo = mid + 1` should be `lo = mid`', '`mid` should be computed as `(lo + hi + 1) / 2`'],
      answer: 0,
      explain: 'With `lo <= hi` the bracket is closed, so `hi` must be a valid index. For `[1, 3]` and target 9, `mid` reaches 2 and throws `ArrayIndexOutOfBoundsException`.',
    },
    {
      q: 'This rotated-array search uses `<` where the lesson uses `<=`. Which call returns the wrong answer?',
      code: `int search(int[] nums, int target) {
    int lo = 0, hi = nums.length - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (nums[mid] == target) return mid;
        if (nums[lo] < nums[mid]) {
            if (nums[lo] <= target && target < nums[mid]) hi = mid - 1;
            else lo = mid + 1;
        } else {
            if (nums[mid] < target && target <= nums[hi]) lo = mid + 1;
            else hi = mid - 1;
        }
    }
    return -1;
}`,
      options: ['`search([3, 1], 1)`', '`search([1, 3], 3)`', '`search([4, 5, 6, 7, 0, 1, 2], 0)`', '`search([5], 5)`'],
      answer: 0,
      explain: 'When `lo == mid`, `nums[lo] < nums[mid]` is false, so the code assumes the right half `[3, 1]` is sorted, decides 1 is not in it and returns -1. With `<=` the one-element left half counts as sorted.',
    },
    {
      q: 'You get one unsorted array and must answer **one** "is `x` present?" query. Which is best?',
      options: ['A linear scan: O(n)', 'Sort, then binary search: O(n log n)', 'Build a `TreeSet`, then call `contains`', 'Binary search directly on the unsorted array'],
      answer: 0,
      explain: 'Sorting costs more than the single scan it replaces. Sorting or a hash set pays off only when many queries share the preprocessing.',
    },
    {
      q: 'A sorted `m × n` matrix (each row continues where the previous ended) is searched as one array. Which cell holds flat index `k`?',
      options: ['`matrix[k / n][k % n]`', '`matrix[k / m][k % m]`', '`matrix[k % n][k / n]`', '`matrix[k / n][k % m]`'],
      answer: 0,
      explain: 'Each row has n cells, so the row is `k / n` and the column is `k % n`. Dividing by m only works when the matrix is square.',
    },
  ],
  'ds-bs-answer': [
    {
      q: 'Packages with given weights must ship **in order** within D days. Find the smallest ship capacity that makes it. Which approach fits best?',
      options: ['Binary search on the capacity, with a greedy day-counting check', 'Sort the weights and pack the heaviest first', 'Dynamic programming over every split point and day', 'A min-heap of package weights'],
      answer: 0,
      explain: 'A bigger ship never needs more days, so "fits in D days" is monotonic in capacity. Search `max(weights) .. sum(weights)`.',
    },
    {
      q: 'Split an array into k contiguous parts so that the **largest** part sum is as small as possible. Which approach fits best?',
      options: ['Binary search on the largest sum, checking how many parts a greedy split needs', 'Sort the array and deal values round-robin into k parts', 'Sliding window of fixed size n / k', 'Quickselect for the k-th largest value'],
      answer: 0,
      explain: '"Minimise the largest" is the classic signal. A larger allowed sum never needs more parts, so the check is monotonic.',
    },
    {
      q: 'Place m balls in baskets at given positions so the **minimum** distance between any two balls is as large as possible. How do you search?',
      options: ['Find the largest distance d where a greedy placement still fits m balls; round `mid` up', 'Find the smallest d where the greedy placement fails, rounding `mid` down, and return it', 'Sort positions and take the m largest gaps', 'Binary search each ball’s position separately'],
      answer: 0,
      explain: 'Small distances are feasible and large ones are not (T T T F F), so you want the **last** true. That is the `maxFeasible` variant with `mid` rounded up.',
    },
    {
      q: 'Koko Eating Bananas with n piles and a largest pile of M. What is the time of the binary search solution?',
      options: ['O(n log M)', 'O(M log n)', 'O(n log n)', 'O(n · M)'],
      answer: 0,
      explain: 'About log M probes over the speed range `1..M`, each summing n piles.',
    },
    {
      q: 'The brute-force Koko solution tries every speed from 1 up to M until one works. Worst-case time?',
      options: ['O(n · M)', 'O(n log M)', 'O(M)', 'O(n²)'],
      answer: 0,
      explain: 'Up to M speeds, each checked in O(n). With M = 10^9 that times out, which is why binary search is needed.',
    },
    {
      q: 'Capacity to ship packages: n packages with total weight S. Each probe is one greedy pass. Time of the whole search?',
      options: ['O(n log S)', 'O(S log n)', 'O(n log n)', 'O(n · S)'],
      answer: 0,
      explain: 'The capacity range is at most S wide, so about log S probes, each O(n).',
    },
    {
      q: 'What does `minEatingSpeed(new int[]{5, 9}, 4)` return?',
      code: `int minEatingSpeed(int[] piles, int h) {
    int lo = 1, hi = 0;
    for (int p : piles) hi = Math.max(hi, p);
    while (lo < hi) {
        int k = lo + (hi - lo) / 2;
        long hours = 0;
        for (int p : piles) hours += (p + k - 1) / k;
        if (hours <= h) hi = k;
        else lo = k + 1;
    }
    return lo;
}`,
      options: ['5', '4', '3', '9'],
      answer: 0,
      explain: 'At k = 4 the hours are 2 + 3 = 5, too many. At k = 5 they are 1 + 2 = 3, which fits. So 5.',
    },
    {
      q: 'What does `hoursAt(new int[]{3, 6, 7, 11}, 3)` return?',
      code: `long hoursAt(int[] piles, int k) {
    long hours = 0;
    for (int p : piles) hours += (p + k - 1) / k;
    return hours;
}`,
      options: ['10', '8', '9', '27'],
      answer: 0,
      explain: 'ceil(3/3) + ceil(6/3) + ceil(7/3) + ceil(11/3) = 1 + 2 + 3 + 4 = 10. Floor division would give 9.',
    },
    {
      q: 'What does `daysNeeded(new int[]{1, 2, 3, 4, 5}, 5)` return?',
      code: `int daysNeeded(int[] w, int cap) {
    int days = 1, load = 0;
    for (int x : w) {
        if (load + x > cap) {
            days++;
            load = 0;
        }
        load += x;
    }
    return days;
}`,
      options: ['4', '3', '5', '2'],
      answer: 0,
      explain: 'The days are [1, 2], [3], [4], [5]. 3 doesn’t fit next to 1 + 2, and neither 4 nor 5 fits next to the previous package.',
    },
    {
      q: 'This Koko solution passes some tests and fails others. What is the bug?',
      code: `int minEatingSpeed(int[] piles, int h) {
    int lo = 1, hi = 0;
    for (int p : piles) hi = Math.max(hi, p);
    while (lo < hi) {
        int k = lo + (hi - lo) / 2;
        long hours = 0;
        for (int p : piles) hours += p / k;
        if (hours <= h) hi = k;
        else lo = k + 1;
    }
    return lo;
}`,
      options: ['`p / k` rounds down, so partial hours are not counted and the speed comes out too small', '`hi` should start at the sum of the piles', 'The loop should be `while (lo <= hi)`', '`hours` should be an `int`'],
      answer: 0,
      explain: 'A pile of 7 at speed 4 takes 2 hours, but `7 / 4` is 1. For `[3, 6, 7, 11]`, h = 8 this returns 3 instead of 4. Use `(p + k - 1) / k`.',
    },
    {
      q: 'Piles hold up to 10^9 bananas and `h` can be up to 10^9. Which line is the bug?',
      code: `boolean canFinish(int[] piles, int k, int h) {
    int hours = 0;
    for (int p : piles) {
        hours += (p + k - 1) / k;
    }
    return hours <= h;
}`,
      options: ['`int hours = 0;` should be `long`: the sum overflows for small k', '`(p + k - 1) / k` should be `p / k`', '`return hours <= h;` should be `hours < h`', 'The loop must stop as soon as `hours > h`, or the result is wrong'],
      answer: 0,
      explain: 'Three piles of 10^9 at k = 1 sum to 3 × 10^9, which wraps to a negative `int`, so the check wrongly says yes. (`p + k - 1` itself is safe for k up to about 1.1 × 10^9.)',
    },
    {
      q: 'This "largest x that is feasible" search hangs. Why?',
      code: `int maxFeasible(int lo, int hi) {
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (feasible(mid)) lo = mid;
        else hi = mid - 1;
    }
    return lo;
}`,
      options: ['When `hi = lo + 1` and `feasible(lo)` is true, `mid == lo`, so `lo = mid` changes nothing', '`hi = mid - 1` skips the answer', '`feasible` is called with a negative argument', 'The loop needs `lo <= hi` to finish'],
      answer: 0,
      explain: 'Rounding down means `mid` can equal `lo`. Round up with `lo + (hi - lo + 1) / 2` so every step shrinks the range.',
    },
    {
      q: 'Why is it valid to binary search Koko’s eating speed?',
      options: ['If speed k finishes in time, every speed above k does too', 'The piles are sorted before searching', 'Hours spent are the same for every speed', 'Speeds are always powers of two'],
      answer: 0,
      explain: 'Monotonic feasibility (F F F T T T) is the only requirement. The piles themselves never need sorting.',
    },
    {
      q: 'For capacity to ship packages, why is `lo = max(weights)` and not 1?',
      options: ['A capacity below the heaviest package can never ship it, so those values are not real answers and break the greedy check', 'Starting at 1 would make the search O(n²)', 'The greedy check only works for capacities that are powers of two', 'Binary search requires `lo` to be inside the input array'],
      answer: 0,
      explain: 'The greedy day counter assumes every package fits on an empty ship. A capacity below the heaviest weight violates that and can report a wrong day count.',
    },
    {
      q: 'Which of these **cannot** be solved by binary searching the answer with a yes/no check?',
      options: ['The smallest speed with which Koko finishes in **exactly** h hours', 'The smallest speed with which Koko finishes **within** h hours', 'The smallest ship capacity that ships everything within D days', 'The largest minimum gap when placing m balls'],
      answer: 0,
      explain: '"Exactly h" is not monotonic: a speed can be too slow, then exact, then too fast. Binary search relies on F…F T…T.',
    },
  ],
  'ds-sorting': [
    {
      q: 'Sort 10 million orders by date. Orders on the same date must stay in the order they arrived. What do you need?',
      options: ['A stable sort, such as `List.sort` (TimSort)', 'Any O(n log n) sort; ties never move', 'Quicksort with a random pivot', 'Heapsort'],
      answer: 0,
      explain: 'Only a stable sort guarantees equal keys keep their input order. Quicksort and heapsort can reorder ties.',
    },
    {
      q: 'Given intervals in random order, merge every overlapping pair. What is the standard first step?',
      options: ['Sort the intervals by start', 'Build a hash map from start to end', 'Push all intervals into a max-heap by length', 'Binary search each interval’s end'],
      answer: 0,
      explain: 'Once sorted by start, an interval can only overlap the one you are currently building, so a single sweep merges them.',
    },
    {
      q: 'Sort 50 million exam scores, each an integer from 0 to 100. Which is fastest?',
      options: ['Counting sort: O(n + k) with k = 101', 'Merge sort: O(n log n)', 'Quicksort with a random pivot', 'Insertion sort, since many values repeat'],
      answer: 0,
      explain: 'With a tiny value range you count occurrences and write them back in order. No comparisons needed.',
    },
    {
      q: 'Quicksort always picks the **last** element as pivot. What is its time on an already-sorted array?',
      options: ['O(n²)', 'O(n log n)', 'O(n)', 'O(log n)'],
      answer: 0,
      explain: 'The pivot is the maximum every time, so each partition removes one element: n + (n-1) + ... = O(n²).',
    },
    {
      q: 'How much extra memory does a standard array merge sort need?',
      options: ['O(n) for the merge buffer', 'O(1)', 'O(log n) for recursion only', 'O(n log n), one buffer per level'],
      answer: 0,
      explain: 'Merging needs somewhere to write the output. One shared buffer of size n is enough; the O(log n) stack is smaller.',
    },
    {
      q: 'What is the time of TimSort (`List.sort`) on a list that is already sorted?',
      options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'],
      answer: 0,
      explain: 'TimSort finds natural runs first. A sorted list is one run, so it does one pass and stops.',
    },
    {
      q: 'What does this print?',
      code: `List<String> w = new ArrayList<>(List.of("pear", "fig", "apple", "kiwi"));
w.sort(Comparator.comparing(String::length)
        .thenComparing(Comparator.reverseOrder()));
System.out.println(w);`,
      options: ['[fig, pear, kiwi, apple]', '[fig, kiwi, pear, apple]', '[apple, pear, kiwi, fig]', '[apple, fig, kiwi, pear]'],
      answer: 0,
      explain: 'Shortest first: fig (3), then the two 4-letter words in reverse alphabetical order (pear before kiwi), then apple (5).',
    },
    {
      q: 'What does this print?',
      code: `List<String> w = new ArrayList<>(List.of("bb", "a", "ab", "c"));
w.sort(Comparator.comparing(String::length)
        .thenComparing(Comparator.naturalOrder())
        .reversed());
System.out.println(w);`,
      options: ['[bb, ab, c, a]', '[ab, bb, a, c]', '[bb, ab, a, c]', '[a, c, ab, bb]'],
      answer: 0,
      explain: '`.reversed()` flips the whole chain: longest first **and** reverse alphabetical within a length. To flip only the length, use `comparing(String::length, Comparator.reverseOrder())`.',
    },
    {
      q: 'What does this print?',
      code: `record Job(String name, int priority) {}

List<Job> jobs = new ArrayList<>(List.of(
    new Job("A", 2), new Job("B", 1), new Job("C", 2), new Job("D", 1)));
jobs.sort(Comparator.comparingInt(Job::priority));
jobs.forEach(j -> System.out.print(j.name()));`,
      options: ['BDAC', 'DBCA', 'BDCA', 'ABCD'],
      answer: 0,
      explain: '`List.sort` is stable, so within priority 1 B stays before D, and within priority 2 A stays before C.',
    },
    {
      q: 'What does this print?',
      code: `Integer[] a = {Integer.MIN_VALUE, 1, 0};
Arrays.sort(a, (x, y) -> x - y);
System.out.println(Arrays.toString(a));`,
      options: ['[0, 1, -2147483648]', '[-2147483648, 0, 1]', '[1, -2147483648, 0]', 'It throws `IllegalArgumentException`'],
      answer: 0,
      explain: '`0 - Integer.MIN_VALUE` and `1 - Integer.MIN_VALUE` both overflow to negative numbers, so the comparator claims 0 and 1 are smaller than MIN_VALUE, which ends up last. Use `Integer::compare`.',
    },
    {
      q: 'This merge sort is missing a line. What does `mergeSort(a, new int[2], 0, 2)` leave in `a = {2, 1}`?',
      code: `void mergeSort(int[] a, int[] buf, int lo, int hi) {
    if (hi - lo < 2) return;
    int mid = lo + (hi - lo) / 2;
    mergeSort(a, buf, lo, mid);
    mergeSort(a, buf, mid, hi);
    int i = lo, j = mid, k = lo;
    while (i < mid && j < hi) buf[k++] = (a[i] <= a[j]) ? a[i++] : a[j++];
    while (j < hi) buf[k++] = a[j++];
    System.arraycopy(buf, lo, a, lo, hi - lo);
}`,
      options: ['[1, 0]', '[1, 2]', '[2, 1]', '[0, 1]'],
      answer: 0,
      explain: 'The right half (1) is taken, then the loop ends with 2 still in the left half. Nothing copies it, so `buf[1]` keeps its default 0. Add `while (i < mid) buf[k++] = a[i++];`.',
    },
    {
      q: 'This quicksort crashes on `[1, 2, 3]`. Why?',
      code: `void quickSort(int[] a, int lo, int hi) {
    if (lo >= hi) return;
    int pivot = a[hi], i = lo;
    for (int j = lo; j < hi; j++) {
        if (a[j] < pivot) { int t = a[i]; a[i] = a[j]; a[j] = t; i++; }
    }
    int t = a[i]; a[i] = a[hi]; a[hi] = t;
    quickSort(a, lo, i);
    quickSort(a, i + 1, hi);
}`,
      options: ['`quickSort(a, lo, i)` includes the placed pivot; when the pivot is the max, `i == hi` and it recurses on the same range forever', 'The pivot should be `a[lo]`', 'The comparison should be `a[j] <= pivot`', 'The base case should be `lo > hi`'],
      answer: 0,
      explain: 'The pivot is already in its final spot at `i`. Recurse on `lo..i - 1`. Otherwise sorted input never shrinks the range and you get `StackOverflowError`.',
    },
    {
      q: 'Why does Java sort `int[]` with dual-pivot quicksort but `Object[]` with TimSort?',
      options: ['Equal `int`s are indistinguishable, so stability doesn’t matter and the faster in-place sort wins; objects need a stable sort', 'Quicksort cannot compare objects', 'TimSort needs boxed values to detect runs', 'Primitives are always small arrays'],
      answer: 0,
      explain: 'Two equal objects can differ in other fields, so reordering them is visible. Two equal ints cannot be told apart.',
    },
    {
      q: 'In the merge step, why take from the left half on a tie (`a[i] <= a[j]`) rather than the right?',
      options: ['It keeps the sort stable: equal elements stay in their original order', 'It avoids reading past the end of the right half', 'It makes the merge run in O(n) instead of O(n log n)', 'It reduces the buffer size'],
      answer: 0,
      explain: 'Left-half elements came first in the input. With `<` the right-half copy would jump ahead on ties: still sorted, but not stable.',
    },
    {
      q: 'Why is merge sort the usual choice for sorting a **linked list**?',
      options: ['Merging only relinks nodes, so it needs no random access and no extra array', 'Quicksort cannot partition a linked list', 'Merge sort is O(n) on linked lists', 'Linked lists are always nearly sorted'],
      answer: 0,
      explain: 'Quicksort can partition a list, but loses its cache and in-place advantages. Merge sort keeps O(n log n) worst case with O(1) extra nodes.',
    },
  ],
  'ds-quickselect': [
    {
      q: 'Find the 1,000th largest value in an unsorted array of 10 million ints, once, as fast as possible on average. Which approach fits?',
      options: ['Quickselect with a random pivot', 'Sort the array and index into it', 'A min-heap of all 10 million values, polled until only 1,000 remain', 'Binary search on the sorted array'],
      answer: 0,
      explain: 'Quickselect is O(n) on average. Sorting is O(n log n), and polling almost 10 million times from a heap is O(n log n) too.',
    },
    {
      q: 'Numbers arrive one by one, and after each one you must report the k-th largest so far. Which structure fits?',
      options: ['A min-heap that keeps only the k largest', 'Quickselect after every new number', 'A sorted array with insertion after every number', 'A hash set of all numbers'],
      answer: 0,
      explain: 'Each arrival costs O(log k) and the top of the heap is the answer. Quickselect would redo O(n) work per number.',
    },
    {
      q: 'Return the k points closest to the origin, in any order, in O(n) average time. Which fits?',
      options: ['Quickselect on squared distance, then take the first k points', 'Sort all points by distance', 'A max-heap of size k, evicting the farthest point', 'Binary search on the x coordinates'],
      answer: 0,
      explain: '"Any order" means you only need the partition, not a full sort. Sorting is O(n log n); the size-k heap is O(n log k), a fine answer but not O(n).',
    },
    {
      q: 'What is the **average** time of quickselect with a random pivot?',
      options: ['O(n)', 'O(n log n)', 'O(log n)', 'O(n log k)'],
      answer: 0,
      explain: 'Each round keeps about half the range, so the total is about n + n/2 + n/4 + … ≈ 2n.',
    },
    {
      q: 'Quickselect always uses the last element as pivot. On a sorted array, looking for the smallest element, what is the time?',
      options: ['O(n²)', 'O(n)', 'O(n log n)', 'O(log n)'],
      answer: 0,
      explain: 'The pivot is the maximum every time, so each partition removes one element and scans the rest: about n²/2 comparisons.',
    },
    {
      q: 'Find the k-th largest with a min-heap of size k over n numbers. Time and extra space?',
      options: ['O(n log k) time, O(k) space', 'O(n log n) time, O(n) space', 'O(n) time, O(1) space', 'O(k log n) time, O(k) space'],
      answer: 0,
      explain: 'n offers, each O(log k) on a heap that never holds more than k + 1 items.',
    },
    {
      q: 'What does this print?',
      code: `int[] a = {7, 2, 9, 4, 5};
int lo = 0, hi = a.length - 1;
int pivot = a[hi], i = lo;
for (int j = lo; j < hi; j++) {
    if (a[j] < pivot) { int t = a[i]; a[i] = a[j]; a[j] = t; i++; }
}
int t = a[i]; a[i] = a[hi]; a[hi] = t;
System.out.println(i + " " + Arrays.toString(a));`,
      options: ['2 [2, 4, 5, 7, 9]', '2 [2, 4, 5, 9, 7]', '3 [2, 4, 7, 5, 9]', '1 [4, 5, 2, 7, 9]'],
      answer: 0,
      explain: '2 and 4 are less than 5 and get swapped to the front, leaving `[2, 4, 9, 7, 5]`. The final swap puts 5 at index 2 and moves 9 to the end.',
    },
    {
      q: 'What does this print?',
      code: `int[] nums = {3, 2, 3, 1, 2, 4, 5, 5, 6};
int k = 4;
var heap = new PriorityQueue<Integer>();
for (int x : nums) {
    heap.offer(x);
    if (heap.size() > k) heap.poll();
}
System.out.println(heap.peek());`,
      options: ['4', '3', '5', '2'],
      answer: 0,
      explain: 'The heap ends with the four largest values {4, 5, 5, 6}. Its minimum, 4, is the 4th largest.',
    },
    {
      q: 'What does `partition` return for `a = {5, 5, 5, 5}`, `lo = 0`, `hi = 3`?',
      code: `int partition(int[] a, int lo, int hi) {
    int pivot = a[hi], i = lo;
    for (int j = lo; j < hi; j++) {
        if (a[j] < pivot) { int t = a[i]; a[i] = a[j]; a[j] = t; i++; }
    }
    int t = a[i]; a[i] = a[hi]; a[hi] = t;
    return i;
}`,
      options: ['0', '3', '1', '2'],
      answer: 0,
      explain: 'No value is strictly less than 5, so `i` stays at 0. On all-equal input every partition is maximally lopsided, which makes quickselect O(n²).',
    },
    {
      q: 'This quickselect loop gives wrong answers. What is the bug?',
      code: `int select(int[] a, int target) {
    int lo = 0, hi = a.length - 1;
    while (true) {
        int p = partition(a, lo, hi);
        if (p == target) return a[p];
        if (p < target) hi = p - 1;
        else lo = p + 1;
    }
}`,
      options: ['The branches are swapped: `p < target` means the answer is to the right, so set `lo = p + 1`', '`hi` should start at `a.length`', 'It should return `a[target]` before partitioning', 'The loop should be `while (lo < hi)`'],
      answer: 0,
      explain: 'If the pivot landed left of the target, the target is in `p + 1..hi`. This code throws that side away.',
    },
    {
      q: 'This random pivot choice crashes on some inputs. Why?',
      code: `int p = partition(a, lo, hi, lo + rnd.nextInt(hi - lo));`,
      options: ['`nextInt(0)` throws when `lo == hi`, and `hi` itself can never be picked; use `hi - lo + 1`', '`nextInt` can return a negative number', '`lo +` makes the index overflow', 'Random pivots must be chosen once, before the loop'],
      answer: 0,
      explain: '`Random.nextInt(bound)` requires `bound > 0` and returns 0..bound-1. A one-element range has `hi - lo == 0`.',
    },
    {
      q: 'What does `findKthLargest(new int[]{3, 2, 1, 5, 6, 4}, 2)` return with this (buggy) code?',
      code: `int findKthLargest(int[] nums, int k) {
    int[] a = nums.clone();
    Arrays.sort(a);          // stands in for an ascending quickselect
    int target = k - 1;
    return a[target];
}`,
      options: ['2', '5', '6', '4'],
      answer: 0,
      explain: 'In ascending order index `k - 1` is the k-th **smallest**, here 2. The k-th largest is at `n - k = 4`, which holds 5.',
    },
    {
      q: 'Why does quickselect pick its pivot at random?',
      options: ['So no fixed input (sorted, reversed, crafted) can force the O(n²) worst case', 'Because random pivots make the result random too', 'So the array ends fully sorted', 'To make the algorithm stable'],
      answer: 0,
      explain: 'With a fixed pivot rule an adversary or plain sorted data hits the worst case every time. A random pivot makes it astronomically unlikely.',
    },
    {
      q: 'When is a min-heap of size k a better choice than quickselect for the k-th largest?',
      options: ['When the input is a stream or must not be modified', 'When you need the best average time on an in-memory array', 'When k is close to n / 2', 'When the array has no duplicates'],
      answer: 0,
      explain: 'Quickselect reorders the array in place and needs all data up front. The heap reads each item once and keeps O(k) memory.',
    },
    {
      q: 'An array holds 1 million copies of the same value. Why does a Hoare or three-way partition beat Lomuto with `<` here?',
      options: ['Lomuto puts every equal value on one side, so each round shrinks the range by one; Hoare splits equal values near the middle', 'Lomuto cannot handle negative values', 'Hoare is O(1) per partition', 'Lomuto changes the values while partitioning'],
      answer: 0,
      explain: 'Lomuto turns all-equal input into O(n²). Hoare stops on equal values from both sides and swaps them, so ranges halve. Three-way partition groups the equal block in one pass.',
    },
  ],
}
