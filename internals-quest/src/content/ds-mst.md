## The idea

A **minimum spanning tree** (MST) of a connected, undirected, weighted graph is a set of edges that connects every node, has no cycle, and has the smallest possible total weight. A tree on `n` nodes always has exactly `n - 1` edges.

Think of laying network cable between offices. You need every office connected, you never need a loop, and you want the least cable.

Both classic algorithms are greedy, and both rely on the **cut property**: split the nodes into any two sides; the cheapest edge crossing the split belongs to some MST. So picking the cheapest safe edge is never a mistake.

- **Kruskal**: sort all edges by weight. Walk through them, cheapest first, and keep an edge only if it joins two different components. Union-find tells you that in near-constant time.
- **Prim**: grow one tree from a start node. Repeatedly add the cheapest edge from the tree to a node outside it. A heap, or a plain array for dense graphs, finds that edge.

```text
edges sorted: 0-1 (1), 1-2 (2), 0-2 (3), 2-3 (4), 1-3 (5)

Kruskal: take 0-1   take 1-2   skip 0-2 (0 and 2 already joined)
         take 2-3   -> 3 edges for 4 nodes, stop. total = 1 + 2 + 4 = 7
```

An MST is not a shortest-path tree. The MST minimises the **total** weight of all edges. The path it gives between two particular nodes can be longer than the shortest path between them.

## Spot it in a problem

- "Connect all the points / cities / houses at minimum total cost."
- "Minimum cost so that every node is reachable", with no single source or target.
- The graph is undirected and the cost is a sum over chosen edges.
- Some connections already exist for free: union them first, then run Kruskal on the rest.
- "Cheapest path from A to B" is **not** an MST problem. That is Dijkstra.

## The template

```java
// Kruskal. edges[i] = {u, v, w}. Returns the MST weight, or -1 if the graph is disconnected.
// Uses the DSU class from the union-find level: union returns false if already joined.
static int kruskal(int n, int[][] edges) {
    Arrays.sort(edges, Comparator.comparingInt(e -> e[2]));   // cheapest first
    var dsu = new DSU(n);
    int total = 0, used = 0;
    for (int[] e : edges) {
        if (!dsu.union(e[0], e[1])) continue;   // would close a cycle
        total += e[2];
        if (++used == n - 1) break;             // a tree has n - 1 edges
    }
    return used == n - 1 ? total : -1;
}
```

Prim with a heap, for an adjacency list `adj.get(u)` of `{v, w}` pairs:

```java
static int primHeap(int n, List<List<int[]>> adj) {
    boolean[] inTree = new boolean[n];
    var pq = new PriorityQueue<int[]>(Comparator.comparingInt(a -> a[0]));
    pq.offer(new int[]{0, 0});                       // {cost, node}
    int total = 0, added = 0;
    while (!pq.isEmpty() && added < n) {
        int[] top = pq.poll();
        int u = top[1];
        if (inTree[u]) continue;                      // stale: already joined
        inTree[u] = true;
        total += top[0];
        added++;
        for (int[] e : adj.get(u))
            if (!inTree[e[0]]) pq.offer(new int[]{e[1], e[0]});
    }
    return added == n ? total : -1;
}
```

## Worked example

**Min Cost to Connect All Points.** Given `n` points on a plane, the cost to connect two points is their Manhattan distance `|x1 - x2| + |y1 - y2|`. Return the minimum cost to connect them all.

Reasoning:

1. Every pair of points can be connected, so this is a **complete graph** with about `n² / 2` edges.
2. Kruskal would build and sort all of them: O(n² log n) time and O(n²) memory.
3. Prim with a plain array avoids building any edges. Keep `best[i]`, the cheapest known edge from the tree to point `i`.
4. Each round, scan for the outside point with the smallest `best`, add it, and update `best` for every other outside point. That is `n` rounds of O(n) work: O(n²).

```java
static int minCostConnectPoints(int[][] points) {
    int n = points.length;
    int[] best = new int[n];                 // cheapest edge from the tree to i
    Arrays.fill(best, Integer.MAX_VALUE);
    boolean[] inTree = new boolean[n];
    best[0] = 0;
    int total = 0;
    for (int round = 0; round < n; round++) {
        int u = -1;
        for (int i = 0; i < n; i++)          // pick the closest outside point
            if (!inTree[i] && (u == -1 || best[i] < best[u])) u = i;
        inTree[u] = true;
        total += best[u];
        for (int v = 0; v < n; v++) {        // u is in: update everyone else
            if (inTree[v]) continue;
            int d = Math.abs(points[u][0] - points[v][0]) + Math.abs(points[u][1] - points[v][1]);
            if (d < best[v]) best[v] = d;
        }
    }
    return total;
}
```

## Complexity

| Algorithm | Time | Space | Best for |
|---|---|---|---|
| Kruskal | O(E log E) | O(V + E) | sparse graphs, or when you are handed an edge list |
| Prim, binary heap | O(E log V) | O(V + E) | sparse to medium graphs given as adjacency lists |
| Prim, array | O(V²) | O(V) | dense graphs, where E is close to V² |
| Min Cost to Connect All Points | O(n²) | O(n) | complete graph, so the array version wins |

Sorting dominates Kruskal. In Prim's array version, each of the V rounds scans all V nodes.

## Common mistakes

- **Sorting the wrong way.** A comparator like `(a, b) -> b[2] - a[2]` puts the heaviest edges first and builds a maximum spanning tree.
- **Lazy Prim without the stale check.** A node can sit in the heap several times. Without `if (inTree[u]) continue;`, you add its cost more than once.
- **Not checking connectivity.** On a disconnected graph Kruskal quietly returns the weight of a forest. Check that `used == n - 1`.
- **Building all n² edges for a point set and running out of memory.** For a complete graph, use the array version of Prim.
- **Running MST on a directed graph.** Kruskal and Prim assume undirected edges.

## Interview tips

- Start with "This is an MST: connect everything, minimum total, no source or target."
- Choose out loud: "The graph is complete, so I'll use O(n²) Prim and skip building n² edges." For an edge list, Kruskal is the shorter code.
- Justify the greedy step with the cut property if asked why taking the cheapest edge is safe.
- Expect "what if some edges are already built?": union those first at zero cost, then run Kruskal on the rest.
- Know that the MST is unique when all edge weights are distinct.

## Practise it

Find them in the Problems tab:

- **Min Cost to Connect All Points**: complete graph, Prim with an array in O(n²).

The list has only one MST problem, so add these well-known LeetCode problems:

- **Connecting Cities With Minimum Cost** (1135, Premium): Kruskal on an edge list, return `-1` if disconnected.
- **Optimize Water Distribution in a Village** (1168, Premium): add a virtual node 0 whose edges are the well costs, then run Kruskal.
- **Find Critical and Pseudo-Critical Edges in Minimum Spanning Tree** (1489): rerun Kruskal with each edge forced in or left out.
