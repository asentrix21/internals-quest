import type { Question } from '../../types.ts'

// Quiz questions for ds-arrays, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'ds-hashing': [
    {
      q: 'Given an **unsorted** array and a target, return the **indices** of two numbers that add up to the target, in O(n).',
      options: [
        'One pass with a `HashMap` from value to index, looking up `target - x`',
        'Sort, then two pointers from both ends',
        'Sliding window over the array',
        'Binary search for each element’s complement',
      ],
      answer: 0,
      explain: 'Sorting would lose the original indices and cost O(n log n). The map finds each complement in O(1).',
    },
    {
      q: 'Group the words that use exactly the same letters, such as “listen” and “silent”. Which approach fits?',
      options: [
        'A map from a canonical key (sorted letters or letter counts) to a list of words',
        'Two pointers comparing each pair of words',
        'A prefix-sum array of character codes',
        'A stack of words',
      ],
      answer: 0,
      explain: 'Anagrams share a canonical form, so bucketing by that key puts them together in one pass.',
    },
    {
      q: 'Find the length of the longest run of consecutive integers (like 1, 2, 3, 4) in an **unsorted** array, in O(n).',
      options: [
        'Put every number in a `HashSet`, and count upward only from numbers whose `x - 1` is absent',
        'Sort, then scan for runs',
        'A sliding window of consecutive indices',
        'Prefix sums of the values',
      ],
      answer: 0,
      explain: 'The set gives O(1) neighbour checks, and starting only at run beginnings counts each run once. Sorting works but is O(n log n).',
    },
    {
      q: 'Group Anagrams with a sorted-letters key, for n words of length up to k, costs…',
      options: ['O(n · k log k)', 'O(n · k)', 'O(n log n)', 'O(n^2 · k)'],
      answer: 0,
      explain: 'Each of the n words is sorted in O(k log k). A letter-count key brings it down to O(n · k).',
    },
    {
      q: 'What is the time complexity of this Longest Consecutive Sequence solution?',
      code: `Set<Integer> set = new HashSet<>();
for (int x : nums) set.add(x);
int best = 0;
for (int x : set) {
    if (set.contains(x - 1)) continue;
    int len = 1;
    while (set.contains(x + len)) len++;
    best = Math.max(best, len);
}`,
      options: ['O(n)', 'O(n^2)', 'O(n log n)', 'O(n · best)'],
      answer: 0,
      explain: 'The inner `while` runs only from the start of each run, so across all runs it visits each number once: O(n) total.',
    },
    {
      q: 'Valid Anagram with an `int[26]` counter for lowercase letters uses how much extra space?',
      options: ['O(1)', 'O(n)', 'O(26n)', 'O(log n)'],
      answer: 0,
      explain: 'The array size is fixed by the alphabet, not by the input length.',
    },
    {
      q: 'What does this print?',
      code: `Map<Character, Integer> count = new HashMap<>();
for (char c : "banana".toCharArray()) {
    count.merge(c, 1, Integer::sum);
}
System.out.println(count.get('a') + count.getOrDefault('z', 0));`,
      options: ['3', '2', '6', 'It throws NullPointerException'],
      answer: 0,
      explain: '“banana” has three a’s; `getOrDefault` returns 0 for the missing z, so there is no null to unbox.',
    },
    {
      q: 'What does this print?',
      code: `Set<Integer> seen = new HashSet<>();
int i = 0;
for (int x : new int[] {5, 3, 8, 3, 5}) {
    if (!seen.add(x)) break;
    i++;
}
System.out.println(i);`,
      options: ['3', '4', '2', '5'],
      answer: 0,
      explain: '5, 3 and 8 are new (i becomes 3). The second 3 makes `add` return false, so the loop breaks.',
    },
    {
      q: 'What does this print (default JVM settings)?',
      code: `Map<String, Integer> m = new HashMap<>();
m.put("a", 1000);
m.put("b", 1000);
System.out.println(m.get("a") == m.get("b"));
System.out.println(m.get("a").equals(m.get("b")));`,
      options: ['false then true', 'true then true', 'true then false', 'false then false'],
      answer: 0,
      explain: 'Autoboxing caches only -128 to 127, so the two 1000s are different `Integer` objects. `==` compares references; `equals` compares values.',
    },
    {
      q: 'This Two Sum stores before it checks. Which input makes it return a wrong answer?',
      code: `Map<Integer, Integer> idx = new HashMap<>();
for (int i = 0; i < nums.length; i++) {
    idx.put(nums[i], i);
    Integer j = idx.get(target - nums[i]);
    if (j != null) return new int[] {j, i};
}
return new int[0];`,
      options: ['nums = [3, 2, 4], target = 6', 'nums = [2, 7, 11, 15], target = 9', 'nums = [5, 1], target = 6'],
      answer: 0,
      explain: 'At i = 0 it stores 3, then finds `6 - 3 = 3` itself and returns [0, 0]. The answer is [1, 2]. Check first, then put.',
    },
    {
      q: 'This puts every word in its own group, even anagrams. Why?',
      code: `Map<char[], List<String>> groups = new HashMap<>();
for (String s : strs) {
    char[] key = s.toCharArray();
    Arrays.sort(key);
    groups.computeIfAbsent(key, k -> new ArrayList<>()).add(s);
}`,
      options: [
        'Arrays use identity `equals` and `hashCode`, so two equal `char[]` are different keys',
        '`Arrays.sort` on a `char[]` sorts in descending order',
        '`computeIfAbsent` replaces the list every time',
        '`toCharArray` returns a shared array',
      ],
      answer: 0,
      explain: 'Arrays do not override `equals`/`hashCode`. Use `new String(key)` (or `Arrays.toString(key)`) as the key.',
    },
    {
      q: 'What happens when this counts word frequencies?',
      code: `Map<String, Integer> count = new HashMap<>();
for (String w : words) {
    count.put(w, count.get(w) + 1);
}`,
      options: [
        'It throws NullPointerException on the first word, unboxing a null',
        'It counts every word correctly',
        'It counts each word one too few',
        'It throws ConcurrentModificationException',
      ],
      answer: 0,
      explain: '`count.get(w)` is null for a new word, and `null + 1` unboxes null. Use `count.merge(w, 1, Integer::sum)`.',
    },
    {
      q: 'In one-pass Two Sum, why look up `target - x` **before** inserting x?',
      options: [
        'So an element cannot pair with itself when `x * 2 == target`',
        'Because `put` invalidates earlier lookups',
        'To keep the map sorted',
        'It is only a style choice; the order never matters',
      ],
      answer: 0,
      explain: 'If x were already in the map, `target = 2x` would match x against its own index.',
    },
    {
      q: 'In Longest Consecutive Sequence, why skip x when `x - 1` is in the set?',
      options: [
        'x is not the start of a run, so counting from it would redo work and make it O(n^2)',
        'Because x is a duplicate',
        'Because `x - 1` might overflow',
        'To make the result sorted',
      ],
      answer: 0,
      explain: 'Starting only at run beginnings means each element is walked once in total. Counting from every x is quadratic on a long run.',
    },
    {
      q: 'When would you choose sort plus two pointers over a hash map for a pair-sum problem?',
      options: [
        'When you need O(1) extra space and only the values (not original indices) matter',
        'When you must return original indices',
        'When the array is huge and unsorted and speed is all that matters',
        'When the values are strings',
      ],
      answer: 0,
      explain: 'Sorting costs O(n log n) time but no extra map. It scrambles indices, so it fails when indices are the answer.',
    },
  ],
  'ds-prefix-sums': [
    {
      q: 'Count the contiguous subarrays whose sum equals k. Values can be **negative**. Which technique fits?',
      options: [
        'Prefix sums with a `HashMap` of prefix counts',
        'Variable sliding window',
        'Sort, then two pointers',
        'Monotonic stack',
      ],
      answer: 0,
      explain: 'Negatives break the window’s monotonic sum, so you cannot decide when to shrink. Prefix differences handle any values.',
    },
    {
      q: 'An array never changes, and you must answer 100,000 “sum from index i to j” queries. Best approach?',
      options: [
        'Build a prefix-sum array once, then answer each query with one subtraction',
        'Loop from i to j for each query',
        'Sort the array first',
        'Put the values in a `HashSet`',
      ],
      answer: 0,
      explain: 'O(n) to build and O(1) per query, instead of O(n) per query.',
    },
    {
      q: 'Find the longest subarray with an equal number of 0s and 1s. Which idea fits?',
      options: [
        'Map each 0 to -1, then find two equal prefix sums that are farthest apart',
        'A fixed-size sliding window',
        'Two pointers from both ends',
        'Sort the array and count',
      ],
      answer: 0,
      explain: 'A balanced subarray sums to 0 after the mapping, so it lies between two equal prefix sums. Store the first index of each.',
    },
    {
      q: 'You build a prefix array for n elements and then answer q range-sum queries. Total time?',
      options: ['O(n + q)', 'O(n · q)', 'O(q log n)', 'O(n^2)'],
      answer: 0,
      explain: 'O(n) to build once, then O(1) for each of the q queries.',
    },
    {
      q: 'Subarray Sum Equals K with a prefix-count `HashMap` has what time and space?',
      options: ['O(n) time, O(n) space', 'O(n^2) time, O(1) space', 'O(n log n) time, O(n) space', 'O(n) time, O(1) space'],
      answer: 0,
      explain: 'One pass with O(1) map operations; the map can hold up to n distinct prefix sums.',
    },
    {
      q: 'With a 2D prefix-sum table already built, the sum of any rectangle costs…',
      options: ['O(1)', 'O(rows)', 'O(rows · cols)', 'O(log(rows · cols))'],
      answer: 0,
      explain: 'Four table lookups: `P[r2+1][c2+1] - P[r1][c2+1] - P[r2+1][c1] + P[r1][c1]`.',
    },
    {
      q: 'What does this print?',
      code: `int[] nums = {2, -1, 3, 4};
int[] p = new int[nums.length + 1];
for (int i = 0; i < nums.length; i++) {
    p[i + 1] = p[i] + nums[i];
}
System.out.println(p[3] - p[1]);`,
      options: ['2', '4', '6', '3'],
      answer: 0,
      explain: 'p = [0, 2, 1, 4, 8]. p[3] - p[1] = 4 - 2 = 2, which is nums[1] + nums[2] = -1 + 3.',
    },
    {
      q: 'What does this print?',
      code: `int[] nums = {1, 2, 3};
int k = 3, sum = 0, count = 0;
Map<Integer, Integer> seen = new HashMap<>();
seen.put(0, 1);
for (int x : nums) {
    sum += x;
    count += seen.getOrDefault(sum - k, 0);
    seen.merge(sum, 1, Integer::sum);
}
System.out.println(count);`,
      options: ['2', '1', '3', '0'],
      answer: 0,
      explain: 'Two subarrays sum to 3: [1, 2] (prefix 3 minus prefix 0) and [3] (prefix 6 minus prefix 3).',
    },
    {
      q: 'What does this print?',
      code: `int[] nums = {2, 3, 4};
int n = nums.length;
int[] out = new int[n];
out[0] = 1;
for (int i = 1; i < n; i++) out[i] = out[i - 1] * nums[i - 1];
int right = 1;
for (int i = n - 1; i >= 0; i--) {
    out[i] *= right;
    right *= nums[i];
}
System.out.println(Arrays.toString(out));`,
      options: ['[12, 8, 6]', '[1, 2, 6]', '[24, 12, 8]', '[6, 8, 12]'],
      answer: 0,
      explain: 'Each slot becomes the product of everything except itself: 3·4, 2·4, 2·3. The first loop alone would give [1, 2, 6].',
    },
    {
      q: 'Someone forgot `seen.put(0, 1)` in Subarray Sum Equals K. Which subarrays does it miss?',
      options: [
        'Those that start at index 0',
        'Those that end at the last index',
        'Those of length 1',
        'Those containing a negative number',
      ],
      answer: 0,
      explain: 'A subarray from index 0 to j has “earlier prefix” equal to the empty prefix, 0. Without the seed, that prefix is never counted.',
    },
    {
      q: 'This version updates the map before counting. For `nums = [1, 2]` and `k = 0`, what does it return? (The correct answer is 0.)',
      code: `Map<Integer, Integer> seen = new HashMap<>();
seen.put(0, 1);
int sum = 0, count = 0;
for (int x : nums) {
    sum += x;
    seen.merge(sum, 1, Integer::sum);
    count += seen.getOrDefault(sum - k, 0);
}
return count;`,
      options: ['2', '0', '1', '3'],
      answer: 0,
      explain: 'With k = 0 each step looks up the prefix it just stored, counting an empty subarray every time. Count first, then store.',
    },
    {
      q: '`nums` has 100,000 elements, each up to 100,000. What is wrong with this prefix array?',
      code: `int[] p = new int[nums.length + 1];
for (int i = 0; i < nums.length; i++) {
    p[i + 1] = p[i] + nums[i];
}`,
      options: [
        'The total can reach 10^10, which overflows `int`; use `long[]`',
        'The array should have length `nums.length`',
        'It should start at `i = 1`',
        'Nothing; `int` holds up to 10^18',
      ],
      answer: 0,
      explain: '`Integer.MAX_VALUE` is about 2.1 × 10^9. Java wraps silently on overflow, so the sums go negative with no error.',
    },
    {
      q: 'Why does sliding window fail for “count subarrays with sum k” when values can be negative?',
      options: [
        'Adding an element can lower the sum, so there is no rule for when to shrink the window',
        'Sliding window cannot handle duplicates',
        'Sliding window needs the array sorted',
        'It works, but only in O(n^2)',
      ],
      answer: 0,
      explain: 'Shrinking from the left is safe only if a bigger window always has a bigger (or equal) sum, which needs non-negative values.',
    },
    {
      q: 'Why give the prefix array length n + 1 with `prefix[0] = 0`?',
      options: [
        'So the range formula `prefix[r + 1] - prefix[l]` works when l = 0, with no special case',
        'To leave room for an overflow bit',
        'Because Java arrays are 1-indexed',
        'To store the array length',
      ],
      answer: 0,
      explain: 'The leading 0 represents the empty prefix, which is exactly what a range starting at index 0 subtracts.',
    },
    {
      q: 'The array now receives frequent single-element updates between range-sum queries. What is the better structure?',
      options: [
        'A Fenwick tree or segment tree: O(log n) per update and per query',
        'Rebuild the prefix array after each update',
        'A `HashMap` from index to value',
        'Keep prefix sums; an update is O(1)',
      ],
      answer: 0,
      explain: 'One update shifts every later prefix, so a plain prefix array costs O(n) per update.',
    },
  ],
  'ds-two-pointers': [
    {
      q: 'A **sorted** array and a target: find two numbers that add up to it, using O(1) extra space.',
      options: [
        'Two pointers from both ends, moving the one that fixes the sum',
        'A `HashMap` of complements',
        'A sliding window of size 2',
        'Prefix sums',
      ],
      answer: 0,
      explain: 'The hash map also works but costs O(n) space. Sorted input lets opposite-end pointers do it in O(1).',
    },
    {
      q: 'Remove duplicates from a **sorted** array in place and return the new length. Which technique fits?',
      options: [
        'Same-direction read/write pointers',
        'Opposite-end pointers',
        'Binary search for each element',
        'A monotonic stack',
      ],
      answer: 0,
      explain: 'The read pointer scans every element; the write pointer marks where the next new value goes. Duplicates are adjacent because the array is sorted.',
    },
    {
      q: 'Choose two vertical lines that, with the x-axis, hold the most water (Container With Most Water). Which technique fits?',
      options: [
        'Opposite-end pointers, always moving the shorter line',
        'Sliding window of a fixed width',
        'Prefix sums of the heights',
        'Sort the heights, then take the two tallest',
      ],
      answer: 0,
      explain: 'Width shrinks as the pointers move, so only replacing the limiting (shorter) line can increase the area. Sorting loses the positions.',
    },
    {
      q: '3Sum with sorting plus two pointers runs in…',
      options: ['O(n^2)', 'O(n log n)', 'O(n^3)', 'O(n)'],
      answer: 0,
      explain: 'For each of n choices of i, the two-pointer scan is O(n). The O(n log n) sort is dominated.',
    },
    {
      q: 'Why is the opposite-ends loop `while (l < r)` O(n)?',
      options: [
        'Every iteration moves at least one pointer inward, and they meet after at most n moves',
        'It does a binary search each step',
        'It visits every pair once',
        'Because the array is sorted, the JIT vectorises it',
      ],
      answer: 0,
      explain: 'The gap `r - l` starts at n - 1 and shrinks by at least 1 per iteration.',
    },
    {
      q: 'Move all zeros to the end in place using read/write pointers. Extra space?',
      options: ['O(1)', 'O(n)', 'O(log n)', 'O(k), k = number of zeros'],
      answer: 0,
      explain: 'Only two int indices; elements are overwritten inside the same array.',
    },
    {
      q: 'What does this print?',
      code: `int[] a = {1, 3, 4, 6, 9};
int l = 0, r = a.length - 1, steps = 0;
while (l < r) {
    steps++;
    int s = a[l] + a[r];
    if (s == 13) break;
    if (s < 13) l++; else r--;
}
System.out.println(l + " " + r + " " + steps);`,
      options: ['2 4 3', '3 4 4', '2 4 2', '1 3 3'],
      answer: 0,
      explain: '1+9 = 10 (l++), 3+9 = 12 (l++), 4+9 = 13 (break). It stops at l = 2, r = 4 after 3 steps.',
    },
    {
      q: 'What does this print?',
      code: `int[] a = {1, 1, 2, 3, 3, 3, 4};
int w = 1;
for (int r = 1; r < a.length; r++) {
    if (a[r] != a[w - 1]) a[w++] = a[r];
}
System.out.println(w);`,
      options: ['4', '5', '7', '3'],
      answer: 0,
      explain: 'It keeps one copy of each distinct value: 1, 2, 3, 4. `w` ends at 4.',
    },
    {
      q: 'What does this print?',
      code: `int[] a = {0, 1, 0, 3, 12};
int w = 0;
for (int r = 0; r < a.length; r++) {
    if (a[r] != 0) a[w++] = a[r];
}
while (w < a.length) a[w++] = 0;
System.out.println(Arrays.toString(a));`,
      options: ['[1, 3, 12, 0, 0]', '[1, 3, 12, 3, 12]', '[0, 0, 1, 3, 12]', '[12, 3, 1, 0, 0]'],
      answer: 0,
      explain: 'Non-zeros are copied forward in order, then the tail is filled with zeros. Without the `while`, you would see [1, 3, 12, 3, 12].',
    },
    {
      q: 'This should find two **different** positions that sum to target in a sorted array. What is the bug?',
      code: `int l = 0, r = a.length - 1;
while (l <= r) {
    int s = a[l] + a[r];
    if (s == target) return new int[] {l, r};
    if (s < target) l++; else r--;
}
return new int[0];`,
      options: [
        '`l <= r` lets l equal r, pairing an element with itself (e.g. [2, 3, 5], target 10 returns [2, 2])',
        'It should move `r--` when the sum is too small',
        'It needs to sort the array again inside the loop',
        'It should start with `r = a.length`',
      ],
      answer: 0,
      explain: 'With `l <= r` the last iteration compares a[2] + a[2] = 10. Use `l < r`.',
    },
    {
      q: 'This 3Sum dedupes the first element by looking **ahead**. Which input loses a valid triplet?',
      code: `Arrays.sort(nums);
for (int i = 0; i < nums.length - 2; i++) {
    if (nums[i] == nums[i + 1]) continue;
    // ... two-pointer search on i+1 .. n-1 for -nums[i]
}`,
      options: ['[-1, -1, 2]', '[-1, 0, 1]', '[-2, 0, 1, 1]', '[-4, 1, 3]'],
      answer: 0,
      explain: 'At i = 0 it skips -1 because the next value is also -1, so the pair (-1, 2) is never searched with the first -1. Compare with `nums[i - 1]` instead.',
    },
    {
      q: 'This returns false for `a = {4, 1, 3, 2}`, target 3, although 1 + 2 = 3. Why?',
      code: `static boolean hasPair(int[] a, int target) {
    int l = 0, r = a.length - 1;
    while (l < r) {
        int s = a[l] + a[r];
        if (s == target) return true;
        if (s < target) l++; else r--;
    }
    return false;
}`,
      options: [
        'The array is not sorted, so dropping `a[r]` when the sum is too big is not justified',
        'The loop should be `l <= r`',
        'It should move `l++` when the sum is too big',
        'It needs `r = a.length`',
      ],
      answer: 0,
      explain: 'The “too big, so r cannot be in any answer” argument needs sorted order. Sort first, or use a hash set.',
    },
    {
      q: 'On a sorted array, `a[l] + a[r]` is greater than the target. Why is it safe to discard `a[r]`?',
      options: [
        'Even paired with the smallest remaining value `a[l]` it is too big, so every other pair with it is bigger',
        'Because `a[r]` is the largest element of the whole array',
        'Because the answer is always in the left half',
        'Because duplicates of `a[r]` may exist',
      ],
      answer: 0,
      explain: 'Every unchecked partner of `a[r]` is at least `a[l]`, so all those sums exceed the target too.',
    },
    {
      q: 'In Container With Most Water, why move the pointer at the **shorter** line?',
      options: [
        'The area is limited by the shorter line; moving the taller one only shrinks the width without raising that limit',
        'The shorter line is always on the left',
        'Moving the taller line could skip the answer only when heights are equal',
        'It keeps the array sorted',
      ],
      answer: 0,
      explain: 'Any container that keeps the shorter line and a narrower width cannot beat the current one, so that line can be discarded.',
    },
    {
      q: 'Classic Two Sum (unsorted, return indices): why prefer a hash map over sort plus two pointers?',
      options: [
        'Sorting scrambles the original indices and costs O(n log n); the map is one O(n) pass',
        'Two pointers cannot handle negative numbers',
        'A hash map uses less memory',
        'Two pointers need the target to be positive',
      ],
      answer: 0,
      explain: 'You could sort index pairs to keep indices, but that is more code and still O(n log n). The map trades O(n) space for O(n) time.',
    },
  ],
  'ds-sliding-window': [
    {
      q: 'Find the length of the longest substring with at most k distinct characters.',
      options: [
        'Variable sliding window with a character-count map',
        'Prefix sums of character codes',
        'Two pointers from both ends',
        'Binary search on k',
      ],
      answer: 0,
      explain: 'Grow the window; while it has more than k distinct characters, shrink from the left. Each character enters and leaves once.',
    },
    {
      q: 'Find the maximum sum of any 5 consecutive elements in an array.',
      options: [
        'Fixed-size sliding window: add the new element, subtract the one that left',
        'Sort and take the five largest',
        'A monotonic stack',
        'Recursion over every start index',
      ],
      answer: 0,
      explain: 'Each window differs from the last by one element in and one out, so updating the sum is O(1). Sorting breaks contiguity.',
    },
    {
      q: 'Count the subarrays whose sum equals k, where values can be **negative**. Which technique fits?',
      options: [
        'Prefix sums with a `HashMap` of prefix counts',
        'Variable sliding window',
        'Fixed sliding window of size k',
        'Two pointers on the sorted array',
      ],
      answer: 0,
      explain: 'With negatives, growing the window can shrink the sum, so there is no valid shrink rule. Prefix differences handle any values.',
    },
    {
      q: 'A variable window has a `while` loop that shrinks `left` inside the `for` loop over `right`. Total time?',
      options: ['O(n)', 'O(n^2)', 'O(n log n)', 'O(n · k)'],
      answer: 0,
      explain: '`left` only moves forward, so all the inner-loop iterations together add up to at most n.',
    },
    {
      q: 'Permutation in String: slide a window of size `p.length()` over s and compare two `int[26]` counts each step. Time, with n = `s.length()`?',
      options: ['O(n)', 'O(n · m), m = `p.length()`', 'O(n log n)', 'O(n^2)'],
      answer: 0,
      explain: 'Each step updates two counts and compares 26 entries: O(26) = O(1). Total O(n), plus O(m) to count p.',
    },
    {
      q: 'Longest Substring Without Repeating Characters with an `int[128]` count array uses how much extra space?',
      options: ['O(1)', 'O(n)', 'O(n^2)', 'O(log n)'],
      answer: 0,
      explain: 'The array size depends on the character set (128 ASCII codes), not on the string length.',
    },
    {
      q: 'What does this print?',
      code: `String s = "dvdf";
int[] count = new int[128];
int left = 0, best = 0;
for (int right = 0; right < s.length(); right++) {
    count[s.charAt(right)]++;
    while (count[s.charAt(right)] > 1) count[s.charAt(left++)]--;
    best = Math.max(best, right - left + 1);
}
System.out.println(best);`,
      options: ['3', '2', '4', '1'],
      answer: 0,
      explain: 'At the second d, the window drops the first d and becomes “vd”. Adding f gives “vdf”, length 3.',
    },
    {
      q: 'What does this print?',
      code: `int[] nums = {1, 4, 2, 10, 2, 3, 1, 0, 20};
int k = 4, sum = 0, best = Integer.MIN_VALUE;
for (int right = 0; right < nums.length; right++) {
    sum += nums[right];
    if (right >= k) sum -= nums[right - k];
    if (right >= k - 1) best = Math.max(best, sum);
}
System.out.println(best);`,
      options: ['24', '18', '17', '23'],
      answer: 0,
      explain: 'The window sums are 17, 18, 17, 16, 6, 24. The last window, [3, 1, 0, 20], is the largest.',
    },
    {
      q: 'What does this print? (Longest Repeating Character Replacement, k = 1.)',
      code: `String s = "AABABBA";
int k = 1, left = 0, maxCount = 0, best = 0;
int[] count = new int[26];
for (int right = 0; right < s.length(); right++) {
    maxCount = Math.max(maxCount, ++count[s.charAt(right) - 'A']);
    while (right - left + 1 - maxCount > k) {
        count[s.charAt(left++) - 'A']--;
    }
    best = Math.max(best, right - left + 1);
}
System.out.println(best);`,
      options: ['4', '5', '3', '7'],
      answer: 0,
      explain: 'A window is valid when replacing its non-majority letters costs at most k. The best is length 4, such as “AABA” or “BABB”, each fixed with one change.',
    },
    {
      q: 'This shrinks with `if` instead of `while`. Which input makes it return a wrong length?',
      code: `int[] count = new int[128];
int left = 0, best = 0;
for (int right = 0; right < s.length(); right++) {
    count[s.charAt(right)]++;
    if (count[s.charAt(right)] > 1) count[s.charAt(left++)]--;
    best = Math.max(best, right - left + 1);
}`,
      options: ['"abcbd"', '"abc"', '"aaaa"', '"abcabc"'],
      answer: 0,
      explain: 'At the second b it removes only the a, leaving “bcb” with a repeat. Then it reports “bcbd” as length 4; the answer is 3.',
    },
    {
      q: 'This fixed window of size k gives wrong sums. What is the bug?',
      code: `for (int right = 0; right < nums.length; right++) {
    sum += nums[right];
    if (right >= k) sum -= nums[right - k + 1];
    if (right >= k - 1) best = Math.max(best, sum);
}`,
      options: [
        'It subtracts `nums[right - k + 1]`, which is still inside the window; the element leaving is `nums[right - k]`',
        'The first window should be recorded at `right >= k`',
        '`best` should start at 0',
        'It should subtract before adding',
      ],
      answer: 0,
      explain: 'The window after adding `nums[right]` is `[right - k + 1, right]`, so the one to drop is the index just before it.',
    },
    {
      q: 'A longest-window solution returns 2 for “abc”, where the answer is 3. Which line is the likely bug?',
      code: `best = Math.max(best, right - left);`,
      options: [
        'The window length is `right - left + 1`',
        '`Math.max` should be `Math.min`',
        '`left` should start at 1',
        '`best` should be updated before the shrink loop',
      ],
      answer: 0,
      explain: 'Both ends are inclusive, so `[0, 2]` holds 3 elements.',
    },
    {
      q: 'In Minimum Window Substring, why record the best window **inside** the shrink loop?',
      options: [
        'Each window seen while still valid is a candidate, and the shortest is the last one before it breaks',
        'Because the loop runs only once',
        'Because recording after the loop is O(n^2)',
        'To avoid an off-by-one in `substring`',
      ],
      answer: 0,
      explain: 'After the loop the window is no longer valid. For “longest” problems it is the reverse: record after shrinking back to valid.',
    },
    {
      q: 'Why keep a `missing` counter instead of comparing the window’s counts to t’s counts at every step?',
      options: [
        'It makes the validity check O(1) instead of O(alphabet) per step',
        'Comparing arrays is not allowed in Java',
        'It uses less memory than the count array',
        'It handles uppercase letters',
      ],
      answer: 0,
      explain: 'You update `missing` only when a needed count crosses zero, so “is the window valid?” becomes `missing == 0`.',
    },
    {
      q: 'Shortest subarray with sum ≥ target: why does the sliding-window solution require non-negative values?',
      options: [
        'Then extending the window never lowers the sum, so once it reaches target, shrinking from the left is the only way to improve',
        'Negative values break the `int[128]` count array',
        'Java’s `Math.min` does not accept negatives',
        'Negative values make the window size fixed',
      ],
      answer: 0,
      explain: 'Monotonic sums make the shrink rule correct. With negatives, a longer window could reach the target again, which the window never revisits.',
    },
  ],
}
