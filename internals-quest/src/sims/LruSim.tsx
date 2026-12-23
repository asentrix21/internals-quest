import { useState } from 'react'
import type { SimProps } from '../types.ts'

const KEYS = ['A', 'B', 'C', 'D', 'E', 'F']
const CAPACITY = 3

export function LruSim({ onGoal }: SimProps) {
  const [order, setOrder] = useState<string[]>([]) // most recent first
  const [hits, setHits] = useState(0)
  const [misses, setMisses] = useState(0)
  const [evictions, setEvictions] = useState(0)
  const [log, setLog] = useState<string[]>([])
  const [flash, setFlash] = useState<{ key: string; hit: boolean } | null>(null)

  function get(k: string) {
    let o = order.filter((x) => x !== k)
    let h = hits
    let e = evictions
    let line: string
    if (order.includes(k)) {
      h++
      setHits(h)
      line = `get(${k}) → HIT, move ${k} to most-recent`
    } else {
      setMisses((m) => m + 1)
      line = `get(${k}) → MISS, load ${k} from the database`
      if (o.length >= CAPACITY) {
        const evicted = o[o.length - 1]
        o = o.slice(0, -1)
        e++
        setEvictions(e)
        line += `, cache full → evict ${evicted} (least recently used)`
      }
    }
    o = [k, ...o]
    setOrder(o)
    setFlash({ key: k, hit: order.includes(k) })
    setLog((l) => [line, ...l].slice(0, 8))
    if (h >= 3 && e >= 1) onGoal()
  }

  const total = hits + misses
  return (
    <div className="sim">
      <div className="controls">
        {KEYS.map((k) => (
          <button key={k} className="btn" onClick={() => get(k)}>
            get({k})
          </button>
        ))}
        <button
          className="btn ghost"
          onClick={() => {
            setOrder([])
            setHits(0)
            setMisses(0)
            setEvictions(0)
            setLog([])
            setFlash(null)
          }}
        >
          Reset
        </button>
      </div>
      <div className="stats">
        <span>
          capacity <b>{CAPACITY}</b>
        </span>
        <span>
          hits <b>{hits}</b>
        </span>
        <span>
          misses <b>{misses}</b>
        </span>
        <span>
          evictions <b>{evictions}</b>
        </span>
        <span>
          hit rate <b>{total ? Math.round((hits / total) * 100) : 0}%</b>
        </span>
      </div>
      <div className="lru">
        <span className="dim">most recent</span>
        {Array.from({ length: CAPACITY }, (_, i) => {
          const k = order[i]
          const hot = flash && k === flash.key
          return (
            <div key={i} className={`slot ${k ? '' : 'empty'} ${hot ? (flash.hit ? 'hit' : 'miss') : ''}`}>
              {k ?? '·'}
            </div>
          )
        })}
        <span className="dim">evicted next</span>
      </div>
      <ol className="log">
        {log.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ol>
    </div>
  )
}
