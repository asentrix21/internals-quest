## The idea

Union-find (also called a disjoint set union, or DSU) tracks which items belong to the same group while groups keep merging. It answers two questions fast:

- `find(x)`: which group is `x` in? It returns the group's representative, called the **root**.
- `union(a, b)`: merge the groups of `a` and `b`.

Each group is a tree stored in a `parent` array. A root is its own parent. To find a root, follow parent links upwards.

```text
parent = [0, 0, 1, 2, 4]      0 <- 1 <- 2 <- 3     4
                              root 0                root 4
find(3) walks 3 -> 2 -> 1 -> 0
after path compression: parent = [0, 0, 0, 0, 4]
```

Two tricks keep the trees flat:

- **Path compression**: after `find` reaches the root, point every node on the way straight at it. Later finds take one hop.
- **Union by size (or rank)**: hang the smaller tree under the bigger one. Without compression, this alone keeps depth at O(log n).

Together they make each operation O(α(n)) amortised. α is the inverse Ackermann function, and it stays below 5 for any input that fits in the universe. Call it constant.

## Spot it in a problem

- "Are these two items connected?" asked many times while connections keep arriving.
- "Count the groups / components / provinces" in an undirected graph.
- "Find the edge that creates a cycle" (Redundant Connection).
- "Is this graph a valid tree?": exactly `n - 1` edges and no union returns `false`.
- Equivalence classes: merge accounts sharing an email, variables in `a == b` equations.
- Kruskal's minimum spanning tree (next level) uses it to reject edges that would form a cycle.

## The template

```java
class DSU {
    private final int[] parent, size;
    private int components;

    DSU(int n) {
        parent = new int[n];
        size = new int[n];
        components = n;
        for (int i = 0; i < n; i++) { parent[i] = i; size[i] = 1; }  // everyone alone
    }

    int find(int x) {
        if (parent[x] != x) parent[x] = find(parent[x]);   // path compression
        return parent[x];
    }

    boolean union(int a, int b) {
        int ra = find(a), rb = find(b);
        if (ra == rb) return false;                        // already connected
        if (size[ra] < size[rb]) { int t = ra; ra = rb; rb = t; }
        parent[rb] = ra;                                   // small tree under big
        size[ra] += size[rb];
        components--;
        return true;
    }

    boolean connected(int a, int b) { return find(a) == find(b); }
    int components() { return components; }
}
```

`union` returns a `boolean`. `false` means both items were already in one group, so the edge you just tried would close a cycle. Many problems need exactly that signal.

## Worked example

**Redundant Connection.** A tree with nodes `1..n` had one extra edge added. Given the `n` edges in order, return the edge that can be removed to leave a tree. If several qualify, return the last one in the input.

Reasoning:

1. A tree on `n` nodes has `n - 1` edges and no cycle. The extra edge is the one that closes a cycle.
2. Add the edges one at a time. Before an edge joins `u` and `v`, check whether they are already connected.
3. If they are, this edge is redundant. `union` tells you that by returning `false`.
4. The cycle only becomes complete when its last edge is added, so the first edge that fails is also the last cycle edge in the input. That matches what the problem asks for.

```java
static int[] findRedundantConnection(int[][] edges) {
    int n = edges.length;                    // nodes are 1..n
    var dsu = new DSU(n + 1);
    for (int[] e : edges)
        if (!dsu.union(e[0], e[1])) return e;  // both ends already joined
    return new int[0];
}
```

**Number of Provinces** uses the same class: union every pair `i, j` with `isConnected[i][j] == 1`, then return `dsu.components()`.

## Complexity

| Operation | Time | Why |
|---|---|---|
| `find` / `union`, both tricks | O(α(n)) amortised | compression flattens paths; size keeps trees shallow |
| Union by size only | O(log n) | a node's depth grows only when its tree at least doubles |
| No tricks | O(n) | unions can build a chain |
| Redundant Connection | O(n · α(n)) time, O(n) space | one union per edge, two arrays of size n + 1 |
| Components of a graph | O(V + E · α(V)) | init V sets, one union per edge |

## Common mistakes

- **Linking the nodes instead of the roots.** `parent[a] = b` throws away `a`'s old link and can split a group. Always link `find(a)` to `find(b)`.
- **Returning `x` from `find`.** `find` must return the root. `return x` makes every node look like its own group.
- **Comparing `parent[a] == parent[b]`.** Two nodes can share a root without sharing a direct parent. Compare `find(a) == find(b)`.
- **Off-by-one on 1-based nodes.** Redundant Connection numbers nodes from 1, so allocate `n + 1`.
- **Expecting deletions.** DSU only merges. If edges get removed, process the operations in reverse (deletions become unions) or use a different structure.

## Interview tips

- Write the class first, then the problem logic. The class is about 20 lines and interviewers expect it from memory.
- Say what `union` returning `false` means: "these two were already connected, so this edge forms a cycle."
- Compare with DFS: for a fixed graph, a DFS counts components in O(V + E) too. DSU wins when edges arrive one by one and you need answers in between, because a DFS would have to start over.
- If asked about recursion in `find`: with union by size the depth is O(log n) before compression, so the recursion is shallow. An iterative path-halving loop is fine too.

## Practise it

Find them in the Problems tab, easiest first:

- **Number of Connected Components in an Undirected Graph**: union every edge, return the component count.
- **Redundant Connection**: return the first edge whose `union` fails.
- **Graph Valid Tree**: `n - 1` edges and no failed union.

**Number of Provinces** (LeetCode 547) is not in the list but is a good warm-up: the input is an adjacency matrix instead of an edge list.
