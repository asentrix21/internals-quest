import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'ds-traversals',
    track: 'ds',
    module: 'ds-trees',
    title: 'Tree traversals',
    blurb: 'Pick the right walk order and write it with or without recursion',
    lesson: [
      'Every tree problem is a walk; the order decides what you know when you visit a node.',
      '- **Pre-order** (node, left, right) for copying and serializing; **in-order** (left, node, right) gives a BST in sorted order.',
      '- **Post-order** (left, right, node) when a node needs its children’s answers first: height, size, balance.',
      '- **Level order**: a queue, and freeze `queue.size()` at the start of each round to split levels.',
      '- Iterative DFS swaps the call stack for an `ArrayDeque` used with `push`/`pop`.',
      '- Serialize = pre-order with a `#` marker for every null child; read the tokens back in the same order.',
    ],
    quizSize: 5,
  },
  {
    id: 'ds-bst-ops',
    track: 'ds',
    module: 'ds-trees',
    title: 'BST operations',
    blurb: 'Search, insert, delete and validate a BST, and know the TreeMap shortcuts',
    lesson: [
      'A BST keeps left < node < right at every node, so each operation walks one path: **O(h)**.',
      '- **Delete** with two children: copy in the in-order successor (leftmost of the right subtree), then delete the successor below.',
      '- **Validate** by passing `lo`/`hi` bounds down; checking only direct children misses deep violations. Use `long` bounds.',
      '- **Kth smallest**: iterative in-order, stop at the kth pop. O(h + k).',
      '- Library version: `TreeMap` `floorKey` (≤), `ceilingKey` (≥), `lowerKey` (<), `higherKey` (>), all O(log n).',
    ],
    quizSize: 5,
  },
  {
    id: 'ds-lca',
    track: 'ds',
    module: 'ds-trees',
    title: 'Lowest common ancestor',
    blurb: 'Find the LCA in a BST or a plain tree, and reuse the post-order pattern for path problems',
    lesson: [
      'The LCA of `p` and `q` is the deepest node with both in its subtree; a node is its own ancestor.',
      '- **BST**: both smaller → go left, both larger → go right, otherwise this node. O(h), no recursion.',
      '- **Binary tree**: post-order. Return `p`/`q`/`null` upward; a node that gets non-null from both sides is the LCA.',
      '- Pattern: **return one thing, track another**. Diameter returns height and tracks `left + right`.',
      '- Max path sum returns `val + max(left, right)` (one branch), tracks `val + left + right`, clamps negatives to 0, and starts `best` at `Integer.MIN_VALUE`.',
    ],
    quizSize: 5,
  },
]
