## The idea

Depth-first search goes as far as it can down one path, then backs up and tries the next branch. Recursion gives you the backing-up for free: the call stack remembers where you came from. An explicit `ArrayDeque` used as a stack does the same job without recursion.

DFS does not find shortest paths. What it does well is **visit everything reachable** from a start point. That makes it the tool for connected components, flood fill, cycle detection and copying a graph.

```text
grid          start at (0,0), go down first
1 1 0         (0,0) -> (1,0)? water, back
0 1 0              -> (0,1) -> (1,1) -> dead end, back up
1 0 1         component size = 3; (2,0) and (2,2) are separate islands
```

The rule that keeps DFS finite: **mark a node before you recurse into its neighbours**. On a grid you can mark by overwriting the cell (`'1'` becomes `'0'`) instead of keeping a separate `seen` array.

## Spot it in a problem

- "Count the islands / groups / provinces": loop over every cell, start a DFS from each unvisited one, and count the starts.
- "Area / size of the largest region".
- "Fill the region connected to this pixel" (flood fill, paint bucket).
- "Cells that can reach the border / the ocean": run DFS **from the border inwards** and reverse the rule.
- "Deep copy this graph": DFS plus a map from original node to copy.
- No "minimum steps" in the question. If there is, reach for BFS.

## The template

```java
static final int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

// Recursive: visits every cell of one component, returns its size.
static int dfs(int[][] grid, boolean[][] seen, int r, int c) {
    if (r < 0 || c < 0 || r >= grid.length || c >= grid[0].length) return 0;
    if (seen[r][c] || grid[r][c] == 0) return 0;
    seen[r][c] = true;                       // mark before recursing
    int size = 1;
    for (int[] d : DIRS) size += dfs(grid, seen, r + d[0], c + d[1]);
    return size;
}

// Iterative: same visit set, no recursion depth limit.
static int dfsIter(int[][] grid, boolean[][] seen, int sr, int sc) {
    var stack = new ArrayDeque<int[]>();
    stack.push(new int[]{sr, sc});
    seen[sr][sc] = true;
    int size = 0;
    while (!stack.isEmpty()) {
        int[] cur = stack.pop();
        size++;
        for (int[] d : DIRS) {
            int r = cur[0] + d[0], c = cur[1] + d[1];
            if (r < 0 || c < 0 || r >= grid.length || c >= grid[0].length) continue;
            if (seen[r][c] || grid[r][c] == 0) continue;
            seen[r][c] = true;
            stack.push(new int[]{r, c});
        }
    }
    return size;
}
```

Java gives each thread a fixed stack (often 512 KB to 1 MB). A recursive DFS over a 3000 × 3000 all-land grid goes millions of frames deep and throws `StackOverflowError`. The iterative version keeps its stack on the heap and handles it fine.

## Worked example

**Number of Islands.** Given a grid of `'1'` (land) and `'0'` (water), count the islands. Land connects up, down, left and right.

Reasoning:

1. Each island is a connected component. Counting islands means counting components.
2. Scan every cell. When you hit a `'1'`, you have found a new island: add one.
3. Before moving on, erase that whole island with DFS so its other cells are not counted again.
4. Erasing doubles as the visited mark, so no extra array is needed.

```java
static int numIslands(char[][] grid) {
    int count = 0;
    for (int r = 0; r < grid.length; r++)
        for (int c = 0; c < grid[0].length; c++)
            if (grid[r][c] == '1') {
                count++;              // a new component starts here
                sink(grid, r, c);     // erase all of it
            }
    return count;
}

static void sink(char[][] grid, int r, int c) {
    if (r < 0 || c < 0 || r >= grid.length || c >= grid[0].length) return;
    if (grid[r][c] != '1') return;
    grid[r][c] = '0';                 // mark visited by overwriting
    sink(grid, r + 1, c);
    sink(grid, r - 1, c);
    sink(grid, r, c + 1);
    sink(grid, r, c - 1);
}
```

Two related patterns use the same skeleton:

- **Pacific Atlantic Water Flow.** Water flows from high to equal-or-lower cells. Checking every cell separately is O((m·n)²). Instead, DFS from each ocean's edge cells **uphill** (move to a neighbour whose height is `>=` the current one). Cells reached by both searches are the answer.
- **Clone Graph.** Keep a `Map<Node, Node>` from original to copy. Put the copy in the map **before** cloning its neighbours. When the DFS comes back around a cycle, it finds the copy in the map and stops.

## Complexity

| Case | Time | Space | Why |
|---|---|---|---|
| Grid DFS, `m × n` | O(m·n) | O(m·n) | each cell is marked once; the recursion can be as deep as the island |
| Number of Islands | O(m·n) | O(m·n) worst case | the outer scan plus one sink per land cell |
| Pacific Atlantic (reverse) | O(m·n) | O(m·n) | two searches, each touching a cell at most once |
| Clone Graph | O(V + E) | O(V) | each node copied once, each edge walked once; the map holds V entries |

## Common mistakes

- **Marking after the recursive calls.** Two neighbouring cells keep calling each other until the stack overflows. Mark first.
- **Flood fill with the same colour.** If `newColor == oldColor`, recoloured cells still look "old" and the fill never ends. Return early when they match.
- **Clone Graph: storing the copy too late.** Calling `map.put` after the neighbour loop means a cycle recurses forever.
- **Pacific Atlantic in the wrong direction.** From the ocean you walk uphill. Comparing with `<` instead of `>=` explores the wrong cells.
- **Deep recursion on big inputs.** A large all-land grid can blow the Java stack. Switch to the iterative version or BFS.

## Interview tips

- Say the plan in one line: "Each island is a connected component; I count how many times I start a DFS."
- Ask if you may modify the input. If yes, sink cells in place. If not, use a `boolean[][] seen`.
- Bring up stack depth before the interviewer does. Offer the iterative version as the fix.
- For "reach the border" problems, explain the reversal: searching from the border once beats searching from every cell.
- When asked "BFS or DFS?" for component problems, say either works because order does not matter when you only need to visit everything once.

## Practise it

Find them in the Problems tab, easiest first:

- **Number of Islands**: count DFS starts, sink as you go.
- **Max Area of Island**: same scan, DFS returns the component size.
- **Clone Graph**: DFS with an original-to-copy map, insert before recursing.
- **Surrounded Regions**: DFS from border `'O'` cells to mark the safe ones, then flip the rest.
- **Pacific Atlantic Water Flow**: two reverse DFS passes from the ocean edges, then intersect.
