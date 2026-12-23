## The idea

Breadth-first search explores a graph in rings. It visits the start, then everything one edge away, then everything two edges away, and so on. A FIFO queue enforces that order: nodes found at distance `d` sit in the queue ahead of every node at distance `d + 1`.

That ordering is the whole point. The first time BFS reaches a node, it has reached it by the fewest possible edges. So in an **unweighted** graph, BFS gives shortest paths for free.

```text
start = S          ring 0:  S
  S - A - C        ring 1:  A, B
  |   |            ring 2:  C, D
  B - D            queue over time: [S] -> [A, B] -> [B, C, D] -> [C, D] -> ...
```

A graph in Java is usually an **adjacency list**: `List<List<Integer>>`, where `adj.get(u)` holds `u`'s neighbours. A grid is a graph you never build. Each cell `(r, c)` has up to four neighbours, and a direction array `{{1,0},{-1,0},{0,1},{0,-1}}` generates them.

Mark a node as visited **when you enqueue it**, not when you dequeue it. Then each node enters the queue at most once.

## Spot it in a problem

- "Minimum number of steps / moves / transformations" with every step costing the same.
- "Shortest path in a grid or maze" with no weights.
- "Spreads every minute to its neighbours" (fire, infection, rotting): start with every source in the queue at once. That is **multi-source BFS**.
- "Nearest X from every cell" (distance to the closest gate, exit, zero).
- Implicit graphs: states are words, board positions or lock combinations, and an edge is "one small change".

## The template

```java
static final int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

static int[] bfs(List<List<Integer>> adj, int src) {
    int[] dist = new int[adj.size()];
    Arrays.fill(dist, -1);              // -1 means "not seen yet"
    var q = new ArrayDeque<Integer>();
    dist[src] = 0;                      // mark when you enqueue
    q.offer(src);
    while (!q.isEmpty()) {
        int u = q.poll();
        for (int v : adj.get(u)) {
            if (dist[v] != -1) continue;    // already queued once
            dist[v] = dist[u] + 1;
            q.offer(v);
        }
    }
    return dist;
}

// Grid version: the neighbours come from DIRS instead of a list.
static int[][] bfsGrid(int[][] grid, int sr, int sc) {
    int rows = grid.length, cols = grid[0].length;
    int[][] dist = new int[rows][cols];
    for (int[] row : dist) Arrays.fill(row, -1);
    var q = new ArrayDeque<int[]>();
    dist[sr][sc] = 0;
    q.offer(new int[]{sr, sc});
    while (!q.isEmpty()) {
        int[] cur = q.poll();
        for (int[] d : DIRS) {
            int r = cur[0] + d[0], c = cur[1] + d[1];
            if (r < 0 || c < 0 || r >= rows || c >= cols) continue; // bounds first
            if (grid[r][c] == 1 || dist[r][c] != -1) continue;      // wall or seen
            dist[r][c] = dist[cur[0]][cur[1]] + 1;
            q.offer(new int[]{r, c});
        }
    }
    return dist;
}
```

The `dist` array does double duty: it records the answer and acts as the visited set.

## Worked example

**Rotting Oranges.** In a grid, `2` is rotten, `1` is fresh and `0` is empty. Each minute, every rotten orange rots its four neighbours. Return the minutes until no fresh orange is left, or `-1` if some never rot.

Reasoning:

1. Rot spreads one ring per minute from **every** rotten orange at the same time. That is BFS with many starting points.
2. Put all rotten cells in the queue before the loop starts. Count the fresh ones.
3. Process the queue one layer at a time. Snapshot `q.size()` before the inner loop, so one pass of the outer loop equals one minute.
4. When a fresh orange rots, set it to `2` straight away. That is the visited mark, and it stops another neighbour from queueing it again.
5. Stop when the queue empties or nothing fresh is left. Leftover fresh oranges mean `-1`.

```java
static int orangesRotting(int[][] grid) {
    int rows = grid.length, cols = grid[0].length, fresh = 0;
    var q = new ArrayDeque<int[]>();
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++) {
            if (grid[r][c] == 2) q.offer(new int[]{r, c});   // every source at once
            else if (grid[r][c] == 1) fresh++;
        }
    int minutes = 0;
    int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    while (!q.isEmpty() && fresh > 0) {
        int size = q.size();                 // one layer = one minute
        for (int i = 0; i < size; i++) {
            int[] cur = q.poll();
            for (int[] d : dirs) {
                int r = cur[0] + d[0], c = cur[1] + d[1];
                if (r < 0 || c < 0 || r >= rows || c >= cols || grid[r][c] != 1) continue;
                grid[r][c] = 2;              // rot it now = mark visited
                fresh--;
                q.offer(new int[]{r, c});
            }
        }
        minutes++;
    }
    return fresh == 0 ? minutes : -1;
}
```

The `fresh > 0` guard matters: without it, the last layer of rotten oranges would add one extra minute.

## Complexity

| Case | Time | Space | Why |
|---|---|---|---|
| Adjacency list | O(V + E) | O(V) | each node is queued once, each edge is read once |
| Grid `m × n` | O(m·n) | O(m·n) | each cell is queued once; four neighbours each |
| Rotting Oranges | O(m·n) | O(m·n) | one multi-source BFS over the grid |
| Word Ladder (N words, length L) | O(N · L² · 26) | O(N · L) | per word, try 26 letters at L positions and build an L-length string |

## Common mistakes

- **Marking visited at dequeue time.** Two neighbours can both enqueue the same node before either copy is polled. The answer stays right, but the queue swells and you do repeated work.
- **Re-reading `q.size()` in the loop condition.** `for (int i = 0; i < q.size(); i++)` changes as you poll and offer, so layers blur together. Save `int size = q.size()` first.
- **Indexing before the bounds check.** `grid[r][c] == 1 && r >= 0` throws `ArrayIndexOutOfBoundsException` at the edge. Check bounds first.
- **Using `push` on an `ArrayDeque`.** `push` adds to the front, so with `poll` you get a stack and DFS order. Use `offer` and `poll`.
- **Forgetting multi-source.** Running one BFS per rotten orange and merging the results costs O(k·m·n) for k sources. One queue seeded with all of them costs O(m·n).

## Interview tips

- Say why BFS fits: "Every move costs 1, so the first time I reach the target is the shortest." If weights appear, say you would switch to Dijkstra.
- State what a node is before coding. In Word Ladder a node is a word, and an edge is a one-letter change. Generating neighbours by trying 26 letters beats comparing every pair of words when the dictionary is large.
- Expect a follow-up on **bidirectional BFS**: search from both ends and stop when the frontiers meet. Each side only goes half as deep, so far fewer nodes are explored.
- Mention the queue class: `ArrayDeque`, not `LinkedList` or `Stack`.

## Practise it

Find them in the Problems tab, easiest first:

- **Rotting Oranges**: multi-source BFS, layer by layer for the minute count.
- **Walls and Gates**: multi-source BFS from every gate; each room gets its distance the first time it is reached.
- **Number of Islands**: BFS or DFS both work; good for practising the grid loop with `DIRS`.
- **Word Ladder**: BFS over words, neighbours by changing one letter; try the bidirectional version.
