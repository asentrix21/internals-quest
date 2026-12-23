## The idea

The **lowest common ancestor** (LCA) of two nodes `p` and `q` is the deepest node that has both of them in its subtree. A node counts as its own ancestor, so if `p` sits above `q`, the answer is `p`.

**In a BST**, the ordering tells you where to go. Start at the root. If both values are smaller, the LCA is on the left. If both are larger, it is on the right. Otherwise they split here (or one of them is this node), so this node is the LCA.

```java
TreeNode lcaBst(TreeNode root, TreeNode p, TreeNode q) {
    TreeNode cur = root;
    while (true) {
        if (p.val < cur.val && q.val < cur.val) cur = cur.left;
        else if (p.val > cur.val && q.val > cur.val) cur = cur.right;
        else return cur;
    }
}
```

**In a plain binary tree** there is no ordering, so you ask each subtree what it found. That is post-order: each call returns `p`, `q`, the LCA, or `null`. If the left and right calls both return something, the targets are on different sides and this node is the LCA.

```text
            3
          /   \
         5     1        lca(6, 4):
        / \   / \         left of 5 finds 6, right of 5 finds 4
       6   2 0   8        → 5 gets two non-null answers → 5 is the LCA
          / \             3 sees 5 from the left, null from the right
         7   4            → passes 5 up
```

The bigger lesson is the shape of this recursion: **return one thing to the parent, track another thing globally**. Many hard tree problems are this pattern:

- **Diameter**: return the height to the parent; track the best `left + right` seen at any node.
- **Max path sum**: return the best downward path (one branch only); track the best path that bends through a node (both branches).
- **Balanced tree**: return the height; track whether any node had heights differing by more than one.

The parent can only extend a path that goes down one side, so that is what you return. The answer might bend at any node, so that is what you track.

## Spot it in a problem

- "Lowest common ancestor", "nearest shared manager", "first common folder": LCA.
- "Binary search tree" plus two target nodes: the BST walk, O(h) and no recursion.
- "Longest path between any two nodes", "the path does not need to pass through the root": return-one-track-another.
- The answer for the whole tree is the best of some value computed at each node: post-order with a field or a one-element array for the best.
- Nodes have parent pointers: walk up from both, like finding where two linked lists intersect.

## The template

```java
// LCA in a binary tree (both p and q are in the tree).
TreeNode lca(TreeNode node, TreeNode p, TreeNode q) {
    if (node == null || node == p || node == q) return node;
    TreeNode left = lca(node.left, p, q);
    TreeNode right = lca(node.right, p, q);
    if (left != null && right != null) return node;   // one on each side
    return left != null ? left : right;               // pass up what was found
}

// Return one thing, track another: height up, best diameter on the side.
int best = 0;
int height(TreeNode node) {
    if (node == null) return 0;
    int l = height(node.left);
    int r = height(node.right);
    best = Math.max(best, l + r);      // path bending here, counted in edges
    return 1 + Math.max(l, r);         // the parent can extend one side only
}
```

## Worked example

**Binary Tree Maximum Path Sum.** A path is any chain of connected nodes, used at most once each. Return the largest sum of any non-empty path. Values can be negative.

Reasoning:

1. Any path has one highest node where it bends. At that node the path is `left branch + node + right branch`.
2. A parent can only use one branch of its child, otherwise the path would fork. So `gain(node)` returns `node.val + max(left, right)`.
3. A branch with a negative sum only hurts. Clamp it with `Math.max(0, ...)` so you can drop it.
4. At every node, update `best` with the bent path `node.val + left + right`.
5. Start `best` at `Integer.MIN_VALUE`, not 0. A tree of only negative values still has a best path: its largest single node.

```java
class Solution {
    private int best = Integer.MIN_VALUE;

    public int maxPathSum(TreeNode root) {
        gain(root);
        return best;
    }

    private int gain(TreeNode node) {
        if (node == null) return 0;
        int left = Math.max(0, gain(node.left));
        int right = Math.max(0, gain(node.right));
        best = Math.max(best, node.val + left + right);   // track: bends here
        return node.val + Math.max(left, right);          // return: one branch
    }
}
```

For `[-10, 9, 20, null, null, 15, 7]` the best path is 15 → 20 → 7 = 42, bending at 20. The root's gain is -10 + 35 = 25, smaller than 42, so `best` stays 42.

## Complexity

| What | Time | Space |
|---|---|---|
| LCA in a BST (iterative walk) | O(h) | O(1) |
| LCA in a binary tree | O(n) | O(h) recursion |
| Diameter, max path sum | O(n) | O(h) recursion |

- The BST walk follows one path; the plain tree may hide a target anywhere, so it visits every node.
- The return-one-track-another pattern computes each node's value once. Recomputing height separately at every node would be O(n²) on a skewed tree.

## Common mistakes

- Starting `best` at 0 in max path sum. An all-negative tree such as `[-3]` then returns 0, a path that does not exist.
- Returning `node.val + left + right` upward. That hands the parent a forked path.
- Forgetting to clamp negative branches with `Math.max(0, ...)`.
- In the BST walk, testing only `p` to decide direction. When `p` is smaller and `q` is larger, the answer is the current node, not the left side.
- Using the plain-tree LCA when one target might be missing. It returns the found node as if it were the LCA; count matches if the problem allows absent nodes.
- Counting diameter in nodes when the problem asks for edges, or the other way round.

## Interview tips

- Before coding, say what the recursion returns and what it tracks. That one sentence shows you see the pattern.
- For LCA, ask whether it is a BST and whether both nodes are guaranteed to exist. Each answer changes the algorithm.
- Explain why the plain-tree LCA may stop at `p` without searching below it: if `q` is under `p`, `p` is the answer anyway.
- A common follow-up is "what if you get parent pointers?". Walk both nodes up, using a set or the two-pointer switch trick from linked list intersection.

## Practise it

Find them in the Problems tab:

- **Diameter of Binary Tree**: return height, track `left + right`.
- **Balanced Binary Tree**: return height, track whether any node is out of balance (or return -1 as a flag).
- **Lowest Common Ancestor of a BST**: the ordered walk from the root.
- **Count Good Nodes in Binary Tree**: the opposite direction, passing a value down instead of up.
- **Binary Tree Maximum Path Sum**: the worked example.
