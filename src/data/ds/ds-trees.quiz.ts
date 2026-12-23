import type { Question } from '../../types.ts'

// Quiz questions for ds-trees, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'ds-traversals': [
    {
      q: 'Free every node of a tree so that no child is freed after its parent. Which traversal order fits?',
      options: ['Post-order', 'Pre-order', 'In-order', 'Level order'],
      answer: 0,
      explain: 'Post-order handles both children before the node itself, so a parent is always freed last.',
    },
    {
      q: 'Save a binary tree to a file so it can be rebuilt with exactly the same shape. Which approach works on its own?',
      options: [
        'Pre-order with a marker for every null child',
        'In-order values only',
        'Level-order values only, skipping nulls',
        'Post-order values only',
      ],
      answer: 0,
      explain: 'The null markers pin down the shape. Any plain list of values without them can describe several different trees.',
    },
    {
      q: 'Find the **minimum depth**: the number of nodes on the shortest root-to-leaf path. Which approach can stop earliest?',
      options: [
        'BFS level by level, returning at the first leaf you meet',
        'In-order traversal, tracking the smallest value',
        'Post-order, returning the max of both children',
        'Pre-order, counting all nodes',
      ],
      answer: 0,
      explain: 'BFS reaches nodes in order of depth, so the first leaf it sees is the shallowest one. DFS has to explore every path to be sure.',
    },
    {
      q: 'Return the values you would see standing to the right of a tree, top to bottom. Which approach fits most directly?',
      options: [
        'Level order, keeping the last node of each level',
        'In-order, keeping every second node',
        'Post-order, keeping the root only',
        'Pre-order, keeping the largest value',
      ],
      answer: 0,
      explain: 'The rightmost node of each level is what you see from the right. Level order hands you each level as a group.',
    },
    {
      q: 'Time complexity of a full pre-order traversal of a tree with n nodes?',
      options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(h), the height'],
      answer: 0,
      explain: 'Each node is visited exactly once. O(h) is the space for the stack, not the time.',
    },
    {
      q: 'Extra space of a recursive in-order traversal on a tree where every node has only a right child (n nodes)?',
      options: ['O(n)', 'O(log n)', 'O(1)', 'O(n log n)'],
      answer: 0,
      explain: 'The recursion depth equals the height, and a one-sided tree has height n. Balanced trees need only O(log n).',
    },
    {
      q: 'In a level-order traversal of a perfect binary tree with n nodes, the queue grows to about…',
      options: ['n / 2 nodes', 'log₂ n nodes', '2 nodes', 'n nodes'],
      answer: 0,
      explain: 'The last level of a perfect tree holds about half of all nodes, and they all sit in the queue at once.',
    },
    {
      q: 'Tree: 1 has children 2 and 3; 2 has children 4 and 5; 3 has a right child 6. What does this print?',
      code: `Deque<TreeNode> stack = new ArrayDeque<>();
stack.push(root);
StringBuilder sb = new StringBuilder();
while (!stack.isEmpty()) {
    TreeNode n = stack.pop();
    sb.append(n.val).append(' ');
    if (n.right != null) stack.push(n.right);
    if (n.left != null) stack.push(n.left);
}
System.out.println(sb.toString().trim());`,
      options: ['1 2 4 5 3 6', '1 3 6 2 5 4', '4 2 5 1 3 6', '1 2 3 4 5 6'],
      answer: 0,
      explain: 'Right is pushed before left, so left pops first: that is pre-order.',
    },
    {
      q: 'Same tree (1 → 2, 3; 2 → 4, 5; 3 → right 6). What does this return?',
      code: `int ans = root.val;
Deque<TreeNode> q = new ArrayDeque<>();
q.offer(root);
while (!q.isEmpty()) {
    int size = q.size();
    ans = q.peek().val;
    for (int i = 0; i < size; i++) {
        TreeNode n = q.poll();
        if (n.left != null) q.offer(n.left);
        if (n.right != null) q.offer(n.right);
    }
}
return ans;`,
      options: ['4', '6', '1', '5'],
      answer: 0,
      explain: '`ans` is the first node of each level, and the loop ends after the last level [4, 5, 6]. This is “bottom-left tree value”.',
    },
    {
      q: 'Root 1 has no left child and a right child 2. What does the lesson’s `serialize` return?',
      options: ['1,#,2,#,#,', '1,2,#,#,#,', '1,2,', '#,1,#,2,#,'],
      answer: 0,
      explain: 'Pre-order: write 1, then its null left (`#`), then 2 and its two null children.',
    },
    {
      q: 'Tree: 1 → 2, 3; 2 → 4, 5; 3 → right 6. This level-order code is meant to return `[[1], [2, 3], [4, 5, 6]]`. What does it return?',
      code: `while (!queue.isEmpty()) {
    List<Integer> level = new ArrayList<>();
    for (int i = 0; i < queue.size(); i++) {
        TreeNode node = queue.poll();
        level.add(node.val);
        if (node.left != null) queue.offer(node.left);
        if (node.right != null) queue.offer(node.right);
    }
    levels.add(level);
}`,
      options: ['[[1, 2, 3], [4, 5], [6]]', '[[1], [2, 3], [4, 5, 6]]', '[[1], [2], [3], [4], [5], [6]]', '[[1, 2, 3, 4, 5, 6]]'],
      answer: 0,
      explain: '`queue.size()` is re-read every iteration while children are being added, so levels bleed together. Save it in `int size` before the loop.',
    },
    {
      q: 'This should print a pre-order traversal. What is wrong with it?',
      code: `stack.push(root);
while (!stack.isEmpty()) {
    TreeNode n = stack.pop();
    System.out.print(n.val + " ");
    if (n.left != null) stack.push(n.left);
    if (n.right != null) stack.push(n.right);
}`,
      options: [
        'It visits the right subtree before the left, because the stack is LIFO',
        'It loops forever on a leaf',
        'It throws on a null child',
        'It prints in-order instead of pre-order',
      ],
      answer: 0,
      explain: 'The last child pushed is the first popped. Push right first, then left.',
    },
    {
      q: 'This iterative in-order returns an empty list for every non-empty tree. Why?',
      code: `TreeNode cur = root;
while (cur != null && !stack.isEmpty()) {
    while (cur != null) { stack.push(cur); cur = cur.left; }
    cur = stack.pop();
    out.add(cur.val);
    cur = cur.right;
}`,
      options: [
        'The outer condition needs `||`: the stack starts empty, so the loop never runs',
        'It should use a queue instead of a stack',
        'It should push `cur.right` before `cur.left`',
        '`stack.pop()` should be `stack.poll()`',
      ],
      answer: 0,
      explain: 'Keep going while there is a current node **or** something on the stack. With `&&` the empty starting stack ends the loop at once.',
    },
    {
      q: 'Why must a general binary tree serializer write markers for null children?',
      options: [
        'Without them, different shapes produce the same value list, so the tree cannot be rebuilt',
        'Java cannot parse empty strings',
        'They make the string shorter',
        'They let you skip the recursion when reading',
      ],
      answer: 0,
      explain: 'For example, root 1 with left child 2 and root 1 with right child 2 both give the pre-order `1,2`. The markers tell them apart.',
    },
    {
      q: 'When is an iterative traversal with an explicit stack worth the extra code over recursion?',
      options: [
        'When the tree can be very deep, such as 100,000 nodes in a line, where recursion would overflow the call stack',
        'When the tree is balanced and small',
        'When you need O(1) extra space',
        'When the tree is a BST',
      ],
      answer: 0,
      explain: 'An `ArrayDeque` lives on the heap and can grow large; the thread’s call stack is small and throws `StackOverflowError`. Both still use O(h) space.',
    },
  ],
  'ds-bst-ops': [
    {
      q: 'A booking system must reject a new meeting `[start, end)` if it overlaps any existing booking. Bookings arrive one at a time. Best structure?',
      options: [
        'A `TreeMap` of start → end, checking the `floorKey` and `ceilingKey` neighbours',
        'A `HashMap` of start → end',
        'A min-heap of end times',
        'An unsorted `ArrayList`, scanned on each booking',
      ],
      answer: 0,
      explain: 'Only the bookings immediately before and after the new start can overlap it, and the tree finds both in O(log n). The list works but costs O(n) per booking.',
    },
    {
      q: 'Return the 3rd smallest key of a BST without visiting every node. Which approach fits?',
      options: [
        'In-order traversal, stopping at the 3rd node visited',
        'Level order, taking the 3rd node',
        'Pre-order, taking the 3rd node',
        'Post-order, taking the 3rd node from the end',
      ],
      answer: 0,
      explain: 'In-order visits a BST in sorted order, so the kth visit is the kth smallest. Stopping early makes it O(h + k).',
    },
    {
      q: 'Sum all BST keys between 10 and 20 inclusive. How do you avoid visiting the whole tree?',
      options: [
        'Skip the left subtree when the node is below 10, and the right subtree when it is above 20',
        'Collect every key into a list, sort it, then sum the range',
        'Use BFS and stop at depth log n',
        'Visit only the leaves',
      ],
      answer: 0,
      explain: 'If a node is below 10, everything to its left is smaller still, so that subtree cannot contribute. The ordering lets you prune.',
    },
    {
      q: 'Deleting a key from a BST of height h costs…',
      options: ['O(h)', 'O(n)', 'O(1)', 'O(h²)'],
      answer: 0,
      explain: 'One walk down to find the node, and at most one more walk down its right subtree to find the successor.',
    },
    {
      q: 'Iterative in-order kth smallest, stopping at the kth pop, costs…',
      options: ['O(h + k)', 'O(n)', 'O(k log n)', 'O(n log n)'],
      answer: 0,
      explain: 'You push one left spine (about h nodes) and then pop k nodes, pushing a little more as you go right.',
    },
    {
      q: 'Validating a BST with `lo`/`hi` bounds on a tree of n nodes and height h costs…',
      options: ['O(n) time and O(h) space', 'O(h) time and O(1) space', 'O(n log n) time and O(n) space', 'O(log n) time and O(log n) space'],
      answer: 0,
      explain: 'A violation can be anywhere, so every node is checked once. The recursion holds one root-to-node path.',
    },
    {
      q: '`TreeMap.ceilingKey(x)` on a map with n keys costs…',
      options: ['O(log n)', 'O(1)', 'O(n)', 'O(n log n)'],
      answer: 0,
      explain: 'It walks one path of a red-black tree, whose height stays O(log n).',
    },
    {
      q: 'Using the lesson’s `insert` and `delete`, what does this print?',
      code: `TreeNode root = null;
for (int k : new int[]{50, 30, 70, 60, 80, 65}) {
    root = insert(root, k);
}
root = delete(root, 50);
System.out.println(root.val + " " + root.right.left.val);`,
      options: ['60 65', '65 60', '30 70', '70 60'],
      answer: 0,
      explain: 'The successor of 50 is 60, the leftmost node under 70. 60 is copied into the root, and removing it lifts its right child 65 into its place under 70.',
    },
    {
      q: 'What does this print?',
      code: `TreeMap<Integer, String> m = new TreeMap<>();
m.put(10, "a");
m.put(20, "b");
m.put(30, "c");
System.out.println(m.floorKey(25) + " " + m.ceilingKey(31)
    + " " + m.higherKey(20));`,
      options: ['20 null 30', '20 30 30', '30 null 20', '20 null 20'],
      answer: 0,
      explain: 'Largest ≤ 25 is 20; nothing is ≥ 31, so `null`; smallest strictly > 20 is 30.',
    },
    {
      q: 'Keys 5, 3, 6, 2, 4, 1 are inserted in that order into a plain BST. What does `kthSmallest(root, 3)` return?',
      code: `int kthSmallest(TreeNode root, int k) {
    Deque<TreeNode> stack = new ArrayDeque<>();
    TreeNode cur = root;
    while (true) {
        while (cur != null) { stack.push(cur); cur = cur.left; }
        cur = stack.pop();
        if (--k == 0) return cur.val;
        cur = cur.right;
    }
}`,
      options: ['3', '2', '4', '5'],
      answer: 0,
      explain: 'In-order visits 1, 2, 3, … so the third pop is 3, whatever the shape of the tree.',
    },
    {
      q: 'This validator checks each node against its direct children. Which tree (level order) does it wrongly accept?',
      code: `boolean valid(TreeNode node) {
    if (node == null) return true;
    if (node.left != null && node.left.val >= node.val) return false;
    if (node.right != null && node.right.val <= node.val) return false;
    return valid(node.left) && valid(node.right);
}`,
      options: ['[5, 4, 6, null, null, 3, 7]', '[2, 1, 3]', '[5, 6, 4]', '[1, null, 0]'],
      answer: 0,
      explain: '3 is a fine left child of 6, but it sits in the right subtree of 5, where every key must be greater than 5. Only bounds inherited from ancestors catch it.',
    },
    {
      q: 'This validator is called as `valid(root, Integer.MIN_VALUE, Integer.MAX_VALUE)`. Which input gives the wrong answer?',
      code: `boolean valid(TreeNode node, int lo, int hi) {
    if (node == null) return true;
    if (node.val <= lo || node.val >= hi) return false;
    return valid(node.left, lo, node.val)
        && valid(node.right, node.val, hi);
}`,
      options: [
        'A single node holding `Integer.MAX_VALUE`',
        'An empty tree',
        'The tree [2, 1, 3]',
        'The tree [2, 2, 2]',
      ],
      answer: 0,
      explain: '`MAX_VALUE >= hi` is true, so a valid one-node tree is rejected. Start with `long` bounds, or use `null` to mean “no bound”.',
    },
    {
      q: 'The two-child case of this `delete` has a bug. What happens when you delete 50 from the tree built from 50, 30, 70, 60, 80, 65?',
      code: `TreeNode succ = node.right;
while (succ.left != null) succ = succ.left;
node.val = succ.val;
node.right = delete(node.right, key);   // key is 50`,
      options: [
        '60 ends up in the tree twice',
        '50 is still in the tree',
        'The whole right subtree is lost',
        'It throws a `NullPointerException`',
      ],
      answer: 0,
      explain: '50 is not in the right subtree, so nothing is removed there and the original 60 stays. The recursive call must delete `succ.val`.',
    },
    {
      q: 'Why is the in-order successor a safe replacement for a node with two children?',
      options: [
        'It is larger than everything on the left and smaller than the rest of the right, and it has no left child, so removing it is the simple case',
        'It is always a leaf',
        'It is always the node’s right child',
        'It keeps the tree balanced',
      ],
      answer: 0,
      explain: 'It is the leftmost node of the right subtree, so it can have a right child but never a left one. It is not always a leaf.',
    },
    {
      q: 'You need “the highest price tier at or below this amount” many times a second. Why `TreeMap` over `HashMap`?',
      options: [
        'A `HashMap` has no key order, so it cannot answer “nearest key below” without scanning every key',
        '`TreeMap.get` is faster than `HashMap.get`',
        '`HashMap` cannot store integer keys',
        '`TreeMap` uses less memory per entry',
      ],
      answer: 0,
      explain: '`HashMap` gives O(1) exact lookups but no ordering. `floorKey` answers the nearest-below query in O(log n).',
    },
  ],
  'ds-lca': [
    {
      q: 'Find the longest path, in edges, between any two nodes of a binary tree. The path may skip the root. Which approach fits?',
      options: [
        'Post-order: return each node’s height, and track the best `left + right` seen anywhere',
        'BFS, returning the number of levels minus one',
        'In-order traversal, tracking the longest increasing run',
        'Pre-order, returning the depth of the deepest leaf',
      ],
      answer: 0,
      explain: 'The longest path bends at some node, which may not be the root. BFS depth only measures root-to-leaf paths.',
    },
    {
      q: 'An org chart is a tree (not ordered by any key). Find the most junior manager that both Ana and Ben report to, directly or indirectly. Which approach fits?',
      options: [
        'Post-order LCA: each subtree reports whether it found Ana, Ben or neither',
        'The BST walk: compare names and go left or right',
        'BFS from the root, returning the first manager found',
        'Sort all employees by name and binary search',
      ],
      answer: 0,
      explain: 'There is no ordering to steer by, so each subtree has to report what it found. That is the binary-tree LCA.',
    },
    {
      q: 'Each node has a `parent` pointer and you are given only nodes `p` and `q` (no root). How do you find their LCA?',
      options: [
        'Walk up from both, like finding where two linked lists intersect',
        'Post-order recursion from `p`',
        'BFS outward from `p` until you reach `q`',
        'Compare their values and move the larger one up',
      ],
      answer: 0,
      explain: 'Each node’s path to the root is a linked list. The LCA is where the two lists meet, found with a set or the two-pointer switch.',
    },
    {
      q: 'Time of the iterative BST LCA walk on a tree of height h?',
      options: ['O(h)', 'O(n)', 'O(h²)', 'O(n log n)'],
      answer: 0,
      explain: 'It follows one path from the root and stops at the split point.',
    },
    {
      q: 'Time and space of the recursive LCA in a plain binary tree (n nodes, height h)?',
      options: ['O(n) time, O(h) space', 'O(h) time, O(1) space', 'O(n log n) time, O(n) space', 'O(log n) time, O(h) space'],
      answer: 0,
      explain: 'Without ordering, a target may be anywhere, so it can visit every node. The recursion holds one path.',
    },
    {
      q: 'You compute the diameter by calling a separate `height()` function at every node. On a tree that is a single long chain of n nodes, this costs…',
      options: ['O(n²)', 'O(n)', 'O(n log n)', 'O(log n)'],
      answer: 0,
      explain: 'Each `height()` call walks the whole chain below it: n + (n-1) + … = O(n²). Returning height and tracking the best in one pass is O(n).',
    },
    {
      q: 'BST [6, 2, 8, 0, 4, 7, 9, null, null, 3, 5] (level order). What does `lcaBst(root, node2, node4)` return?',
      code: `TreeNode lcaBst(TreeNode root, TreeNode p, TreeNode q) {
    TreeNode cur = root;
    while (true) {
        if (p.val < cur.val && q.val < cur.val) cur = cur.left;
        else if (p.val > cur.val && q.val > cur.val) cur = cur.right;
        else return cur;
    }
}`,
      options: ['2', '6', '4', '0'],
      answer: 0,
      explain: 'At 6 both are smaller, so go left to 2. At 2, `p` equals the node, neither branch applies, and 2 is returned: a node is its own ancestor.',
    },
    {
      q: 'Tree (level order): [1, 2, null, 3, 4, 5, null, null, 6]. So 1 → left 2; 2 → 3, 4; 3 → left 5; 4 → right 6. What is `best` after `height(root)`?',
      code: `int best = 0;
int height(TreeNode node) {
    if (node == null) return 0;
    int l = height(node.left);
    int r = height(node.right);
    best = Math.max(best, l + r);
    return 1 + Math.max(l, r);
}`,
      options: ['4', '3', '5', '6'],
      answer: 0,
      explain: 'The path 5 → 3 → 2 → 4 → 6 has 4 edges and bends at 2, not the root. Through the root you only get 3.',
    },
    {
      q: 'Root 1 with left child -2 and right child 3. What does `maxPathSum` return?',
      code: `int best = Integer.MIN_VALUE;
int gain(TreeNode node) {
    if (node == null) return 0;
    int left = Math.max(0, gain(node.left));
    int right = Math.max(0, gain(node.right));
    best = Math.max(best, node.val + left + right);
    return node.val + Math.max(left, right);
}
// maxPathSum(root) calls gain(root) and returns best`,
      options: ['4', '2', '3', '1'],
      answer: 0,
      explain: 'The -2 branch is clamped to 0, so the best path is 1 + 3 = 4. Including -2 would give 2.',
    },
    {
      q: 'Tree [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4]: 4 is a descendant of 5. What does `lca(root, node5, node4)` return?',
      code: `TreeNode lca(TreeNode node, TreeNode p, TreeNode q) {
    if (node == null || node == p || node == q) return node;
    TreeNode left = lca(node.left, p, q);
    TreeNode right = lca(node.right, p, q);
    if (left != null && right != null) return node;
    return left != null ? left : right;
}`,
      options: ['5', '3', '2', '4'],
      answer: 0,
      explain: 'The search stops at 5 and returns it without looking below. The right side of 3 returns null, so 5 is passed up as the answer.',
    },
    {
      q: 'This max path sum gives the wrong answer for a single-node tree `[-3]`. Why?',
      code: `int best = 0;
int gain(TreeNode node) {
    if (node == null) return 0;
    int left = Math.max(0, gain(node.left));
    int right = Math.max(0, gain(node.right));
    best = Math.max(best, node.val + left + right);
    return node.val + Math.max(left, right);
}`,
      options: [
        '`best` starts at 0, so it returns 0 instead of -3',
        'The clamp should be `Math.min`',
        'It should return `node.val + left + right`',
        'It overflows on negative values',
      ],
      answer: 0,
      explain: 'A path must contain at least one node. Starting at `Integer.MIN_VALUE` lets -3 win.',
    },
    {
      q: 'In this max path sum, `gain` ends with `return node.val + left + right;`. For the tree [1, 2, 3, 4, 5] the correct answer is 11. What does it return?',
      options: ['15', '11', '10', '6'],
      answer: 0,
      explain: 'Node 2 reports 4 + 2 + 5 = 11 upward, a forked path. The root then adds 1 and 3 to it and records 15, a path that does not exist.',
    },
    {
      q: 'This BST LCA is called with p = 2 and q = 8 on the BST [6, 2, 8, 0, 4, 7, 9, null, null, 3, 5]. What happens?',
      code: `TreeNode cur = root;
while (true) {
    if (p.val < cur.val) cur = cur.left;
    else if (q.val > cur.val) cur = cur.right;
    else return cur;
}`,
      options: [
        'It throws a `NullPointerException`',
        'It returns 6',
        'It returns 2',
        'It loops forever',
      ],
      answer: 0,
      explain: 'It only checks `p` before going left, so it leaves the split point 6, then wanders 2 → 4 → 3 → null. Both values must be on the same side to move.',
    },
    {
      q: 'Why does max path sum clamp each child’s gain with `Math.max(0, gain(child))`?',
      options: [
        'A branch with a negative sum only lowers the total, so the path should leave it out',
        'To avoid integer overflow',
        'Because node values are always positive',
        'To make the recursion stop early',
      ],
      answer: 0,
      explain: 'Taking 0 means “do not extend into this branch”. The node itself is still counted, so negative single nodes are handled by `best`.',
    },
    {
      q: 'The plain-tree LCA returns as soon as it reaches `p`, without searching below it. Why is that safe (given both nodes exist)?',
      options: [
        'If `q` is below `p`, then `p` is the LCA anyway; if not, the other branch will find `q`',
        'Because `q` is never below `p`',
        'Because the tree is a BST',
        'Because the recursion visits `q` first',
      ],
      answer: 0,
      explain: 'Either way the answer is decided higher up or is `p` itself. This shortcut is why the algorithm assumes both nodes are in the tree.',
    },
  ],
}
