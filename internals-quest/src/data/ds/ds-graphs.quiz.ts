import type { Question } from '../../types.ts'

// Quiz questions for ds-graphs, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'ds-bfs': [
    {
      q: 'Find the minimum number of moves a knight needs to get from one square to another on an empty 8×8 board. Best fit?',
      options: ['BFS from the start square', 'DFS from the start square, stopping at the target', 'Dijkstra with a heap', 'Topological sort of the squares'],
      answer: 0,
      explain: 'Every move costs the same, so BFS reaches the target first by the fewest moves. DFS finds a path, not the shortest one; Dijkstra works but the heap is wasted when all weights are 1.',
    },
    {
      q: 'Every minute, each rotten orange rots its four fresh neighbours. How many minutes until none are fresh? Which approach fits?',
      options: ['One BFS with every rotten orange in the queue at the start', 'A separate BFS from each rotten orange, taking the largest result', 'DFS from each fresh orange to the nearest rotten one', 'Sort the oranges by distance from the top-left cell'],
      answer: 0,
      explain: 'Rot spreads from all sources at the same time: multi-source BFS, one layer per minute. Taking the largest result of separate BFS runs is wrong, because each fresh orange is rotted by its **nearest** source.',
    },
    {
      q: 'Word Ladder: turn `hit` into `cog`, changing one letter at a time, with every word in a given list. Return the length of the shortest sequence. What is the graph?',
      options: ['Words are nodes, an edge joins words that differ by one letter; BFS from the start word', 'Letters are nodes, an edge joins adjacent letters in a word; topological sort', 'Words are nodes, edge weight is the number of differing letters; Dijkstra', 'Positions are nodes; union-find merges positions that share a letter'],
      answer: 0,
      explain: 'Each transformation costs one step, so BFS over words gives the shortest sequence. Weighting by differing letters solves a different problem, since only one-letter changes are allowed.',
    },
    {
      q: 'BFS over a graph with V vertices and E edges stored as an adjacency list costs…',
      options: ['O(V + E)', 'O(V · E)', 'O(V²)', 'O(E log V)'],
      answer: 0,
      explain: 'Each vertex is enqueued once, and each adjacency list is read once when its vertex is polled. O(V²) is what you pay with an adjacency **matrix**.',
    },
    {
      q: 'Shortest path from the top-left to the bottom-right of an `m × n` grid with walls, using BFS. Time and space?',
      options: ['O(m·n) time, O(m·n) space', 'O(m·n) time, O(1) space', 'O(4^(m·n)) time, O(m·n) space', 'O((m + n) log(m·n)) time, O(m + n) space'],
      answer: 0,
      explain: 'Each cell is enqueued at most once and checks four neighbours. The visited array and the queue can each hold O(m·n) cells.',
    },
    {
      q: 'Word Ladder with N words of length L. For each word you polled, you try all 26 letters at each of L positions, build the new string, and look it up in a `HashSet`. Total time?',
      options: ['O(N · L² · 26)', 'O(N · L · 26)', 'O(N² · L)', 'O(26^L)'],
      answer: 0,
      explain: 'N words × L positions × 26 letters, and each candidate costs O(L) to build and hash. O(N² · L) is the cost of comparing every pair of words instead.',
    },
    {
      q: 'What does this print?',
      code: `List<List<Integer>> adj = List.of(
    List.of(2, 1), List.of(3), List.of(4, 3), List.of(), List.of());
boolean[] seen = new boolean[5];
var q = new ArrayDeque<Integer>();
var out = new StringBuilder();
q.offer(0); seen[0] = true;
while (!q.isEmpty()) {
    int u = q.poll();
    out.append(u);
    for (int v : adj.get(u))
        if (!seen[v]) { seen[v] = true; q.offer(v); }
}
System.out.println(out);`,
      options: ['02143', '01234', '02431', '02413'],
      answer: 0,
      explain: '0 queues 2 then 1. Polling 2 queues 4 then 3. Polling 1 finds 3 already seen. Then 4 and 3 come out in queue order. `02431` is the DFS order.',
    },
    {
      q: 'What does this print? (1 = wall)',
      code: `int[][] g = {{0, 0, 0}, {1, 1, 0}, {0, 0, 0}};
int[][] dist = new int[3][3];
for (int[] row : dist) Arrays.fill(row, -1);
int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
var q = new ArrayDeque<int[]>();
q.offer(new int[]{0, 0}); dist[0][0] = 0;
while (!q.isEmpty()) {
    int[] c = q.poll();
    for (int[] d : dirs) {
        int r = c[0] + d[0], k = c[1] + d[1];
        if (r < 0 || k < 0 || r > 2 || k > 2 || g[r][k] == 1 || dist[r][k] != -1) continue;
        dist[r][k] = dist[c[0]][c[1]] + 1;
        q.offer(new int[]{r, k});
    }
}
System.out.println(dist[2][0]);`,
      options: ['6', '2', '4', '-1'],
      answer: 0,
      explain: 'The wall blocks the direct route down, so the path goes right twice, down twice and left twice: 6 steps. 2 would be the distance with no walls.',
    },
    {
      q: 'Multi-source BFS on a line of 7 nodes. What does this print?',
      code: `int n = 7;
int[] dist = new int[n];
Arrays.fill(dist, -1);
var q = new ArrayDeque<Integer>();
for (int s : new int[]{0, 5}) { dist[s] = 0; q.offer(s); }
while (!q.isEmpty()) {
    int u = q.poll();
    for (int v : new int[]{u - 1, u + 1})
        if (v >= 0 && v < n && dist[v] == -1) { dist[v] = dist[u] + 1; q.offer(v); }
}
System.out.println(Arrays.stream(dist).max().getAsInt());`,
      options: ['2', '3', '6', '1'],
      answer: 0,
      explain: 'Distances are `[0, 1, 2, 2, 1, 0, 1]`: every node takes its distance to the **nearest** source. Node 3 is 3 from node 0 but only 2 from node 5.',
    },
    {
      q: 'This grid BFS crashes on its first poll. Why?',
      code: `int[] c = q.poll();
for (int[] d : dirs) {
    int r = c[0] + d[0], k = c[1] + d[1];
    if (g[r][k] == 1 && r >= 0 && k >= 0 && r < rows && k < cols && !seen[r][k]) {
        seen[r][k] = true;
        q.offer(new int[]{r, k});
    }
}`,
      options: ['`g[r][k]` is read before the bounds checks, so an edge cell throws `ArrayIndexOutOfBoundsException`', '`seen[r][k]` is set before the cell is offered, so cells are skipped', '`q.poll()` returns `null` on the first iteration', 'The `dirs` loop visits diagonal cells'],
      answer: 0,
      explain: '`&&` evaluates left to right. Starting at `(0, 0)`, the move up gives `r = -1`, and `g[-1]` throws before the `r >= 0` check runs. Put the bounds checks first.',
    },
    {
      q: 'This BFS should count the levels of a tree. On a star (node 0 with four leaf children) it returns 3, but the answer is 2. What is wrong?',
      code: `int levels = 0;
while (!q.isEmpty()) {
    for (int i = 0; i < q.size(); i++) {
        int u = q.poll();
        for (int v : adj.get(u))
            if (!seen[v]) { seen[v] = true; q.offer(v); }
    }
    levels++;
}`,
      options: ['`q.size()` is re-read every iteration while the queue shrinks and grows, so one pass does not match one level', '`seen[v]` should be set after `q.offer(v)`', '`levels++` should be inside the inner loop', 'The outer loop should be `while (q.size() > 1)`'],
      answer: 0,
      explain: 'Save `int size = q.size()` before the inner loop. Here the first pass polls node 0 and two leaves before `i` overtakes the shrinking size, and the last two leaves take one pass each.',
    },
    {
      q: 'In this graph the shortest distance from 0 to 3 is 2, but the code sets `dist[3] = 3`. Which line is the bug?',
      code: `// edges: 0->1, 0->2, 1->3, 2->4, 4->3
var q = new ArrayDeque<Integer>();
q.offer(0); dist[0] = 0;
while (!q.isEmpty()) {
    int u = q.poll();
    for (int v : adj.get(u)) {
        if (dist[v] != -1) continue;
        dist[v] = dist[u] + 1;
        q.push(v);
    }
}`,
      options: ['`q.push(v)`: on an `ArrayDeque` it adds to the front, so with `poll` the queue acts as a stack', '`q.poll()`: it should be `q.pop()`', '`if (dist[v] != -1) continue;`: visited nodes should be re-queued', '`dist[v] = dist[u] + 1`: it should be `dist[v] = dist[u]`'],
      answer: 0,
      explain: '`push` = `addFirst` and `poll` = `pollFirst`, which is LIFO. Node 2 is expanded before node 1, so 3 is first reached via 2 → 4 → 3. Use `offer`. Swapping `poll` for `pop` changes nothing, because both remove from the front.',
    },
    {
      q: 'Why mark a node as visited when you **enqueue** it, rather than when you dequeue it?',
      options: ['So each node enters the queue at most once; otherwise several neighbours can queue the same node before it is polled', 'Because marking at dequeue time gives wrong shortest distances', 'Because `ArrayDeque` rejects duplicate elements', 'So the queue is processed in sorted order'],
      answer: 0,
      explain: 'Marking at dequeue time still gives correct distances, since the first copy polled carries the shortest one, but duplicates swell the queue and repeat work.',
    },
    {
      q: 'Why does BFS give shortest paths in an unweighted graph but not in a weighted one?',
      options: ['BFS orders nodes by number of edges, which equals distance only when every edge costs the same', 'BFS cannot handle cycles in weighted graphs', 'A queue cannot store edge weights', 'BFS visits each node more than once when weights differ'],
      answer: 0,
      explain: 'With weights, a path of three cheap edges can beat one expensive edge, but BFS reaches the far end of the expensive edge first. Dijkstra orders by total weight instead.',
    },
    {
      q: 'Rotting Oranges with k rotten oranges on an `m × n` grid. Why seed one queue with all of them instead of running k separate BFS passes?',
      options: ['One multi-source pass is O(m·n); k passes cost O(k·m·n) for the same answer', 'k separate passes cannot detect unreachable fresh oranges', 'A single queue uses less memory than a single visited array', 'Separate passes would need a priority queue'],
      answer: 0,
      explain: 'Seeding all sources at distance 0 gives each cell its distance to the nearest source in one pass. Separate passes can get the same result by taking a per-cell minimum, but they pay k times as much.',
    },
  ],
  'ds-dfs': [
    {
      q: 'Count the groups of connected `1`s in a grid, where cells connect up, down, left and right. Best fit?',
      options: ['Scan every cell; start a DFS from each unvisited `1` and count the starts', 'Dijkstra from the top-left cell', 'Topological sort of the cells', 'Sliding window over each row'],
      answer: 0,
      explain: 'Each DFS start marks one whole component, so the number of starts is the number of groups. BFS works equally well; the point is counting traversal starts.',
    },
    {
      q: 'Surrounded Regions: flip every `O` region to `X` unless it touches the border. What is the cleanest plan?',
      options: ['DFS from every border `O` to mark the safe cells, then flip the unmarked `O`s', 'DFS from every `O` and flip it if that search never reaches the border', 'BFS from the centre cell outward', 'Union-find over all `X` cells'],
      answer: 0,
      explain: 'Starting from the border visits each cell once in total. Searching from every `O` is correct but can revisit the same region many times.',
    },
    {
      q: 'Pacific Atlantic Water Flow: return the cells from which water can reach both the top/left edge and the bottom/right edge, flowing to equal or lower cells. Best approach?',
      options: ['DFS uphill from each ocean’s edge cells, then return the cells reached by both searches', 'DFS downhill from every cell, checking which oceans it reaches', 'Dijkstra from the top-left corner', 'Sort cells by height and union neighbours'],
      answer: 0,
      explain: 'Two reverse searches touch each cell at most twice: O(m·n). Searching from every cell is correct but O((m·n)²).',
    },
    {
      q: 'Number of Islands on an `m × n` grid with recursive DFS. Time and worst-case extra space?',
      options: ['O(m·n) time, O(m·n) space for the call stack', 'O(m·n) time, O(1) space', 'O((m·n)²) time, O(m·n) space', 'O(m·n) time, O(m + n) space'],
      answer: 0,
      explain: 'Each cell is sunk once. On an all-land grid one DFS can go as deep as the whole grid, so the call stack is O(m·n). O(m + n) is a common wrong guess.',
    },
    {
      q: 'Clone Graph with V nodes and E edges, using DFS and a `HashMap` from original to copy. Time and extra space?',
      options: ['O(V + E) time, O(V) space', 'O(V · E) time, O(V) space', 'O(V + E) time, O(E) space', 'O(V²) time, O(V²) space'],
      answer: 0,
      explain: 'Each node is copied once and each edge is followed once. The map and the recursion each hold at most V entries.',
    },
    {
      q: 'Pacific Atlantic solved by running a fresh DFS from **every** cell to see which oceans it reaches. Time on an `m × n` grid?',
      options: ['O((m·n)²)', 'O(m·n)', 'O(m·n · log(m·n))', 'O(4^(m·n))'],
      answer: 0,
      explain: 'Each of the m·n searches can visit up to m·n cells. The reverse search from the edges brings it down to O(m·n).',
    },
    {
      q: 'What does `numIslands` return for this grid? (land connects up, down, left, right)',
      code: `char[][] grid = {
    "10101".toCharArray(),
    "11001".toCharArray(),
    "00011".toCharArray()
};
System.out.println(numIslands(grid));`,
      options: ['3', '4', '2', '5'],
      answer: 0,
      explain: 'Islands: {(0,0), (1,0), (1,1)}, {(0,2)}, and {(0,4), (1,4), (2,4), (2,3)}. Diagonal contact does not count, so (0,2) is on its own.',
    },
    {
      q: 'What does this print?',
      code: `static int area(int[][] g, int r, int c) {
    if (r < 0 || c < 0 || r >= g.length || c >= g[0].length || g[r][c] != 1) return 0;
    g[r][c] = 0;
    return 1 + area(g, r + 1, c) + area(g, r - 1, c) + area(g, r, c + 1) + area(g, r, c - 1);
}
// main:
int[][] g = {{1, 1, 0}, {0, 1, 0}, {1, 0, 1}};
int best = 0;
for (int r = 0; r < 3; r++)
    for (int c = 0; c < 3; c++)
        best = Math.max(best, area(g, r, c));
System.out.println(best);`,
      options: ['3', '5', '2', '1'],
      answer: 0,
      explain: '(0,0), (0,1) and (1,1) form one island of 3. The bottom corners are separate islands of 1 each. 5 counts all land cells.',
    },
    {
      q: 'Iterative DFS on `0->[1, 2]`, `1->[3]`, `2->[3]`, `3->[]`. What does this print?',
      code: `var stack = new ArrayDeque<Integer>();
var out = new StringBuilder();
boolean[] seen = new boolean[4];
stack.push(0);
while (!stack.isEmpty()) {
    int u = stack.pop();
    if (seen[u]) continue;
    seen[u] = true;
    out.append(u);
    for (int v : adj.get(u)) if (!seen[v]) stack.push(v);
}
System.out.println(out);`,
      options: ['0231', '0132', '0123', '0213'],
      answer: 0,
      explain: '0 pushes 1 then 2, so 2 is on top and pops first. 2 pushes 3, which pops next. Then 1. A stack reverses the neighbour order compared with recursion, which would print `0132`.',
    },
    {
      q: 'This flood fill works for most inputs. Which call makes it crash with `StackOverflowError`?',
      code: `void fill(int[][] img, int r, int c, int old, int color) {
    if (r < 0 || c < 0 || r >= img.length || c >= img[0].length) return;
    if (img[r][c] != old) return;
    img[r][c] = color;
    fill(img, r + 1, c, old, color);
    fill(img, r - 1, c, old, color);
    fill(img, r, c + 1, old, color);
    fill(img, r, c - 1, old, color);
}
// called as fill(img, sr, sc, img[sr][sc], color)`,
      options: ['When `color` equals the starting pixel’s colour', 'When the start pixel is on the border', 'When the image is a single pixel', 'When `color` is 0'],
      answer: 0,
      explain: 'If `color == old`, recoloured cells still pass the `img[r][c] != old` check, so two neighbours keep calling each other. Return early when the colours match.',
    },
    {
      q: 'This Clone Graph overflows the stack on any graph with an edge. What is wrong?',
      code: `Map<Node, Node> seen = new HashMap<>();

Node clone(Node n) {
    if (seen.containsKey(n)) return seen.get(n);
    Node copy = new Node(n.val);
    for (Node nb : n.neighbors) copy.neighbors.add(clone(nb));
    seen.put(n, copy);
    return copy;
}`,
      options: ['`seen.put` runs after the neighbour loop, so the DFS returns to `n` before `n` is in the map', '`containsKey` should be `containsValue`', 'The copy should share the original’s neighbour list', '`HashMap` cannot use `Node` as a key without `equals`'],
      answer: 0,
      explain: 'Undirected edges point both ways, so A clones B, B clones A, A clones B… Put `seen.put(n, copy)` before the loop. Identity-based `equals` is fine here because each original is a distinct object.',
    },
    {
      q: 'This reverse search marks the cells that can drain into the ocean it starts from. Which line is wrong?',
      code: `void dfs(int[][] h, boolean[][] ocean, int r, int c) {
    ocean[r][c] = true;
    for (int[] d : DIRS) {
        int nr = r + d[0], nc = c + d[1];
        if (nr < 0 || nc < 0 || nr >= h.length || nc >= h[0].length) continue;
        if (ocean[nr][nc] || h[nr][nc] > h[r][c]) continue;
        dfs(h, ocean, nr, nc);
    }
}`,
      options: ['`h[nr][nc] > h[r][c]`: from the ocean you must go uphill, so skip neighbours that are lower', '`ocean[r][c] = true` should come after the loop', 'The bounds check should use `<=`', '`DIRS` should include diagonals'],
      answer: 0,
      explain: 'Water flows from the neighbour down to the current cell only if the neighbour is at least as high. The skip condition should be `h[nr][nc] < h[r][c]`.',
    },
    {
      q: 'Number of Islands with recursive DFS throws `StackOverflowError` on a 3000 × 3000 all-land grid. You cannot change JVM flags. Most reliable fix?',
      options: ['Replace recursion with an explicit `ArrayDeque` stack, or use BFS', 'Make the DFS method `static`', 'Mark cells in a `boolean[][]` instead of overwriting the grid', 'Visit neighbours in a different order'],
      answer: 0,
      explain: 'An explicit stack lives on the heap, which is far larger than a thread’s call stack. The other changes leave the recursion depth at about 9 million frames.',
    },
    {
      q: 'In Clone Graph, why use a `Map<Node, Node>` instead of a plain `Set<Node>` of visited originals?',
      options: ['When you meet an already-visited node you need its copy to wire up the edge, not only the fact that you saw it', 'A `Set` cannot hold objects without `hashCode`', 'A `Map` is faster than a `Set` for lookups', 'The map keeps the nodes in insertion order'],
      answer: 0,
      explain: 'A visited set prevents infinite loops but leaves you no way to find the existing clone, so edges back to it would be lost. `HashSet` is backed by a `HashMap`, so speed is the same.',
    },
    {
      q: 'Max Area of Island: why is DFS exactly as good as BFS here?',
      options: ['You only need every cell of each island visited once; the visit order does not affect the area', 'DFS finds shorter paths between land cells', 'BFS cannot run on grids', 'DFS needs no visited marking'],
      answer: 0,
      explain: 'Area is a count, so any full traversal gives the same number. Order only matters when you need distances, which is when BFS wins.',
    },
  ],
  'ds-topo-sort': [
    {
      q: 'A build tool must compile modules so that every module comes after the modules it imports. Which technique produces that order?',
      options: ['Topological sort of the import graph', 'Dijkstra from the main module', 'Union-find over the imports', 'BFS from an arbitrary module'],
      answer: 0,
      explain: 'Dependencies form a directed graph and you need an order where every edge points forward. Union-find ignores direction; BFS from one module gives distances, not a dependency order.',
    },
    {
      q: 'You get a list of words sorted in an unknown alphabet and must return the order of its letters. Which approach?',
      options: ['Compare adjacent words to get letter edges from the first difference, then topologically sort the letters', 'Count letter frequencies and sort by count', 'Build a trie and read it in pre-order', 'Sort the words with `Comparator.naturalOrder()`'],
      answer: 0,
      explain: 'Each adjacent pair reveals at most one rule, `x` comes before `y`, which is a directed edge. Any order consistent with all the edges is a topological order.',
    },
    {
      q: 'Courses have prerequisites, and you may take any number of courses per semester once their prerequisites are done. Minimum number of semesters?',
      options: ['Kahn’s algorithm processed one layer at a time, counting layers', 'Dijkstra with each edge weighted 1', 'Union-find, counting components', 'DFS from course 0, returning the maximum depth'],
      answer: 0,
      explain: 'Each layer holds every course that just became available, which is one semester. DFS from course 0 misses courses that do not depend on it.',
    },
    {
      q: 'Kahn’s algorithm on a graph with V nodes and E edges. Time?',
      options: ['O(V + E)', 'O(V · E)', 'O(V log V)', 'O(E log E)'],
      answer: 0,
      explain: 'Computing in-degrees reads every edge once, each node is queued once, and each edge is decremented once when its source is popped.',
    },
    {
      q: 'You need the lexicographically smallest topological order, so you swap Kahn’s `ArrayDeque` for a `PriorityQueue`. New time?',
      options: ['O(V log V + E)', 'O(V + E)', 'O(E log E · V)', 'O(V²)'],
      answer: 0,
      explain: 'Each node is offered and polled once at O(log V) each. The edge decrements stay O(1) each, so they add only E.',
    },
    {
      q: 'Alien Dictionary with words containing C characters in total, over a 26-letter alphabet. Time to build the graph and sort it?',
      options: ['O(C)', 'O(C²)', 'O(C log C)', 'O(26^C)'],
      answer: 0,
      explain: 'Comparing each adjacent pair costs at most the length of the shorter word, so all comparisons together are O(C). The topological sort over at most 26 letters is constant.',
    },
    {
      q: 'Edges `0->2, 1->2, 2->3, 1->4, 4->3`. Kahn’s algorithm seeds the queue by scanning nodes 0 to 4 in order. What order does it return?',
      code: `var q = new ArrayDeque<Integer>();
for (int i = 0; i < n; i++) if (indeg[i] == 0) q.offer(i);
List<Integer> order = new ArrayList<>();
while (!q.isEmpty()) {
    int u = q.poll();
    order.add(u);
    for (int v : adj.get(u))
        if (--indeg[v] == 0) q.offer(v);
}
System.out.println(order);`,
      options: ['[0, 1, 2, 4, 3]', '[0, 1, 2, 3, 4]', '[1, 0, 2, 4, 3]', '[0, 1, 4, 2, 3]'],
      answer: 0,
      explain: 'Start with [0, 1]. Popping 0 drops in(2) to 1. Popping 1 drops in(2) and in(4) to 0, queueing 2 then 4. Popping 2 drops in(3) to 1, and popping 4 frees 3.',
    },
    {
      q: 'Edges `0->1, 1->2, 2->1, 2->3`. What does this print?',
      code: `List<List<Integer>> adj = List.of(List.of(1), List.of(2), List.of(1, 3), List.of());
int[] indeg = {0, 2, 1, 1};
var q = new ArrayDeque<Integer>();
for (int i = 0; i < 4; i++) if (indeg[i] == 0) q.offer(i);
int count = 0;
while (!q.isEmpty()) {
    int u = q.poll();
    count++;
    for (int v : adj.get(u)) if (--indeg[v] == 0) q.offer(v);
}
System.out.println(count);`,
      options: ['1', '0', '2', '4'],
      answer: 0,
      explain: 'Only node 0 starts at in-degree 0. Popping it drops in(1) to 1, not 0, because 2 still points at 1. Nodes 1 and 2 form a cycle, and 3 sits behind it.',
    },
    {
      q: 'Edges `0->1, 0->2, 1->3, 2->3`. Each node is pushed onto `stack` when it finishes. What does this print?',
      code: `static void post(int u) {
    seen[u] = true;
    for (int v : adj.get(u)) if (!seen[v]) post(v);
    stack.push(u);              // stack is an ArrayDeque
}
// main:
post(0);
var sb = new StringBuilder();
for (int x : stack) sb.append(x);   // iterates from the top
System.out.println(sb);`,
      options: ['0213', '0123', '3120', '0132'],
      answer: 0,
      explain: 'Finish order is 3, 1, 2, 0. Pushing each onto a stack and reading from the top reverses it: 0, 2, 1, 3. `3120` is the finish order itself.',
    },
    {
      q: 'This directed cycle check gives a wrong answer. Which graph exposes it?',
      code: `boolean hasCycle(List<List<Integer>> adj, int u, boolean[] seen) {
    if (seen[u]) return true;
    seen[u] = true;
    for (int v : adj.get(u))
        if (hasCycle(adj, v, seen)) return true;
    return false;
}`,
      options: ['`0->1, 0->2, 1->3, 2->3`: it reports a cycle that does not exist', '`0->1, 1->2`: it misses the end of the chain', '`0->0`: it misses the self-loop', 'A graph with a single node and no edges'],
      answer: 0,
      explain: 'Node 3 is reached once via 1 and again via 2, and the second visit looks like a cycle. You need a separate grey state for "on the current path". The self-loop is a real cycle and is reported correctly.',
    },
    {
      q: 'Course Schedule: `[a, b]` means take `b` before `a`. With `numCourses = 2` and `[[1, 0]]`, this code says the courses cannot be finished. Which line is wrong?',
      code: `for (int[] p : prereqs) {
    adj.get(p[1]).add(p[0]);
    indeg[p[1]]++;
}
var q = new ArrayDeque<Integer>();
for (int i = 0; i < n; i++) if (indeg[i] == 0) q.offer(i);`,
      options: ['`indeg[p[1]]++` should be `indeg[p[0]]++`: the edge points into `p[0]`', '`adj.get(p[1]).add(p[0])` should be `adj.get(p[0]).add(p[1])`', 'The queue should start with nodes whose in-degree is 1', 'The loop should skip the first prerequisite'],
      answer: 0,
      explain: 'The edge is `0 -> 1`, so course 1 has in-degree 1. Bumping `p[1]` gives course 0 in-degree 1 and starts the queue with course 1, whose edges never free course 0.',
    },
    {
      q: 'Alien Dictionary edge building. Which input should return `""` but gets a valid-looking order from this code plus a correct topological sort?',
      code: `for (int i = 0; i + 1 < words.length; i++) {
    String a = words[i], b = words[i + 1];
    for (int j = 0; j < Math.min(a.length(), b.length()); j++) {
        if (a.charAt(j) != b.charAt(j)) {
            addEdge(a.charAt(j), b.charAt(j));
            break;
        }
    }
}`,
      options: ['`["abc", "ab"]`', '`["ab", "abc"]`', '`["z", "x", "z"]`', '`["wrt", "wrf"]`'],
      answer: 0,
      explain: 'A word cannot come before its own prefix, but no letters differ, so no edge is added and the sort returns an order. `["z", "x", "z"]` creates a cycle that the topological sort catches.',
    },
    {
      q: 'Why does Kahn’s algorithm output fewer than `n` nodes when the graph has a cycle?',
      options: ['Every node on a cycle has an incoming edge from another cycle node, so its in-degree never reaches 0', 'The queue overflows when it meets a cycle', 'Kahn’s algorithm stops at the first back edge it sees', 'Nodes on a cycle are popped twice and removed from the output'],
      answer: 0,
      explain: 'A cycle node’s in-degree can only drop when another cycle node is popped first, and none of them can go first. Kahn’s algorithm never looks for back edges explicitly.',
    },
    {
      q: 'Why is **reverse** post-order a valid topological order?',
      options: ['A node finishes only after everything reachable from it has finished, so it ends up before all of them when reversed', 'Post-order visits nodes in increasing in-degree', 'Reversing undoes the effect of the recursion stack', 'Post-order is already topological; reversing only makes it lexicographic'],
      answer: 0,
      explain: 'For any edge `u -> v` in a DAG, `v` finishes before `u`. Reversing the finish list therefore puts `u` before `v`, for every edge.',
    },
    {
      q: 'When is the topological order of a DAG unique?',
      options: ['When Kahn’s queue never holds more than one node at a time', 'When the graph has exactly `n - 1` edges', 'When every node has out-degree at most 1', 'When the DFS and Kahn’s versions agree on one order'],
      answer: 0,
      explain: 'Two nodes in the queue at once have no edge between them, so either can go first. If the queue always has one node, the order forms a single chain through every node.',
    },
  ],
  'ds-dijkstra': [
    {
      q: 'Roads between warehouses have positive travel times. Find the fastest time from warehouse A to every other warehouse. Best fit?',
      options: ['Dijkstra from A', 'BFS from A', 'Topological sort from A', 'Union-find over the roads'],
      answer: 0,
      explain: 'Weighted, non-negative, single source: Dijkstra. BFS minimises the number of roads, not the total time.',
    },
    {
      q: 'Find the cheapest flight route from `src` to `dst` using at most k stops. Prices are positive. Which approach fits most directly?',
      options: ['Bellman-Ford limited to k + 1 rounds, copying the cost array each round', 'Plain Dijkstra with one best distance per node', 'BFS that ignores prices', 'Kruskal’s minimum spanning tree'],
      answer: 0,
      explain: 'Round i knows the cheapest cost using at most i flights. Plain Dijkstra can settle a node via a cheap route with too many stops and discard the route that fits the limit.',
    },
    {
      q: 'Swim in Rising Water: a path through a grid costs the **highest** elevation on it. Find the cheapest path from top-left to bottom-right. Which fits?',
      options: ['Dijkstra where a path’s cost is `max(cost so far, next cell)`', 'BFS counting steps', 'Topological sort of cells by height', 'DFS that always moves to the lowest neighbour first'],
      answer: 0,
      explain: 'Dijkstra works for any path cost that never decreases as the path grows, and a running max qualifies. Greedy DFS can walk into a dead end that forces a high cell later.',
    },
    {
      q: 'Dijkstra with a binary-heap `PriorityQueue` and lazy deletion, on V nodes and E edges. Time?',
      options: ['O((V + E) log V)', 'O(V · E)', 'O(V + E)', 'O(V² · E)'],
      answer: 0,
      explain: 'Up to E pushes and pops, each O(log E). Since E ≤ V², log E ≤ 2 log V, so O((V + E) log V). O(V · E) is Bellman-Ford.',
    },
    {
      q: 'Bellman-Ford for "cheapest flight with at most k stops" over E flights. Time?',
      options: ['O(k · E)', 'O(V · E)', 'O(E log V)', 'O(k · V²)'],
      answer: 0,
      explain: 'k + 1 rounds, each relaxing every flight once and copying a V-length array, so O(k · (V + E)), usually written O(k · E). Full Bellman-Ford runs V − 1 rounds instead.',
    },
    {
      q: 'With lazy deletion, how many entries can the priority queue hold at once in the worst case?',
      options: ['O(E)', 'O(V)', 'O(log V)', 'O(1)'],
      answer: 0,
      explain: 'Every successful relaxation pushes a new entry without removing the old one, and there can be one relaxation per edge. With decrease-key it would stay O(V).',
    },
    {
      q: 'Edges `0->1 (4)`, `0->2 (1)`, `2->1 (2)`, `1->3 (1)`, `2->3 (5)`. What does `dijkstra(adj, 0)` return?',
      code: `int[] dist = dijkstra(adj, 0);   // the lesson template
System.out.println(Arrays.toString(dist));`,
      options: ['[0, 3, 1, 4]', '[0, 4, 1, 5]', '[0, 3, 1, 6]', '[0, 4, 1, 6]'],
      answer: 0,
      explain: 'Node 1 is cheaper via 2 (1 + 2 = 3) than directly (4). Node 3 is then cheaper via 1 (3 + 1 = 4) than via 2 (1 + 5 = 6).',
    },
    {
      q: 'Same graph: `0->1 (4)`, `0->2 (1)`, `2->1 (2)`, `1->3 (1)`, `2->3 (5)`. How many stale entries does this skip?',
      code: `// dist starts as {0, MAX, MAX, MAX}
pq.offer(new int[]{0, 0});
int stale = 0;
while (!pq.isEmpty()) {
    int[] top = pq.poll();
    if (top[0] > dist[top[1]]) { stale++; continue; }
    for (Edge e : adj.get(top[1])) {
        int nd = top[0] + e.w();
        if (nd < dist[e.to()]) { dist[e.to()] = nd; pq.offer(new int[]{nd, e.to()}); }
    }
}
System.out.println(stale);`,
      options: ['2', '0', '1', '3'],
      answer: 0,
      explain: 'Node 1 is pushed at 4, then improved to 3. Node 3 is pushed at 6, then improved to 4. The old entries `{4, 1}` and `{6, 3}` are popped later and skipped.',
    },
    {
      q: 'Flights `0->1 $100`, `1->2 $100`, `2->0 $100`, `1->3 $600`, `2->3 $200`. With `src = 0`, `dst = 3`, `k = 1`, what does this print?',
      code: `int[] cost = new int[n];
Arrays.fill(cost, Integer.MAX_VALUE);
cost[src] = 0;
for (int round = 0; round <= k; round++) {
    int[] next = cost.clone();
    for (int[] f : flights) {
        if (cost[f[0]] == Integer.MAX_VALUE) continue;
        next[f[1]] = Math.min(next[f[1]], cost[f[0]] + f[2]);
    }
    cost = next;
}
System.out.println(cost[dst] == Integer.MAX_VALUE ? -1 : cost[dst]);`,
      options: ['700', '400', '600', '-1'],
      answer: 0,
      explain: 'One stop allows two flights: 0 → 1 → 3 costs 700. The $400 route 0 → 1 → 2 → 3 needs two stops, and copying the array each round keeps it out.',
    },
    {
      q: 'On the graph `0->1 (4)`, `0->2 (1)`, `2->1 (2)`, `1->3 (1)`, `2->3 (5)`, this version returns `[0, 4, 1, 6]`. What is the bug?',
      code: `pq.offer(new int[]{0, src}); done[src] = true;
while (!pq.isEmpty()) {
    int u = pq.poll()[1];
    for (Edge e : adj.get(u))
        if (!done[e.to()]) {
            done[e.to()] = true;
            dist[e.to()] = dist[u] + e.w();
            pq.offer(new int[]{dist[e.to()], e.to()});
        }
}`,
      options: ['It finalises a node when it is pushed; in a weighted graph the first route found is not always the cheapest', 'The heap should be ordered by node id', '`done[src]` should start as `false`', 'It should use `pq.peek()` instead of `pq.poll()`'],
      answer: 0,
      explain: 'Node 1 is locked at 4 the moment 0 is expanded, before the cheaper route through 2 is seen. A node is final only when it is popped.',
    },
    {
      q: 'Same flights as before (`k = 1`, correct answer 700). This version returns 400. Why?',
      code: `for (int round = 0; round <= k; round++)
    for (int[] f : flights) {
        if (cost[f[0]] == Integer.MAX_VALUE) continue;
        cost[f[1]] = Math.min(cost[f[1]], cost[f[0]] + f[2]);
    }`,
      options: ['It updates `cost` in place, so one round can chain several flights and break the stop limit', 'It runs one round too many', 'The `MAX_VALUE` check skips the source', '`Math.min` should be `Math.max`'],
      answer: 0,
      explain: 'In the first round, `cost[1]` becomes 100, then `cost[2]` reads it and becomes 200, all in one round. Reading from last round’s copy keeps each round to one extra flight.',
    },
    {
      q: 'This Bellman-Ford returns -2147483449 for a reachable destination. What is wrong?',
      code: `for (int round = 0; round <= k; round++) {
    int[] next = cost.clone();
    for (int[] f : flights)
        next[f[1]] = Math.min(next[f[1]], cost[f[0]] + f[2]);
    cost = next;
}`,
      options: ['Relaxing from an unreached node computes `Integer.MAX_VALUE + price`, which overflows to a negative number', 'The array should be copied after the inner loop', '`cost.clone()` makes a shallow copy that shares elements', 'Prices must be sorted before relaxing'],
      answer: 0,
      explain: 'Add `if (cost[f[0]] == Integer.MAX_VALUE) continue;` before relaxing. Cloning an `int[]` copies the values, so that is not the problem.',
    },
    {
      q: 'Why does Dijkstra require non-negative edge weights?',
      options: ['It treats a popped node as final; a negative edge found later could make that node cheaper', 'A `PriorityQueue` cannot store negative numbers', 'Negative weights always create cycles', 'The algorithm would run forever on any negative edge'],
      answer: 0,
      explain: 'The proof that the popped node is final assumes extending a path never makes it cheaper. Negative edges do not always create cycles; Bellman-Ford handles them when there is no negative cycle.',
    },
    {
      q: 'Why do Java Dijkstra solutions push duplicate entries instead of updating the existing one?',
      options: ['`PriorityQueue` has no decrease-key, and `remove(Object)` is O(n); pushing a duplicate and skipping it later is O(log n)', 'Duplicates are required for correctness', 'Updating an element in place re-sorts the heap automatically', 'It keeps the queue size at O(V)'],
      answer: 0,
      explain: 'Changing an element’s priority in place breaks the heap invariant, because the heap does not re-sort itself. Lazy deletion grows the queue to O(E), not O(V).',
    },
    {
      q: 'Why does plain Dijkstra, with one best distance per node, fail for "cheapest flight with at most k stops"?',
      options: ['The cheapest way to reach a city may use too many stops, and keeping only that one discards a pricier route with fewer stops', 'Flight prices can be zero', 'Dijkstra cannot handle directed edges', 'The heap would need to be a max-heap'],
      answer: 0,
      explain: 'The real state is `(city, stops used)`. Bellman-Ford with k + 1 rounds tracks that directly, and Dijkstra over `(city, stops)` pairs also works.',
    },
  ],
  'ds-union-find': [
    {
      q: 'Network links arrive one at a time. After each one, report how many separate groups of machines exist. Best fit?',
      options: ['Union-find, decrementing a component counter on each successful union', 'A full DFS after every new link', 'Topological sort after every new link', 'Dijkstra from machine 0'],
      answer: 0,
      explain: 'Each link is one near-constant `union`. Re-running DFS after every link is correct but costs O(V + E) each time.',
    },
    {
      q: 'An undirected graph that started as a tree had one extra edge added. Return the edge that, if removed, leaves a tree. Which technique fits most naturally?',
      options: ['Union-find: the first edge whose two ends are already connected', 'Topological sort', 'Dijkstra from node 1', 'Binary search on the edge list'],
      answer: 0,
      explain: 'Adding edges one by one, the extra edge is the one that closes a cycle, which is exactly when `union` returns `false`. Topological sort needs a directed graph.',
    },
    {
      q: 'Given equations like `a == b` and `b != c`, decide whether all of them can hold at once. Best fit?',
      options: ['Union all `==` pairs, then check that no `!=` pair shares a root', 'Topological sort of the variables', 'Dijkstra between each `!=` pair', 'Sliding window over the equations'],
      answer: 0,
      explain: 'Equality is an equivalence relation, so the `==` equations form groups. A `!=` inside one group is a contradiction.',
    },
    {
      q: 'Union-find with **both** path compression and union by size. Amortised cost per operation?',
      options: ['O(α(n)), where α is the inverse Ackermann function', 'O(log n)', 'O(1) exactly, in the worst case', 'O(√n)'],
      answer: 0,
      explain: 'α(n) is below 5 for any realistic n, so it behaves like a constant, but it is amortised, not a worst-case O(1). O(log n) is what union by size alone guarantees.',
    },
    {
      q: 'Union-find with **neither** optimisation: `union` links `parent[find(a)] = find(b)` and `find` walks without compressing. Worst case for one `find`?',
      options: ['O(n)', 'O(log n)', 'O(α(n))', 'O(1)'],
      answer: 0,
      explain: 'A bad sequence of unions builds a chain of length n, and `find` on its bottom node walks all of it.',
    },
    {
      q: 'Counting connected components of a graph with V nodes and E edges using union-find with both optimisations. Total time?',
      options: ['O(V + E · α(V))', 'O(V · E)', 'O(E log E)', 'O(V²)'],
      answer: 0,
      explain: 'O(V) to initialise the arrays, then one near-constant union per edge. O(E log E) would be the cost if you sorted the edges first, as Kruskal does.',
    },
    {
      q: 'With the lesson’s `DSU` class, what does this print?',
      code: `var d = new DSU(6);
d.union(0, 1);
d.union(1, 2);
d.union(3, 4);
d.union(2, 0);
System.out.println(d.components());`,
      options: ['3', '2', '4', '6'],
      answer: 0,
      explain: 'The groups are {0, 1, 2}, {3, 4} and {5}. `union(2, 0)` finds both in the same group, returns `false` and leaves the counter alone.',
    },
    {
      q: 'What does this print?',
      code: `static int[] parent = {0, 0, 1, 2};   // chain: 3 -> 2 -> 1 -> 0

static int find(int x) {
    if (parent[x] != x) parent[x] = find(parent[x]);
    return parent[x];
}
// main:
find(3);
System.out.println(Arrays.toString(parent));`,
      options: ['[0, 0, 0, 0]', '[0, 0, 1, 2]', '[0, 0, 1, 0]', '[3, 3, 3, 3]'],
      answer: 0,
      explain: 'Path compression rewires every node on the path from 3 to the root, so 3, 2 and 1 all point straight at 0. `[0, 0, 1, 0]` would rewire only the starting node.',
    },
    {
      q: 'Redundant Connection with the lesson’s code. What does it return for these edges?',
      code: `int[][] edges = {{1, 2}, {2, 3}, {3, 4}, {1, 4}, {1, 5}};
System.out.println(Arrays.toString(findRedundantConnection(edges)));`,
      options: ['[1, 4]', '[1, 5]', '[3, 4]', '[2, 3]'],
      answer: 0,
      explain: 'After 1-2, 2-3 and 3-4, nodes 1 and 4 are already joined, so `union(1, 4)` fails. Edge 1-5 brings in a new node and is fine.',
    },
    {
      q: 'After `union(0, 1); union(0, 2);` this code says 1 and 2 are not connected. What is the bug?',
      code: `int[] parent = {0, 1, 2};

int find(int x) {
    return parent[x] == x ? x : (parent[x] = find(parent[x]));
}

void union(int a, int b) {
    parent[a] = b;
}`,
      options: ['`union` overwrites `a`’s own link instead of linking `find(a)` to `find(b)`, so the second call drops 0’s link to 1', '`find` should not reassign `parent[x]`', 'The parent array should start filled with -1', '`union` should set `parent[b] = a`'],
      answer: 0,
      explain: 'After the first call `parent[0] = 1`; the second sets `parent[0] = 2`, so node 1 is cut off. Setting `parent[b] = a` has the same flaw in reverse.',
    },
    {
      q: 'Which line is wrong in this `find`?',
      code: `int find(int x) {
    if (parent[x] != x)
        parent[x] = find(parent[x]);
    return x;
}`,
      options: ['`return x;` should be `return parent[x];`', '`parent[x] != x` should be `parent[x] == x`', '`parent[x] = find(parent[x])` should be `parent[x] = x`', 'The method needs a `while` loop instead of recursion'],
      answer: 0,
      explain: 'It returns the node it was given rather than the root, so two nodes in the same group never compare equal. It also breaks the compression, since each recursive call returns a non-root.',
    },
    {
      q: 'Nodes 0, 1 and 2 are in one group (`parent = {0, 0, 1}`), but this check says 0 and 2 are not connected. Why?',
      code: `int[] parent = {0, 0, 1};   // 2 -> 1 -> 0
boolean connected = parent[0] == parent[2];
System.out.println(connected);   // false`,
      options: ['It compares direct parents; nodes can share a root without sharing a parent, so compare `find(0) == find(2)`', 'Arrays cannot be compared with `==`', 'The parent array is not a valid union-find state', 'Node 0 must be its own parent only after compression'],
      answer: 0,
      explain: '`parent[0]` is 0 and `parent[2]` is 1, but both lead to root 0. Only roots identify a group.',
    },
    {
      q: 'Why does `union` return a `boolean`?',
      options: ['`false` tells the caller both items were already connected, which signals a cycle or an unchanged component count', 'Java requires a return value on any method that changes an array', 'It reports whether path compression ran', 'It reports which root became the new parent'],
      answer: 0,
      explain: 'Redundant Connection, Graph Valid Tree and Kruskal all depend on knowing whether an edge joined two groups or closed a cycle.',
    },
    {
      q: 'A system removes links between machines as well as adding them, and needs connectivity answers between changes. Why is a plain union-find a poor fit?',
      options: ['Union-find can merge groups but cannot split them when an edge is removed', 'Union-find cannot represent more than one group', 'Union-find needs the edges sorted by weight', 'Union-find only works on directed graphs'],
      answer: 0,
      explain: 'Once two trees are linked there is no record of which edge joined them. Offline, you can process the operations in reverse so removals become unions.',
    },
    {
      q: 'For Redundant Connection, why prefer union-find over running a DFS to check for a path before adding each edge?',
      options: ['Each union-find check is near-constant, while a DFS per edge is O(V + E), giving O(E · (V + E)) overall', 'DFS cannot detect cycles in undirected graphs', 'Union-find also returns the cycle’s full path', 'DFS needs the edges sorted first'],
      answer: 0,
      explain: 'Edges arrive in order and you need an answer after each, which is the incremental case union-find is built for. DFS can detect undirected cycles but redoes its work for every edge.',
    },
  ],
  'ds-mst': [
    {
      q: 'Lay fibre between 50 towns so every town is connected and the total cable length is minimal. Which technique?',
      options: ['Minimum spanning tree (Kruskal or Prim)', 'Dijkstra from the largest town', 'Topological sort of the towns', 'BFS from any town'],
      answer: 0,
      explain: 'Connect everything at least total cost, with no source or target: that is an MST. Dijkstra minimises the path from one source to each town, which is a different objective.',
    },
    {
      q: 'Find the cheapest driving route from the warehouse to one particular store. Which technique?',
      options: ['Dijkstra from the warehouse', 'Kruskal’s MST, then follow the tree to the store', 'Prim’s MST starting at the warehouse', 'Union-find over the roads'],
      answer: 0,
      explain: 'That is a single-pair shortest path. The path between two nodes inside an MST can be longer than their shortest path, because the MST minimises the total, not any one route.',
    },
    {
      q: 'Some cables between offices are already laid and cost nothing. Connect the remaining offices at minimum extra cost. Best approach?',
      options: ['Union the existing cables first, then run Kruskal on the candidate cables', 'Run Dijkstra from each office that has a cable', 'Topologically sort the offices by cable count', 'Run Prim from an office with no cable and ignore the existing ones'],
      answer: 0,
      explain: 'Pre-joining the free edges in the union-find makes Kruskal skip anything that would duplicate them. Ignoring them would pay for connections you already have.',
    },
    {
      q: 'Kruskal’s algorithm on V nodes and E edges. Time?',
      options: ['O(E log E)', 'O(V + E)', 'O(V²)', 'O(V · E)'],
      answer: 0,
      explain: 'Sorting the edges dominates. The union-find work afterwards is O(E · α(V)), effectively linear.',
    },
    {
      q: 'Prim’s algorithm with a binary heap (lazy version) on V nodes and E edges. Time?',
      options: ['O(E log V)', 'O(V²)', 'O(V + E)', 'O(E · V)'],
      answer: 0,
      explain: 'Each edge can push one heap entry, and each push or pop is O(log E) = O(log V). O(V²) is the array version.',
    },
    {
      q: 'Min Cost to Connect All Points with n points, where every pair can be connected. Which is the best bound you can get?',
      options: ['O(n²) with array-based Prim', 'O(n log n) with Kruskal', 'O(n) with BFS', 'O(n³) with array-based Prim'],
      answer: 0,
      explain: 'There are about n²/2 edges. Array Prim does n rounds of O(n) work without building them. Kruskal must sort all n² edges, which is O(n² log n), not O(n log n).',
    },
    {
      q: 'What does `kruskal(4, edges)` from the lesson return?',
      code: `int[][] edges = {
    {0, 1, 1}, {1, 2, 2}, {0, 2, 3}, {2, 3, 4}, {1, 3, 5}
};
System.out.println(kruskal(4, edges));`,
      options: ['7', '10', '6', '15'],
      answer: 0,
      explain: 'Take 0-1 (1) and 1-2 (2), skip 0-2 because 0 and 2 are already joined, then take 2-3 (4): 1 + 2 + 4 = 7. 6 would include the rejected 0-2 edge in place of 2-3, leaving node 3 unconnected.',
    },
    {
      q: 'Same edges. Which edge does this print?',
      code: `int[][] edges = {
    {0, 1, 1}, {1, 2, 2}, {0, 2, 3}, {2, 3, 4}, {1, 3, 5}
};
Arrays.sort(edges, Comparator.comparingInt(e -> e[2]));
var dsu = new DSU(4);
for (int[] e : edges)
    if (!dsu.union(e[0], e[1])) { System.out.println(e[0] + "-" + e[1]); break; }`,
      options: ['0-2', '1-3', '2-3', '1-2'],
      answer: 0,
      explain: '0-1 and 1-2 succeed. When 0-2 arrives, 0 and 2 already share a root, so `union` returns `false` and the loop prints it.',
    },
    {
      q: 'What does `minCostConnectPoints` from the lesson return? (cost = Manhattan distance)',
      code: `int[][] points = {{0, 0}, {2, 2}, {3, 10}};
System.out.println(minCostConnectPoints(points));`,
      options: ['13', '17', '22', '9'],
      answer: 0,
      explain: 'From (0,0), the closest point is (2,2) at 4. Then (3,10) is 9 from (2,2) but 13 from (0,0), so it joins for 9. Total 4 + 9 = 13.',
    },
    {
      q: 'This Kruskal returns 12 on the earlier example, where the MST weighs 7. Which line is wrong?',
      code: `Arrays.sort(edges, (a, b) -> b[2] - a[2]);
var dsu = new DSU(n);
int total = 0;
for (int[] e : edges)
    if (dsu.union(e[0], e[1])) total += e[2];
return total;`,
      options: ['The comparator sorts heaviest first, so it builds a maximum spanning tree', '`dsu.union` should be called only when it returns `false`', '`total` should start at `Integer.MAX_VALUE`', 'The loop should stop after `n` edges'],
      answer: 0,
      explain: 'Kruskal must take the cheapest safe edge each time. With descending order it takes 1-3 (5), 2-3 (4) and 0-2 (3) for 12. Use `Comparator.comparingInt(e -> e[2])`.',
    },
    {
      q: 'This lazy Prim returns 19 on a graph whose MST weighs 7. What is missing?',
      code: `pq.offer(new int[]{0, 0});              // {cost, node}
while (!pq.isEmpty()) {
    int[] top = pq.poll();
    int u = top[1];
    inTree[u] = true;
    total += top[0];
    for (int[] e : adj.get(u))
        if (!inTree[e[0]]) pq.offer(new int[]{e[1], e[0]});
}`,
      options: ['`if (inTree[u]) continue;` after polling, so stale entries for nodes already in the tree are skipped', 'The heap should be ordered by node id', '`inTree[u] = true` should be set before the first offer', 'The loop should run exactly `n` times regardless of the heap'],
      answer: 0,
      explain: 'A node can be in the heap several times via different edges. Without the check, every later copy adds its cost again.',
    },
    {
      q: 'Which input makes this Kruskal return a wrong answer instead of signalling failure?',
      code: `Arrays.sort(edges, Comparator.comparingInt(e -> e[2]));
var dsu = new DSU(n);
int total = 0;
for (int[] e : edges)
    if (dsu.union(e[0], e[1])) total += e[2];
return total;`,
      options: ['A disconnected graph: it returns the weight of a forest', 'A graph where all weights are equal', 'A graph with a single node and no edges', 'A graph with two parallel edges between the same pair'],
      answer: 0,
      explain: 'With two separate components, no spanning tree exists, but the code still sums what it found. Count the edges used and return -1 unless it is n − 1. Equal weights and parallel edges are handled correctly.',
    },
    {
      q: 'Why is it safe for Kruskal to take the cheapest edge that does not form a cycle?',
      options: ['The cut property: the cheapest edge crossing any split of the nodes belongs to some MST', 'Cheaper edges always lie on shortest paths', 'Sorting edges removes all cycles from the graph', 'Union-find guarantees every edge it accepts is in every MST'],
      answer: 0,
      explain: 'An accepted edge joins two components, which defines a split, and it is the cheapest edge crossing it. With equal weights there can be several MSTs, so not every accepted edge is in all of them.',
    },
    {
      q: 'When should you prefer Prim with a plain array over Kruskal?',
      options: ['When the graph is dense, with E close to V², because O(V²) beats O(E log E)', 'When the graph has very few edges', 'When the edges are already given as a sorted list', 'When the graph is directed'],
      answer: 0,
      explain: 'On a dense graph, sorting about V² edges costs O(V² log V), while the array version never builds the edge list. For sparse graphs or a given edge list, Kruskal is simpler and as fast.',
    },
    {
      q: 'Nodes A, B, C with edges A-B (2), B-C (2), A-C (3). Why is the MST different from the shortest-path tree from A?',
      options: ['The MST takes A-B and B-C (total 4) so A reaches C at cost 4, while the shortest path from A to C is the direct edge at 3', 'They are always the same tree', 'The MST would include all three edges', 'The shortest-path tree from A cannot include A-B'],
      answer: 0,
      explain: 'The MST minimises total weight (4 instead of 5), not the distance from any one node. The shortest-path tree from A uses A-B and A-C, total 5.',
    },
  ],
}
