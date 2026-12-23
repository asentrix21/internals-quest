## The idea

Backtracking builds candidate answers one choice at a time and walks back as soon as a path is finished or cannot work. It is a depth-first search over a tree of decisions. Every node is a partial answer; every edge is one choice.

The whole technique is three moves around a recursive call:

1. **Choose**: add a candidate to the current path.
2. **Explore**: recurse to make the next choice.
3. **Un-choose**: remove the candidate, so the path is clean for the next sibling.

```text
subsets of [1, 2, 3]            start index moves right, so no repeats
                 []
        /         |       \
      [1]        [2]      [3]
     /   \        |
  [1,2] [1,3]   [2,3]
    |
 [1,2,3]
```

You share one mutable `path` across the whole search instead of copying lists at every level. That is why un-choose matters: forget it and the next branch starts with leftovers from the previous one. When you record an answer, copy the path (`new ArrayList<>(path)`), because the shared list keeps changing.

Three knobs shape most problems:

- **Start index vs used[] array.** Subsets and combinations pass `start` so each element is considered once and order does not matter. Permutations need every unused element at every level, so they track `boolean[] used`.
- **Reuse.** Combination Sum lets you pick the same number again: recurse with `i`, not `i + 1`.
- **Duplicates in the input.** Sort first, then at each level skip `nums[i]` when `i > start && nums[i] == nums[i - 1]`. Equal values at the **same depth** would grow identical subtrees; at different depths they are fine.

**Pruning** cuts branches early: stop when the remaining target goes negative, or (with sorted input) `break` as soon as `nums[i]` exceeds what is left. N-Queens prunes by keeping sets of used columns and both diagonals (`r - c` and `r + c`), so each placement check is O(1).

## Spot it in a problem

- "Return **all**" subsets, permutations, combinations, partitions, valid boards.
- Small inputs: n up to about 10–20. Exponential output means exponential time is acceptable.
- Constraint satisfaction: N-Queens, Sudoku, word search in a grid.
- "Generate every string that…": letter combinations, valid parentheses, palindrome partitions.
- If the question asks only "how many" or "the best", check for overlapping subproblems first. DP may be much faster.

## The template

```java
// Choose / explore / un-choose. `start` prevents reusing earlier elements.
void backtrack(int[] nums, int start, List<Integer> path, List<List<Integer>> out) {
    out.add(new ArrayList<>(path));          // record a copy (for subsets: every node)
    for (int i = start; i < nums.length; i++) {
        if (i > start && nums[i] == nums[i - 1]) continue;   // skip duplicates (sorted input)
        path.add(nums[i]);                   // choose
        backtrack(nums, i + 1, path, out);   // explore (i, not i + 1, if reuse is allowed)
        path.removeLast();                   // un-choose
    }
}
```

`List.removeLast()` is Java 21; on older Java use `path.remove(path.size() - 1)`.

## Worked example

**Combination Sum**: given distinct positive `candidates` and a `target`, return every unique combination that sums to `target`. A number may be used any number of times.

1. Choice at each level: which candidate to add next.
2. To avoid `[2, 3]` and `[3, 2]` both appearing, only pick candidates at index `>= start`.
3. Reuse is allowed, so recurse with `i`, not `i + 1`.
4. Base cases: remaining is 0, record a copy; never go below 0.
5. Prune: sort the candidates, and `break` as soon as one is larger than what remains, since every later one is larger too.

```java
List<List<Integer>> combinationSum(int[] candidates, int target) {
    Arrays.sort(candidates);
    List<List<Integer>> out = new ArrayList<>();
    dfs(candidates, 0, target, new ArrayList<>(), out);
    return out;
}

void dfs(int[] c, int start, int remain, List<Integer> path, List<List<Integer>> out) {
    if (remain == 0) {
        out.add(new ArrayList<>(path));
        return;
    }
    for (int i = start; i < c.length; i++) {
        if (c[i] > remain) break;            // sorted: nothing later fits either
        path.add(c[i]);
        dfs(c, i, remain - c[i], path, out); // i again: reuse allowed
        path.removeLast();
    }
}
```

`combinationSum([2, 3, 6, 7], 7)` returns `[[2, 2, 3], [7]]`.

**Permutations** swap `start` for a `used[]` array:

```java
void permute(int[] nums, boolean[] used, List<Integer> path, List<List<Integer>> out) {
    if (path.size() == nums.length) { out.add(new ArrayList<>(path)); return; }
    for (int i = 0; i < nums.length; i++) {
        if (used[i]) continue;
        used[i] = true;  path.add(nums[i]);
        permute(nums, used, path, out);
        used[i] = false; path.removeLast();
    }
}
```

## Complexity

| Problem | Time | Space (excluding output) | Why |
|---|---|---|---|
| Subsets | O(n · 2^n) | O(n) | 2^n subsets, O(n) to copy each |
| Permutations | O(n · n!) | O(n) | n! leaves, O(n) copy each |
| Combination Sum | O(n^(T/m)) roughly | O(T/m) | depth at most target / smallest candidate |
| N-Queens | O(n!) | O(n) | at most n, n-1, n-2... safe columns per row |

The recursion depth sets the stack space; the output itself is usually exponential too.

## Common mistakes

- **Adding `path` instead of a copy.** Every stored answer then points at the same list, which ends empty.
- **Forgetting to un-choose.** The next sibling inherits the previous choice; with `used[]`, forgetting to reset it silently drops permutations.
- **Skipping duplicates with `i > 0` instead of `i > start`.** That also skips equal values at a deeper level and loses valid answers like `[1, 1]`.
- **Duplicate skipping without sorting.** Equal values must be adjacent for `nums[i] == nums[i - 1]` to work.
- **`i + 1` versus `i`.** Use `i` when reuse is allowed (Combination Sum), `i + 1` when each element is used once (Combination Sum II).
- **`continue` where `break` is safe.** On sorted input, once a candidate is too big, `break` prunes the rest of the loop.

## Interview tips

- Draw the first two levels of the decision tree before coding. It shows the interviewer your choice, your base case and how you avoid duplicates.
- Say the complexity in terms of the output size: "there are 2^n subsets, so O(n · 2^n) is optimal".
- Name your pruning out loud and why it is safe ("sorted, so later candidates are larger").
- Common follow-ups: "the input has duplicates" (sort and skip), "count instead of list" (consider DP), "make it iterative" (subsets by doubling a list).

## Practise it

Find them in the Problems tab.

- **Subsets**: record every node of the tree.
- **Combination Sum**: the worked example; reuse with `i`.
- **Permutations**: `used[]` instead of `start`.
- **Subsets II**: sort and skip duplicates at the same depth.
- **Combination Sum II**: each number once (`i + 1`) plus duplicate skipping.
- **Word Search**: backtrack on a grid; mark a cell visited, then restore it.
- **Letter Combinations of a Phone Number**: one level per digit.
- **Palindrome Partitioning**: choose the next palindromic prefix, recurse on the rest.
- **N-Queens**: column and diagonal sets make each check O(1).
