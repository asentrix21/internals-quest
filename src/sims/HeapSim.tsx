import { useEffect, useState } from 'react'
import type { SimProps } from '../types.ts'

export function HeapSim({ onGoal }: SimProps) {
  const [heap, setHeap] = useState<number[]>([])
  const [input, setInput] = useState('')
  const [moved, setMoved] = useState<number[]>([])
  const [log, setLog] = useState<string[]>([])
  const [pops, setPops] = useState(0)
  const [maxSize, setMaxSize] = useState(0)

  useEffect(() => {
    if (pops >= 3 && maxSize >= 5) onGoal()
  }, [pops, maxSize, onGoal])

  function insert(v: number) {
    if (heap.length >= 15) {
      setLog((l) => [`Heap is full for this demo (15 nodes). Pop some first.`, ...l])
      return
    }
    const a = [...heap, v]
    let i = a.length - 1
    const touched = [i]
    const notes = [`insert ${v} at index ${i}`]
    while (i > 0) {
      const p = (i - 1) >> 1
      if (a[p] <= a[i]) break
      notes.push(`sift up: ${a[i]} < parent ${a[p]} → swap`)
      ;[a[p], a[i]] = [a[i], a[p]]
      i = p
      touched.push(i)
    }
    setHeap(a)
    setMoved(touched)
    setMaxSize((m) => Math.max(m, a.length))
    setLog((l) => [notes.join(' · '), ...l].slice(0, 8))
  }

  function pop() {
    if (!heap.length) return
    const a = [...heap]
    const min = a[0]
    const last = a.pop() as number
    const notes = [`poll() → ${min}`]
    const touched: number[] = []
    if (a.length) {
      a[0] = last
      notes.push(`move last (${last}) to root`)
      let i = 0
      touched.push(0)
      for (;;) {
        const l = 2 * i + 1
        const r = l + 1
        let s = i
        if (l < a.length && a[l] < a[s]) s = l
        if (r < a.length && a[r] < a[s]) s = r
        if (s === i) break
        notes.push(`sift down: swap ${a[i]} with smaller child ${a[s]}`)
        ;[a[i], a[s]] = [a[s], a[i]]
        i = s
        touched.push(i)
      }
    }
    setHeap(a)
    setMoved(touched)
    setPops((p) => p + 1)
    setLog((l) => [notes.join(' · '), ...l].slice(0, 8))
  }

  const W = 560
  const pos = (i: number) => {
    const level = Math.floor(Math.log2(i + 1))
    const count = 2 ** level
    const k = i - (count - 1)
    return { x: ((k + 0.5) * W) / count, y: 30 + level * 62 }
  }
  const levels = heap.length ? Math.floor(Math.log2(heap.length)) + 1 : 1

  return (
    <div className="sim">
      <div className="controls">
        <input
          type="number"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && input !== '') {
              insert(Number(input))
              setInput('')
            }
          }}
          placeholder="number"
          aria-label="Number to insert"
          style={{ width: 110 }}
        />
        <button
          className="btn primary"
          disabled={input === ''}
          onClick={() => {
            insert(Number(input))
            setInput('')
          }}
        >
          offer()
        </button>
        <button className="btn" onClick={() => insert(Math.floor(Math.random() * 99) + 1)}>
          Random
        </button>
        <button className="btn" onClick={pop} disabled={!heap.length}>
          poll() min
        </button>
        <button
          className="btn ghost"
          onClick={() => {
            setHeap([])
            setMoved([])
            setLog([])
          }}
        >
          Clear
        </button>
      </div>
      <div className="stats">
        <span>
          size <b>{heap.length}</b>
        </span>
        <span>
          min <b>{heap.length ? heap[0] : '–'}</b>
        </span>
        <span>
          pops <b>{pops}</b>
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${levels * 62 + 10}`} className="tree-svg" role="img" aria-label="Heap as a tree">
        {heap.map((_, i) => {
          if (i === 0) return null
          const a = pos(i)
          const b = pos((i - 1) >> 1)
          return <line key={`l${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="edge" />
        })}
        {heap.map((v, i) => {
          const { x, y } = pos(i)
          return (
            <g key={`n${i}`}>
              <circle cx={x} cy={y} r={17} className={moved.includes(i) ? 'node hot' : 'node'} />
              <text x={x} y={y + 5} textAnchor="middle" className="node-text">
                {v}
              </text>
            </g>
          )
        })}
        {!heap.length && (
          <text x={W / 2} y={36} textAnchor="middle" className="node-text dim">
            empty heap
          </text>
        )}
      </svg>
      <div className="array-row" aria-label="Backing array">
        {heap.map((v, i) => (
          <div key={i} className={`cell ${moved.includes(i) ? 'hot' : ''}`}>
            <span>{v}</span>
            <small>[{i}]</small>
          </div>
        ))}
      </div>
      <ol className="log">
        {log.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ol>
    </div>
  )
}
