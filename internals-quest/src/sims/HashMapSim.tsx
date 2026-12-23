import { useState } from 'react'
import type { SimProps } from '../types.ts'

// Same arithmetic as java.lang.String.hashCode() and HashMap.hash()
function javaHash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0
  return h
}
const spread = (h: number) => h ^ (h >>> 16)

const LOAD_FACTOR = 0.75
const START_CAPACITY = 8

export function HashMapSim({ onGoal }: SimProps) {
  const [cap, setCap] = useState(START_CAPACITY)
  const [keys, setKeys] = useState<string[]>([])
  const [input, setInput] = useState('')
  const [last, setLast] = useState<string | null>(null)
  const [msg, setMsg] = useState('Add a few keys and watch which bucket they land in.')

  const threshold = Math.floor(cap * LOAD_FACTOR)

  function put(list: string[]) {
    let k = [...keys]
    let c = cap
    const notes: string[] = []
    for (const key of list) {
      if (!key) continue
      if (k.includes(key)) {
        notes.push(`"${key}" already exists: put() just replaces its value.`)
        continue
      }
      k.push(key)
      if (k.length > Math.floor(c * LOAD_FACTOR)) {
        notes.push(`Size ${k.length} > threshold ${Math.floor(c * LOAD_FACTOR)} → resize ${c} → ${c * 2}. Every entry was re-bucketed.`)
        c *= 2
        onGoal()
      }
      setLast(key)
    }
    setKeys(k)
    setCap(c)
    if (notes.length) setMsg(notes.join(' '))
    else {
      const key = list[list.length - 1]
      const h = javaHash(key)
      setMsg(`"${key}".hashCode() = ${h} → spread = ${spread(h)} → bucket ${spread(h) & (c - 1)} (hash & ${c - 1})`)
    }
  }

  function reset() {
    setCap(START_CAPACITY)
    setKeys([])
    setLast(null)
    setMsg('Reset. Capacity back to 8.')
  }

  const buckets: string[][] = Array.from({ length: cap }, () => [])
  for (const k of keys) buckets[spread(javaHash(k)) & (cap - 1)].push(k)
  const collisions = buckets.filter((b) => b.length > 1).length

  return (
    <div className="sim">
      <div className="controls">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && input.trim()) {
              put([input.trim()])
              setInput('')
            }
          }}
          placeholder="key, e.g. invoice-42"
          maxLength={24}
          aria-label="Key to insert"
        />
        <button
          className="btn primary"
          disabled={!input.trim()}
          onClick={() => {
            put([input.trim()])
            setInput('')
          }}
        >
          put()
        </button>
        <button className="btn" onClick={() => put([`user${Math.floor(Math.random() * 900 + 100)}`])}>
          Random key
        </button>
        <button className="btn" onClick={() => put(['Aa', 'BB'])}>
          Add "Aa" + "BB"
        </button>
        <button className="btn ghost" onClick={reset}>
          Reset
        </button>
      </div>
      <div className="stats">
        <span>
          capacity <b>{cap}</b>
        </span>
        <span>
          size <b>{keys.length}</b>
        </span>
        <span>
          resize at <b>&gt; {threshold}</b>
        </span>
        <span>
          buckets with collisions <b>{collisions}</b>
        </span>
      </div>
      <div className="buckets">
        {buckets.map((b, i) => (
          <div key={i} className="bucket">
            <span className="bucket-i">{i}</span>
            <div className="chain">
              {b.length === 0 && <span className="empty">·</span>}
              {b.map((k, j) => (
                <span key={k} className={`chip ${k === last ? 'hot' : ''}`}>
                  {j > 0 && <span className="arrow">→</span>}
                  {k}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="sim-msg">{msg}</p>
    </div>
  )
}
