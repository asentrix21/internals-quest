## The idea

BFS finds shortest paths when every edge costs 1. When edges have different **non-negative** weights, Dijkstra's algorithm takes over. It keeps a min-heap of `(distance, node)` and always expands the closest node it has not finished yet.

Why that works: when the closest unfinished node `u` comes off the heap, no other route can reach it more cheaply. Any other route must pass through some node that is at least as far away, and edges can only add cost. So `u`'s distance is final.

```text
0 --4--> 1 --1--> 3
 \       ^       ^
  1      2       5
   \     |      /
    `--> 2 ----'

pop (0,0): dist[1]=4, dist[2]=1
pop (1,2): dist[1]=3 (via 2), dist[3]=6
pop (3,1): dist[3]=4 (via 1)
pop (4,1): stale, skip       pop (4,3): final
pop (6,3): stale, skip       answer: [0, 3, 1, 4]
```

Java's `PriorityQueue` has no "decrease key". When you find a shorter route to a node, push a **new** entry and leave the old one in the heap. When an old entry comes out later, its distance is bigger than `dist[node]`, so you skip it. This is **lazy deletion**.

## Spot it in a problem

- "Shortest / cheapest / fastest path" with **weights**, all of them `>= 0`.
- "Time for a signal to reach every node": run Dijkstra from the source and take the largest distance.
- The path cost is not a sum but a **maximum** along the path (Swim in Rising Water, minimum-effort paths). Dijkstra still works if the cost never decreases as the path grows.
- "At most k stops / edges": plain Dijkstra breaks, because a cheaper path with more stops can hide a valid one. Use Bellman-Ford limited to `k + 1` rounds.
- All weights equal? Use BFS instead. It is simpler and O(V + E).

## The template

```java
record Edge(int to, int w) {}

static int[] dijkstra(List<List<Edge>> adj, int src) {
    int[] dist = new int[adj.size()];
    Arrays.fill(dist, Integer.MAX_VALUE);
    dist[src] = 0;
    // entries are {distance, node}; smallest distance first
    var pq = new PriorityQueue<int[]>(Comparator.comparingInt(a -> a[0]));
    pq.offer(new int[]{0, src});
    while (!pq.isEmpty()) {
        int[] top = pq.poll();
        int d = top[0], u = top[1];
        if (d > dist[u]) continue;            // stale entry: skip it
        for (Edge e : adj.get(u)) {
            int nd = d + e.w();
            if (nd < dist[e.to()]) {          // relax
                dist[e.to()] = nd;
                pq.offer(new int[]{nd, e.to()});
            }
        }
    }
    return dist;
}
```

## Worked example

**Network Delay Time.** `times[i] = [u, v, w]` is a directed edge from `u` to `v` taking `w` time. Nodes are numbered `1..n`. A signal starts at `k`. Return the time for every node to receive it, or `-1` if some node never does.

Reasoning:

1. Each node receives the signal at its shortest-path distance from `k`. Weights are non-negative times, so Dijkstra fits.
2. Everyone has it once the **last** node has it, so the answer is the maximum distance.
3. If any distance is still `Integer.MAX_VALUE`, that node is unreachable: return `-1`.
4. Nodes start at 1, so size the arrays `n + 1` and ignore index 0.

```java
static int networkDelayTime(int[][] times, int n, int k) {
    List<List<int[]>> adj = new ArrayList<>();
    for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());   // nodes are 1..n
    for (int[] t : times) adj.get(t[0]).add(new int[]{t[1], t[2]});
    int[] dist = new int[n + 1];
    Arrays.fill(dist, Integer.MAX_VALUE);
    dist[k] = 0;
    var pq = new PriorityQueue<int[]>(Comparator.comparingInt(a -> a[0]));
    pq.offer(new int[]{0, k});
    while (!pq.isEmpty()) {
        int[] top = pq.poll();
        int d = top[0], u = top[1];
        if (d > dist[u]) continue;
        for (int[] e : adj.get(u)) {
            int v = e[0], nd = d + e[1];
            if (nd < dist[v]) {
                dist[v] = nd;
                pq.offer(new int[]{nd, v});
            }
        }
    }
    int worst = 0;
    for (int i = 1; i <= n; i++) {
        if (dist[i] == Integer.MAX_VALUE) return -1;   // someone never hears
        worst = Math.max(worst, dist[i]);
    }
    return worst;
}
```

**Cheapest Flights Within K Stops** needs a different tool. `k` stops means at most `k + 1` flights. Bellman-Ford relaxes every edge once per round, and after round `i` it knows the cheapest cost using at most `i` edges. Copy the array each round so one round cannot chain two flights.

```java
static int findCheapestPrice(int n, int[][] flights, int src, int dst, int k) {
    int[] cost = new int[n];
    Arrays.fill(cost, Integer.MAX_VALUE);
    cost[src] = 0;
    for (int round = 0; round <= k; round++) {       // k stops = k + 1 edges
        int[] next = cost.clone();                    // read old, write new
        for (int[] f : flights) {
            if (cost[f[0]] == Integer.MAX_VALUE) continue;
            next[f[1]] = Math.min(next[f[1]], cost[f[0]] + f[2]);
        }
        cost = next;
    }
    return cost[dst] == Integer.MAX_VALUE ? -1 : cost[dst];
}
```

## Complexity

| Algorithm | Time | Space | Why |
|---|---|---|---|
| Dijkstra, binary heap, lazy deletion | O((V + E) log V) | O(V + E) | up to E pushes, each O(log E) = O(log V) |
| Network Delay Time | O((V + E) log V) | O(V + E) | one Dijkstra plus an O(V) scan |
| Bellman-Ford, full | O(V · E) | O(V) | V − 1 rounds over all edges |
| Bellman-Ford, k stops | O(k · E) | O(V) | k + 1 rounds, one array copy each |

## Common mistakes

- **Marking a node done when you push it.** That is BFS thinking. In a weighted graph the first route found is not always the cheapest; a node is final only when it is **popped**.
- **Dropping the stale check.** The answer stays correct, but you re-expand nodes from outdated distances and waste time.
- **Overflow from `Integer.MAX_VALUE + w`.** In Bellman-Ford, relaxing from an unreached node wraps around to a large negative number. Skip unreached nodes first.
- **Updating Bellman-Ford in place under a stop limit.** Writing into the same array lets one round use two edges, so you sneak past the `k` limit.
- **Using Dijkstra with negative edges.** A finalised node could later get cheaper. Use Bellman-Ford.

## Interview tips

- Say the invariant: "When a node is popped, its distance is final, because all weights are non-negative."
- Explain lazy deletion: `PriorityQueue.remove(Object)` is O(n), so pushing a duplicate and skipping it later is cheaper.
- For "k stops", explain why plain Dijkstra fails: it keeps one best distance per node, but here the state is `(node, stops used)`. Bellman-Ford with k + 1 rounds tracks that directly.
- Mention BFS as the special case. If all weights are equal, the heap is unnecessary overhead.

## Practise it

Find them in the Problems tab, easiest first:

- **Network Delay Time**: plain Dijkstra, answer is the maximum distance.
- **Cheapest Flights Within K Stops**: Bellman-Ford for k + 1 rounds, copying the array each round.
- **Swim in Rising Water**: Dijkstra over grid cells where a path costs its highest cell, not the sum.
