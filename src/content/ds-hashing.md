## The idea

A `HashMap` or `HashSet` answers "have I seen this?" and "what did I store for this key?" in **O(1) on average**. Most array and string problems that look like they need a nested loop become one pass once you remember what you have seen.

The trade is memory for time: you spend O(n) extra space so that each lookup stops costing O(n). The inner loop of the brute force becomes a hash lookup.

```text
Brute force: for each i, scan every j          O(n^2)
Hashing:     for each i, ask the map about i    O(n)
```

Four patterns cover almost every problem:

1. **Counting**: map each value to how many times it appears. Anagrams, majority element, "top k frequent".
2. **Seen-set**: a `HashSet` of values met so far. First duplicate, contains duplicate, cycle detection.
3. **Complement lookup**: for each x, ask "is `target - x` already in the map?" Store x only after checking, so an element never pairs with itself.
4. **Grouping by key**: compute a canonical key (sorted letters, a count signature, a rounded value) and collect items under it.

Java gives you three methods that keep this short:

- `map.getOrDefault(k, 0)` reads with a fallback.
- `map.merge(k, 1, Integer::sum)` increments a counter in one call: it inserts 1 if absent, otherwise adds 1.
- `map.computeIfAbsent(k, x -> new ArrayList<>()).add(v)` creates the bucket list on first use and returns it.

When keys are small (lowercase letters, digits), an `int[26]` array is a faster "hash map": no boxing, no hashing, and two arrays compare with `Arrays.equals`.

## Spot it in a problem

- "Find two elements that sum to / differ by target" in an **unsorted** array.
- "Contains duplicate", "first unique character", "appears more than n/2 times".
- "Group", "anagram", "same pattern", "isomorphic": compute a key and bucket by it.
- A nested loop where the inner loop only **searches** for something: replace the search with a lookup.
- "Longest consecutive", "does x + 1 exist": a set lets you ask about neighbours in O(1).

## The template

```java
// Counting
Map<Integer, Integer> count = new HashMap<>();
for (int x : nums) count.merge(x, 1, Integer::sum);

// Seen-set: returns true at the first repeat
Set<Integer> seen = new HashSet<>();
for (int x : nums) {
    if (!seen.add(x)) return true;      // add() returns false if already present
}

// Complement lookup: check first, then store
Map<Integer, Integer> indexOf = new HashMap<>();
for (int i = 0; i < nums.length; i++) {
    Integer j = indexOf.get(target - nums[i]);
    if (j != null) return new int[] {j, i};
    indexOf.put(nums[i], i);
}

// Grouping by a canonical key
Map<String, List<String>> groups = new HashMap<>();
for (String w : words) groups.computeIfAbsent(keyOf(w), k -> new ArrayList<>()).add(w);
```

## Worked example

**Group Anagrams**: given an array of strings, group the words that are anagrams of each other ("eat", "tea", "ate" belong together).

1. Two words are anagrams when they have the same letters with the same counts.
2. So give every word a **canonical key** that anagrams share. Two choices:
   - Sort the letters: "eat" and "tea" both become "aet". Cost O(k log k) per word of length k.
   - Count the letters into `int[26]` and turn the counts into a string like `"1#0#0#0#1#..."`. Cost O(k) per word.
3. Group by that key with `computeIfAbsent`.
4. Return the map's values.

Sorting is shorter to write and fine for an interview. Mention the counting key as the O(k) improvement.

```java
import java.util.*;

class Solution {
    public List<List<String>> groupAnagrams(String[] strs) {
        Map<String, List<String>> groups = new HashMap<>();
        for (String s : strs) {
            char[] chars = s.toCharArray();
            Arrays.sort(chars);
            String key = new String(chars);   // "eat", "tea", "ate" -> "aet"
            groups.computeIfAbsent(key, k -> new ArrayList<>()).add(s);
        }
        return new ArrayList<>(groups.values());
    }
}
```

`new String(chars)` matters: `chars.toString()` gives an identity string like `[C@1b6d3586`, which is different for every array.

## Complexity

| Code | Time | Space | Why |
|---|---|---|---|
| Counting, seen-set, complement | O(n) average | O(n) | one O(1) map operation per element |
| Group Anagrams, sorted key | O(n · k log k) | O(n · k) | sort each of n words of length k; store every word |
| Group Anagrams, count key | O(n · k) | O(n · k) | one pass per word to count letters |
| `int[26]` instead of a map | O(n) | O(1) | the array size is fixed by the alphabet |

Worst case for a `HashMap` lookup is O(log n) in Java 8+ (a crowded bucket becomes a red-black tree), but interviewers accept O(1) average.

## Common mistakes

- **Storing before checking** in complement lookup. With `target = 6` and `nums[i] = 3`, you match 3 with itself.
- **Comparing `Integer` values with `==`.** It works for -128 to 127 (cached) and silently fails above. Use `.equals` or unbox to `int`.
- **Using an array as a map key.** `int[]` and `char[]` use identity `equals`/`hashCode`, so two equal arrays are different keys. Convert to a `String` or `List`.
- **`map.get(k) + 1` on a missing key** throws `NullPointerException` on unboxing. Use `getOrDefault` or `merge`.
- **Mutating a key after inserting it** (a `List` you later `add` to). Its hash changes and the entry becomes unreachable.

## Interview tips

- Start with the brute force and its cost, then say "the inner loop is a search, so a hash map makes it O(1)".
- Name the trade-off: O(n) extra memory. If the interviewer forbids it, the fallback is sorting plus two pointers in O(n log n).
- Say "average" when you claim O(1), and know why the worst case exists (collisions).
- For letter problems, offer `int[26]` and explain it avoids boxing and hashing.
- Clarify duplicates and whether the input fits in memory before you commit to a set.

## Practise it

All in "Arrays & hashing"; find them in the Problems tab. Easiest first:

- **Contains Duplicate**: seen-set; `set.add` returning false is your answer.
- **Valid Anagram**: counting with `int[26]`; increment for one string, decrement for the other.
- **Two Sum**: complement lookup; check before you store.
- **Group Anagrams**: the worked example; the key choice is the whole problem.
- **Top K Frequent Elements**: count, then bucket by frequency (an array of lists) for O(n).
- **Valid Sudoku**: seen-sets per row, column and 3x3 box; the box index is `(r / 3) * 3 + c / 3`.
- **Longest Consecutive Sequence**: put everything in a set, and only start counting at x when `x - 1` is absent.
