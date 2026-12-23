## The idea

A binary search tree keeps one rule at every node: everything in the left subtree is smaller, everything in the right subtree is larger. That rule turns each comparison into a decision. Search, insert and delete each walk one path from the root, so they cost **O(h)**, the height of the tree.

- **Search**: compare with the node, go left or right, stop when you find it or fall off.
- **Insert**: search for the key; the null spot where the search ends is where the new node goes.
- **Delete** has three cases:
  1. Leaf: remove it.
  2. One child: replace the node with that child.
  3. Two children: copy in the **in-order successor** (the smallest key in the right subtree), then delete the successor from the right subtree. The successor has no left child, so that second delete is case 1 or 2.

```text
delete 50:        50                 60
                 /  \               /  \
               30    70    →      30    70
                    /  \               /  \
                  60    80           65    80
                    \
                     65
successor = leftmost node under 70 = 60
```

Two more operations come up constantly:

- **Validate**: each node must sit inside a range `(lo, hi)` inherited from its ancestors. Checking only a node against its direct children misses violations deeper down.
- **Kth smallest**: in-order visits keys in sorted order, so stop at the kth node you pop.

In Java you rarely write a BST in production. `TreeMap` and `TreeSet` are balanced red-black trees. Their navigation methods are the library version of a BST walk: `floorKey(x)` (largest ≤ x), `ceilingKey(x)` (smallest ≥ x), `lowerKey` (<), `higherKey` (>), plus `headMap`, `tailMap` and `subMap` for ranges.

## Spot it in a problem

- "Binary search tree" in the statement: use the ordering to prune half the tree at each step.
- "Kth smallest", "sorted order", "two values swapped by mistake": in-order traversal.
- "Is this a valid BST": recursion with `lo` and `hi` bounds.
- "Closest value", "next larger", "latest event at or before time t", "does this interval overlap a booking": `TreeMap` floor and ceiling.
- Values arrive over time and you need ordered queries between updates: a balanced tree, not a sorted array (O(n) inserts).

## The template

```java
TreeNode search(TreeNode node, int key) {
    while (node != null && node.val != key) {
        node = key < node.val ? node.left : node.right;
    }
    return node;
}

TreeNode insert(TreeNode node, int key) {
    if (node == null) return new TreeNode(key);
    if (key < node.val) node.left = insert(node.left, key);
    else if (key > node.val) node.right = insert(node.right, key);
    return node;                                     // duplicates ignored
}

TreeNode delete(TreeNode node, int key) {
    if (node == null) return null;
    if (key < node.val) node.left = delete(node.left, key);
    else if (key > node.val) node.right = delete(node.right, key);
    else {
        if (node.left == null) return node.right;    // leaf or one child
        if (node.right == null) return node.left;
        TreeNode succ = node.right;                  // two children
        while (succ.left != null) succ = succ.left;
        node.val = succ.val;                         // copy successor in
        node.right = delete(node.right, succ.val);   // remove it below
    }
    return node;
}
```

The recursive versions return the (possibly new) root of each subtree, and the parent reassigns its child pointer. That avoids tracking the parent by hand.

## Worked example

**Validate Binary Search Tree.** Given a binary tree, return whether it is a valid BST with strictly increasing keys.

Reasoning:

1. The tempting check, `left.val < node.val < right.val`, is not enough. In the tree `5 → (4, 6)`, where 6 has a left child 3, every parent-child pair looks fine, but 3 sits in the right subtree of 5.
2. Each node inherits a range. Going left tightens the upper bound to the parent's value; going right tightens the lower bound.
3. Use `long` bounds so a node holding `Integer.MAX_VALUE` or `Integer.MIN_VALUE` still fits inside the starting range.

```java
public boolean isValidBST(TreeNode root) {
    return valid(root, Long.MIN_VALUE, Long.MAX_VALUE);
}

private boolean valid(TreeNode node, long lo, long hi) {
    if (node == null) return true;
    if (node.val <= lo || node.val >= hi) return false;
    return valid(node.left, lo, node.val)
        && valid(node.right, node.val, hi);
}
```

An equally good answer: run an iterative in-order traversal and check that each value is larger than the previous one.

## Complexity

| Operation | Time | Space |
|---|---|---|
| search / insert / delete | O(h) | O(h) recursive, O(1) iterative search |
| validate | O(n) | O(h) |
| kth smallest (in-order, stop early) | O(h + k) | O(h) |
| `TreeMap` get / put / floorKey | O(log n) | O(n) for the map |

- `h` is O(log n) for a balanced tree and O(n) for a degenerate one, which is why libraries balance.
- Validation must look at every node, because a violation can hide anywhere.
- Kth smallest pushes one left spine (h) and then pops k nodes.

## Common mistakes

- Validating only against direct children instead of carrying `lo` and `hi` down.
- Using `int` bounds starting at `Integer.MIN_VALUE` and `Integer.MAX_VALUE`. A single node holding `Integer.MAX_VALUE` then fails `val >= hi`.
- In the two-child delete, copying the successor's value but then deleting the original key again from the right subtree. The successor stays in the tree twice.
- Forgetting to assign the result: writing `delete(node.left, key)` instead of `node.left = delete(node.left, key)`.
- Mixing up `floorKey` and `ceilingKey`, or forgetting that both return `null` when no key qualifies.
- Treating duplicates inconsistently between insert and search.

## Interview tips

- Say "O(h), which is O(log n) only if the tree is balanced". Interviewers listen for that qualifier.
- For delete, name all three cases before coding. Mention that the in-order predecessor (largest on the left) works equally well.
- A common follow-up to kth smallest: "what if the tree changes often and you query often?" Store subtree sizes in each node, then walk down in O(h).
- If the problem only needs ordered lookups, say you would use `TreeMap` in real code, then implement the BST if asked.

## Practise it

Find them in the Problems tab:

- **Validate Binary Search Tree**: the worked example.
- **Kth Smallest Element in a BST**: iterative in-order, stop at the kth pop.
- **Lowest Common Ancestor of a BST**: use the ordering to decide left, right or here (next level).
- **Construct Binary Tree from Preorder and Inorder Traversal**: the in-order positions play the role of BST ordering.
