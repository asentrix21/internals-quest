## The idea

A topological order lists the nodes of a **directed** graph so that every edge points forward: if `a -> b`, then `a` comes before `b`. Think of a Gradle build or a Rails migration chain. You cannot compile a module before the modules it depends on.

An order like that exists only when the graph has **no cycle**. If `a` needs `b` and `b` needs `a`, nobody can go first. So every topological sort algorithm is also a cycle detector.

**Kahn's algorithm** works by peeling off nodes with nothing pointing into them:

```text
edges: 0->2, 1->2, 2->3, 1->4, 4->3

in-degree:  0:0  1:0  2:2  3:2  4:1
queue [0, 1]       take 0 -> in(2)=1
queue [1]          take 1 -> in(2)=0, in(4)=0
queue [2, 4]       take 2 -> in(3)=1
queue [4]          take 4 -> in(3)=0
queue [3]          take 3
order: 0 1 2 4 3
```

Nodes on a cycle never reach in-degree 0, so they never enter the queue. If the output has fewer than `n` nodes, there is a cycle.

The DFS alternative records each node when it **finishes** (after all its descendants). Reversing that finish order gives a topological order. For cycle detection it needs three colours: white (unseen), grey (on the current path), black (done). Reaching a grey node means you found a back edge, which is a cycle.

## Spot it in a problem

- "Prerequisites", "dependencies", "must happen before", "build order".
- "Can all tasks be finished?" That is cycle detection on a directed graph.
- "Return any valid order" or "return the order, or empty if impossible".
- "Minimum number of semesters / rounds" when each round can take everything ready: Kahn's algorithm, layer by layer.
- An ordering hidden in sorted data, like the alien dictionary: compare adjacent words to learn which letter comes first.

## The template

```java
// Kahn's algorithm. Returns a topological order, or an empty list if there is a cycle.
static List<Integer> topoSort(int n, int[][] edges) {    // edge = {from, to}
    List<List<Integer>> adj = new ArrayList<>();
    for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
    int[] indeg = new int[n];
    for (int[] e : edges) {
        adj.get(e[0]).add(e[1]);
        indeg[e[1]]++;                     // count arrows pointing in
    }
    var q = new ArrayDeque<Integer>();
    for (int i = 0; i < n; i++) if (indeg[i] == 0) q.offer(i);
    List<Integer> order = new ArrayList<>();
    while (!q.isEmpty()) {
        int u = q.poll();
        order.add(u);
        for (int v : adj.get(u))
            if (--indeg[v] == 0) q.offer(v);   // last prerequisite done
    }
    return order.size() == n ? order : List.of();
}
```

## Worked example

**Course Schedule II.** There are `numCourses` courses. `prerequisites[i] = [a, b]` means you must take `b` before `a`. Return an order that finishes every course, or an empty array if none exists.

Reasoning:

1. Courses are nodes. `[a, b]` is the edge `b -> a`, because `b` comes first. Getting this direction wrong is the most common bug.
2. A course with in-degree 0 has no prerequisites left, so it can be taken now.
3. Taking a course removes its outgoing edges. Any course whose in-degree drops to 0 becomes available.
4. If you take all `numCourses`, return the order. If you get stuck early, the rest are on a cycle.

```java
static int[] findOrder(int numCourses, int[][] prerequisites) {
    List<List<Integer>> adj = new ArrayList<>();
    for (int i = 0; i < numCourses; i++) adj.add(new ArrayList<>());
    int[] indeg = new int[numCourses];
    for (int[] p : prerequisites) {        // p = [course, prereq]: prereq -> course
        adj.get(p[1]).add(p[0]);
        indeg[p[0]]++;
    }
    var q = new ArrayDeque<Integer>();
    for (int i = 0; i < numCourses; i++) if (indeg[i] == 0) q.offer(i);
    int[] order = new int[numCourses];
    int taken = 0;
    while (!q.isEmpty()) {
        int u = q.poll();
        order[taken++] = u;
        for (int v : adj.get(u))
            if (--indeg[v] == 0) q.offer(v);
    }
    return taken == numCourses ? order : new int[0];
}
```

**Course Schedule** (the yes/no version) is the same code returning `taken == numCourses`.

**Alien Dictionary** builds the graph first. For each pair of adjacent words, find the first position where they differ: that gives one edge, `a.charAt(j) -> b.charAt(j)`. Then run Kahn's algorithm over the letters. One trap: if a longer word comes before its own prefix (`"abc"` before `"ab"`), the input is invalid, and you must return `""`.

## Complexity

| Case | Time | Space | Why |
|---|---|---|---|
| Kahn's algorithm | O(V + E) | O(V + E) | each node is queued once, each edge decrements once |
| Course Schedule II | O(V + E) | O(V + E) | V courses, E prerequisite pairs |
| Three-colour DFS | O(V + E) | O(V + E) | the adjacency list plus up to V recursion frames |
| Alien Dictionary | O(C) | O(1) extra for 26 letters | C is the total number of characters; each adjacent pair is compared once |

## Common mistakes

- **Reversing the edge.** For `[a, b]` = "b before a", the edge is `b -> a` and `indeg[a]++`. Bumping `indeg[b]` makes even `[[1, 0]]` look impossible.
- **A boolean `visited` for directed cycle detection.** In a diamond (`0->1`, `0->2`, `1->3`, `2->3`) node 3 is reached twice without any cycle. You need the grey state for "on the current path".
- **Forgetting nodes with no edges.** Isolated courses still belong in the order. Seed the queue by scanning all `n` nodes, not only those that appear in edges.
- **Skipping the final count check.** Without `order.size() == n`, a graph with a cycle returns a partial order that looks valid.
- **Alien Dictionary: missing the prefix case.** `["abc", "ab"]` yields no edges at all, so the topo sort happily returns an order. Check for it explicitly.

## Interview tips

- Name the edge direction out loud before writing any code. Draw one pair.
- Offer both algorithms. Kahn's is iterative (no stack-depth risk) and detects cycles with a count. DFS is shorter if you already have a recursive traversal.
- If asked for the **lexicographically smallest** order, swap the `ArrayDeque` for a `PriorityQueue`. That costs O(V log V + E).
- If asked whether the order is unique: it is exactly when the queue never holds more than one node at a time.

The DFS version, for when the interviewer asks:

```java
static final int WHITE = 0, GREY = 1, BLACK = 2;

static boolean hasCycle(List<List<Integer>> adj, int u, int[] color) {
    color[u] = GREY;                          // on the current path
    for (int v : adj.get(u)) {
        if (color[v] == GREY) return true;    // back edge: cycle
        if (color[v] == WHITE && hasCycle(adj, v, color)) return true;
    }
    color[u] = BLACK;                         // fully explored
    return false;
}
```

## Practise it

Find them in the Problems tab, easiest first:

- **Course Schedule**: Kahn's algorithm, answer is `taken == numCourses`.
- **Course Schedule II**: same, but return the order.
- **Alien Dictionary**: build letter edges from adjacent words, watch for the prefix case, then topo sort.
