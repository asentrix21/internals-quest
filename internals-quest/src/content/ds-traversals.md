## The idea

Almost every binary tree problem is a walk over the nodes in some order. There are four orders worth knowing by heart. The three depth-first ones differ only in **when you visit the node** relative to its children:

- **Pre-order**: node, left, right. You see a parent before its children, so it suits copying a tree or writing it out.
- **In-order**: left, node, right. On a BST this gives the keys in sorted order.
- **Post-order**: left, right, node. You see the children's answers before the parent, so it suits anything computed bottom-up (height, size, deleting a tree).
- **Level order** (breadth-first): row by row, using a queue.

```text
          1
         / \
        2   3
       / \   \
      4   5   6

pre-order:   1 2 4 5 3 6
in-order:    4 2 5 1 3 6
post-order:  4 5 2 6 3 1
level order: [1] [2, 3] [4, 5, 6]
```

Recursion gives you the depth-first orders for free, because the call stack remembers where to come back to. The iterative versions replace the call stack with an explicit `ArrayDeque` used as a stack. Level order uses the same `ArrayDeque` as a queue: `offer` at the back, `poll` from the front.

**Serialization** is a traversal too. Write the tree in pre-order with a marker such as `#` for every missing child, and the string describes the shape exactly. Reading it back in the same order rebuilds the tree.

## Spot it in a problem

- "Level by level", "each row", "right side view", "zigzag", "minimum depth": level order with a queue.
- "Sorted order of a BST", "kth smallest", "previous/next value": in-order.
- The answer for a node depends on answers from its children (height, balance, sums of subtrees): post-order.
- "Copy", "clone", "serialize", "print the structure", "path from root": pre-order.
- "The tree can be 100,000 nodes deep" or "avoid recursion": iterative traversal with an explicit stack.

## The template

```java
// Iterative in-order: push the whole left spine, pop and visit, then go right.
List<Integer> inorder(TreeNode root) {
    List<Integer> out = new ArrayList<>();
    Deque<TreeNode> stack = new ArrayDeque<>();
    TreeNode cur = root;
    while (cur != null || !stack.isEmpty()) {
        while (cur != null) {          // go as far left as possible
            stack.push(cur);
            cur = cur.left;
        }
        cur = stack.pop();
        out.add(cur.val);               // visit
        cur = cur.right;                // then walk the right subtree
    }
    return out;
}

// Level order: the queue size at the start of a round is the width of that level.
List<List<Integer>> levelOrder(TreeNode root) {
    List<List<Integer>> levels = new ArrayList<>();
    if (root == null) return levels;
    Deque<TreeNode> queue = new ArrayDeque<>();
    queue.offer(root);
    while (!queue.isEmpty()) {
        int size = queue.size();        // freeze it before adding children
        List<Integer> level = new ArrayList<>();
        for (int i = 0; i < size; i++) {
            TreeNode node = queue.poll();
            level.add(node.val);
            if (node.left != null) queue.offer(node.left);
            if (node.right != null) queue.offer(node.right);
        }
        levels.add(level);
    }
    return levels;
}
```

Iterative pre-order is the simplest of all: pop a node, visit it, push the **right** child and then the **left** child, so the left one comes off first.

## Worked example

**Serialize and Deserialize Binary Tree.** Turn a tree into a string and back, so the rebuilt tree has the same shape and values.

Reasoning:

1. A plain pre-order list like `1,2,3` is ambiguous: 2 and 3 could both hang to the left, or one on each side. Writing `#` for every null child removes the ambiguity.
2. Serialize: pre-order walk. Write the value and a comma, or `#,` for null.
3. Deserialize: read tokens in the same pre-order. Each call takes one token. If it is `#`, return `null`. Otherwise make a node, then build its left subtree, then its right subtree. The recursion consumes exactly the tokens that belong to each subtree.
4. A shared `Deque<String>` of tokens means every call sees the next unread token without passing an index around.

```java
public class Codec {
    public String serialize(TreeNode root) {
        StringBuilder sb = new StringBuilder();
        write(root, sb);
        return sb.toString();
    }

    private void write(TreeNode node, StringBuilder sb) {
        if (node == null) {
            sb.append("#,");
            return;
        }
        sb.append(node.val).append(',');
        write(node.left, sb);
        write(node.right, sb);
    }

    public TreeNode deserialize(String data) {
        Deque<String> tokens = new ArrayDeque<>(Arrays.asList(data.split(",")));
        return read(tokens);
    }

    private TreeNode read(Deque<String> tokens) {
        String t = tokens.poll();
        if (t.equals("#")) return null;
        TreeNode node = new TreeNode(Integer.parseInt(t));
        node.left = read(tokens);
        node.right = read(tokens);
        return node;
    }
}
```

For the tree in the diagram, `serialize` produces `1,2,4,#,#,5,#,#,3,#,6,#,#,`.

## Complexity

| What | Time | Space |
|---|---|---|
| Any traversal | O(n) | O(h) for DFS, O(w) for BFS |
| Serialize / deserialize | O(n) | O(n) for the string, O(h) recursion |

- Every node is pushed and popped once, so time is linear.
- DFS keeps one path in memory: height `h`, which is O(log n) when balanced and O(n) when the tree is a line.
- BFS keeps one level in memory: the widest level `w`, up to about n/2 for the last row of a full tree.

## Common mistakes

- Using `queue.size()` directly as the `for` loop bound. It changes while you add children, so levels bleed into each other.
- Iterative pre-order that pushes left before right. The stack is LIFO, so the right subtree comes out first.
- Writing the iterative in-order loop as `while (cur != null && !stack.isEmpty())`. The stack starts empty, so the loop never runs.
- Serializing without null markers, then wondering why two different trees give the same string.
- Calling `add` on an `ArrayDeque` used as a stack. `add` goes to the back and `push` to the front; mix them and the order breaks.
- Recursing on a 100,000-deep skewed tree and getting `StackOverflowError`.

## Interview tips

- Say which order you need and why before coding: "the parent needs both children's results, so post-order".
- Offer recursion first; it is shorter and less error-prone. Mention the iterative version if the interviewer worries about depth.
- State space as O(h), then say what `h` is for a balanced tree and for a skewed one.
- For serialization, a common follow-up is "what if it's a BST?". Then pre-order without null markers is enough, because the ordering tells you where each value goes.

## Practise it

Find them in the Problems tab:

- **Maximum Depth of Binary Tree**: post-order, or count levels in BFS.
- **Invert Binary Tree**: any order works; swap children at every node.
- **Binary Tree Level Order Traversal**: the BFS template as is.
- **Binary Tree Right Side View**: level order, keep the last node of each level.
- **Count Good Nodes in Binary Tree**: pre-order, passing the max seen so far down.
- **Construct Binary Tree from Preorder and Inorder Traversal**: pre-order gives the root, in-order splits left from right.
- **Serialize and Deserialize Binary Tree**: the worked example.
