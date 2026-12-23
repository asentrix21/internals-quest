## The idea

A sorted linked list is cheap to insert into but slow to search: O(n), because you must walk node by node. A **skip list** adds **express lanes**. The bottom level is the full sorted list. Each level above holds a random subset of the nodes below, about half as many, so you can skip ahead in big jumps and drop down when you would overshoot.

```text
L3: head ────────────────────► 30 ─────────────────► null
L2: head ──────► 10 ─────────► 30 ────────► 50 ────► null
L1: head ► 5 ──► 10 ► 20 ────► 30 ► 40 ───► 50 ────► null

search 45: L3 head → 30, next is null, drop down
           L2 at 30, next is 50 > 45, drop down
           L1 30 → 40, next is 50 > 45, stop: 45 is not here
```

**Search**: start at the top-left. Move right while the next key is smaller than the target; otherwise drop one level. At the bottom, the next node is the target or it is absent.

**Insert**: run the search and remember the last node visited on each level (the predecessors). Pick the new node's height by **flipping coins**: start at 1 and add a level while you get heads. Splice the node in after the predecessor on each of its levels.

**Delete**: find the predecessors the same way and unlink the node on every level it appears.

A node reaches level `i` with probability `1/2^(i-1)`, so there are about log₂ n levels and a constant expected number of moves per level. Search, insert and delete are **expected O(log n)**; O(n) needs wildly unlucky coins. No rotations: each insert only touches its own neighbours.

Two well-known users:

- **Redis sorted sets** (`ZADD`, `ZRANGE`, `ZRANK`) use a skip list plus a hash table. The skip list gives ordered range scans by walking the bottom level, and each link stores a **span** (how many nodes it skips) so rank queries are O(log n). Redis uses p = 1/4 and at most 32 levels, which means fewer pointers per node.
- **Java's `ConcurrentSkipListMap`** and `ConcurrentSkipListSet` are the concurrent sorted map and set. Inserting into linked lists can be done with compare-and-swap on a few pointers. A concurrent balanced tree is much harder, because a rotation changes several nodes at once. LevelDB and RocksDB also use a skip list for the in-memory memtable.

## Spot it in a problem

- "Design a skip list" or "sorted structure without a balanced tree".
- A sorted map or set shared by many threads, with range queries: `ConcurrentSkipListMap`.
- Leaderboards: update a score, get a rank, list the top N or a score range. That is a Redis sorted set.
- You want ordered operations with simple code and can accept expected rather than guaranteed bounds.

## The template

```java
static final int MAX_LEVEL = 16;

static final class Node {
    final int val;
    final Node[] next;                 // next[i] = successor on level i (0 = bottom)
    Node(int val, int levels) { this.val = val; this.next = new Node[levels]; }
}

Node head = new Node(-1, MAX_LEVEL);
int level = 1;                          // levels currently in use

// For each level, the last node whose value is < target.
Node[] predecessors(int target) {
    Node[] update = new Node[MAX_LEVEL];
    Node cur = head;
    for (int i = level - 1; i >= 0; i--) {
        while (cur.next[i] != null && cur.next[i].val < target) cur = cur.next[i];
        update[i] = cur;                // drop down from here
    }
    return update;
}
```

## Worked example

**Design Skiplist.** Implement `search(target)`, `add(num)` and `erase(num)` (duplicates allowed) without library sorted structures.

Reasoning:

1. All three start with `predecessors`. The bottom predecessor's `next[0]` is the first node ≥ target.
2. `add`: choose a random height. If it is taller than the current `level`, the new top levels have no predecessor yet, so their predecessor is `head`. Splice on every level of the node.
3. `erase`: the target is `update[0].next[0]`. On each level, unlink it only if it really is the next node there; a short node does not appear on upper levels.
4. Cap the height at `MAX_LEVEL` so arrays never overflow.

```java
class Skiplist {
    private static final int MAX_LEVEL = 16;
    private static final class Node {
        final int val;
        final Node[] next;
        Node(int val, int levels) { this.val = val; this.next = new Node[levels]; }
    }
    private final Node head = new Node(-1, MAX_LEVEL);
    private final Random random = new Random();
    private int level = 1;

    public boolean search(int target) {
        Node next = predecessors(target)[0].next[0];
        return next != null && next.val == target;
    }

    public void add(int num) {
        Node[] update = predecessors(num);
        int lvl = randomLevel();
        for (int i = level; i < lvl; i++) update[i] = head;   // brand-new levels
        level = Math.max(level, lvl);
        Node node = new Node(num, lvl);
        for (int i = 0; i < lvl; i++) {
            node.next[i] = update[i].next[i];
            update[i].next[i] = node;
        }
    }

    public boolean erase(int num) {
        Node[] update = predecessors(num);
        Node target = update[0].next[0];
        if (target == null || target.val != num) return false;
        for (int i = 0; i < level && update[i].next[i] == target; i++) {
            update[i].next[i] = target.next[i];
        }
        return true;
    }

    private Node[] predecessors(int target) {
        Node[] update = new Node[MAX_LEVEL];
        Node cur = head;
        for (int i = level - 1; i >= 0; i--) {
            while (cur.next[i] != null && cur.next[i].val < target) cur = cur.next[i];
            update[i] = cur;
        }
        return update;
    }

    private int randomLevel() {
        int lvl = 1;
        while (lvl < MAX_LEVEL && random.nextBoolean()) lvl++;
        return lvl;
    }
}
```

## Complexity

| Operation | Expected | Worst case |
|---|---|---|
| search / add / erase | O(log n) | O(n) |
| Space | O(n): about 2 pointers per node at p = 1/2 | O(n · MAX_LEVEL) |

- About log₂ n levels, with an expected constant number of right moves on each.
- A node has 1 + 1/2 + 1/4 + ... ≈ 2 pointers on average; at p = 1/4 it is about 1.33.

## Common mistakes

- Comparing with `<=` in the search loop. The walk steps onto the target, so `update[0].next[0]` is the node after it and existing values are reported missing.
- No height cap in `randomLevel`, so a rare long run of heads overflows the `next` arrays.
- Forgetting to set `update[i] = head` for levels above the current `level`, giving a `NullPointerException` when a node grows the list.
- Unlinking on levels where the node does not appear, which cuts out some other node.
- Starting the walk on level 0 instead of the top level. That throws away the express lanes, and every search scans the bottom list in O(n).

## Interview tips

- Compare it with a balanced BST: similar bounds, simpler code, no rotations, easier to make concurrent.
- Say "expected O(log n)": the randomness is in the structure, not the input, so no input is always bad.
- For Java, name `ConcurrentSkipListMap` as the concurrent counterpart of `TreeMap`.

## Practise it

There are no skip list problems in the tracker list. On LeetCode (not in the tracker list):

- **Design Skiplist**: the worked example.
- **Design Linked List**: warm-up for the pointer handling.

From the tracker, **Merge Two Sorted Lists** (find it in the Problems tab) drills the same sorted-linked-list pointer work.
