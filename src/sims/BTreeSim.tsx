import { useState } from 'react'
import type { SimProps } from '../types.ts'

const MAX_KEYS = 3 // tiny pages so splits happen quickly; real pages hold hundreds

interface Node {
  leaf: boolean
  keys: number[]
  children: Node[]
}
interface Split {
  sep: number
  right: Node
}

function insertInto(node: Node, key: number): Split | null {
  if (node.leaf) {
    node.keys.push(key)
    node.keys.sort((a, b) => a - b)
    if (node.keys.length <= MAX_KEYS) return null
    const mid = Math.ceil(node.keys.length / 2)
    const right: Node = { leaf: true, keys: node.keys.slice(mid), children: [] }
    node.keys = node.keys.slice(0, mid)
    return { sep: right.keys[0], right } // leaf split: separator is COPIED up
  }
  let i = 0
  while (i < node.keys.length && key >= node.keys[i]) i++
  const s = insertInto(node.children[i], key)
  if (!s) return null
  node.keys.splice(i, 0, s.sep)
  node.children.splice(i + 1, 0, s.right)
  if (node.keys.length <= MAX_KEYS) return null
  const mid = Math.floor(node.keys.length / 2)
  const sep = node.keys[mid]
  const right: Node = { leaf: false, keys: node.keys.slice(mid + 1), children: node.children.slice(mid + 1) }
  node.keys = node.keys.slice(0, mid)
  node.children = node.children.slice(0, mid + 1)
  return { sep, right } // internal split: separator MOVES up
}

function contains(root: Node, key: number): boolean {
  let n = root
  while (!n.leaf) {
    let i = 0
    while (i < n.keys.length && key >= n.keys[i]) i++
    n = n.children[i]
  }
  return n.keys.includes(key)
}

function searchPath(root: Node, key: number): Node[] {
  const path = [root]
  let n = root
  while (!n.leaf) {
    let i = 0
    while (i < n.keys.length && key >= n.keys[i]) i++
    n = n.children[i]
    path.push(n)
  }
  return path
}

function clone(n: Node): Node {
  return { leaf: n.leaf, keys: [...n.keys], children: n.children.map(clone) }
}

// returns a new tree; the old one is left untouched
function withKey(root: Node, key: number): Node {
  const copy = clone(root)
  const s = insertInto(copy, key)
  return s ? { leaf: false, keys: [s.sep], children: [copy, s.right] } : copy
}

const EMPTY: Node = { leaf: true, keys: [], children: [] }

function height(n: Node): number {
  return n.leaf ? 1 : 1 + height(n.children[0])
}

interface Box {
  x: number
  y: number
  w: number
}
const KEY_W = 28
const GAP = 14
const ROW_H = 74

function layout(root: Node) {
  const boxes = new Map<Node, Box>()
  const leaves: Node[] = []
  let cursor = 10
  const widthOf = (n: Node) => Math.max(1, n.keys.length) * KEY_W + 8
  function walk(n: Node, depth: number): number {
    const w = widthOf(n)
    let cx: number
    if (n.leaf) {
      cx = cursor + w / 2
      cursor += w + GAP
      leaves.push(n)
    } else {
      const centers = n.children.map((c) => walk(c, depth + 1))
      cx = (centers[0] + centers[centers.length - 1]) / 2
    }
    boxes.set(n, { x: cx - w / 2, y: 14 + depth * ROW_H, w })
    return cx
  }
  walk(root, 0)
  return { boxes, leaves, width: Math.max(cursor, 300) }
}

export function BTreeSim({ onGoal }: SimProps) {
  const [root, setRoot] = useState<Node>(EMPTY)
  const [input, setInput] = useState('')
  const [path, setPath] = useState<Node[]>([])
  const [msg, setMsg] = useState('Insert keys. A page holds at most 3 keys here, so the 4th forces a split.')

  function insert(key: number) {
    if (!Number.isFinite(key)) return
    if (contains(root, key)) {
      setMsg(`${key} is already in the tree.`)
      return
    }
    const before = height(root)
    const next = withKey(root, key)
    const after = height(next)
    setRoot(next)
    setPath([])
    setMsg(
      after > before
        ? `Inserted ${key}. The root split, so the tree grew to ${after} levels. It only ever grows from the top, so every leaf stays at the same depth.`
        : `Inserted ${key}.`,
    )
  }

  function search(key: number) {
    if (!Number.isFinite(key)) return
    const p = searchPath(root, key)
    setPath(p)
    const found = p[p.length - 1].keys.includes(key)
    setMsg(`search(${key}): ${found ? 'found' : 'not found'} after reading ${p.length} page${p.length > 1 ? 's' : ''} (one per level).`)
    if (height(root) >= 3) onGoal()
  }

  function insertMany() {
    let next = root
    for (let i = 0; i < 6; i++) {
      let k: number
      do k = Math.floor(Math.random() * 99) + 1
      while (contains(next, k))
      next = withKey(next, k)
    }
    setRoot(next)
    setPath([])
    setMsg(`Inserted 6 random keys. Height is now ${height(next)}.`)
  }

  const { boxes, leaves, width } = layout(root)
  const h = height(root)
  const total = leaves.reduce((s, l) => s + l.keys.length, 0)
  const val = Number(input)

  return (
    <div className="sim">
      <div className="controls">
        <input
          type="number"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && input !== '') {
              insert(val)
              setInput('')
            }
          }}
          placeholder="key"
          aria-label="Key"
          style={{ width: 90 }}
        />
        <button className="btn primary" disabled={input === ''} onClick={() => (insert(val), setInput(''))}>
          Insert
        </button>
        <button className="btn" disabled={input === '' || total === 0} onClick={() => search(val)}>
          Search
        </button>
        <button className="btn" onClick={insertMany} disabled={total > 60}>
          +6 random
        </button>
        <button
          className="btn ghost"
          onClick={() => {
            setRoot(EMPTY)
            setPath([])
            setMsg('Reset.')
          }}
        >
          Reset
        </button>
      </div>
      <div className="stats">
        <span>
          keys <b>{total}</b>
        </span>
        <span>
          height <b>{h}</b>
        </span>
        <span>
          leaf pages <b>{leaves.length}</b>
        </span>
      </div>
      <div className="scroll-x">
        <svg width={width} height={h * ROW_H + 10} className="tree-svg" role="img" aria-label="B+ tree">
          {[...boxes.entries()].map(([n, b]) =>
            n.children.map((c, i) => {
              const cb = boxes.get(c)!
              const px = b.x + 4 + (i / Math.max(1, n.keys.length)) * (b.w - 8)
              return <line key={`${b.x}-${i}`} x1={px} y1={b.y + 26} x2={cb.x + cb.w / 2} y2={cb.y} className={path.includes(c) ? 'edge hot' : 'edge'} />
            }),
          )}
          {leaves.slice(1).map((l, i) => {
            const a = boxes.get(leaves[i])!
            const b = boxes.get(l)!
            return <line key={`ll${i}`} x1={a.x + a.w} y1={a.y + 13} x2={b.x} y2={b.y + 13} className="edge dashed" />
          })}
          {[...boxes.entries()].map(([n, b], i) => (
            <g key={i}>
              <rect x={b.x} y={b.y} width={b.w} height={26} rx={5} className={path.includes(n) ? 'page hot' : n.leaf ? 'page leaf' : 'page'} />
              {n.keys.length === 0 && (
                <text x={b.x + b.w / 2} y={b.y + 18} textAnchor="middle" className="node-text dim">
                  ·
                </text>
              )}
              {n.keys.map((k, j) => (
                <text key={k} x={b.x + 4 + j * KEY_W + KEY_W / 2} y={b.y + 18} textAnchor="middle" className="node-text">
                  {k}
                </text>
              ))}
            </g>
          ))}
        </svg>
      </div>
      <p className="sim-msg">{msg}</p>
      <small className="dim">Grey pages are internal (separator keys); tinted pages are leaves, linked left-to-right for range scans.</small>
    </div>
  )
}
