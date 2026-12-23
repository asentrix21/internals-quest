import { useEffect, useRef, useState } from 'react'
import type { SimProps } from '../types.ts'

const CAPACITY = 5
const REFILL_PER_SEC = 1

interface Hit {
  at: number
  ok: boolean
}

export function BucketSim({ onGoal }: SimProps) {
  const tokens = useRef(CAPACITY)
  const lastRefill = useRef(0)
  const seen429 = useRef(false)
  const started = useRef(0)
  const [shown, setShown] = useState(CAPACITY)
  const [hits, setHits] = useState<Hit[]>([])

  useEffect(() => {
    lastRefill.current = performance.now()
    started.current = performance.now()
    const id = setInterval(() => {
      refill()
      setShown(tokens.current)
    }, 100)
    return () => clearInterval(id)
  }, [])

  function refill() {
    const now = performance.now()
    tokens.current = Math.min(CAPACITY, tokens.current + ((now - lastRefill.current) / 1000) * REFILL_PER_SEC)
    lastRefill.current = now
  }

  function send(n: number) {
    refill()
    const batch: Hit[] = []
    for (let i = 0; i < n; i++) {
      const ok = tokens.current >= 1
      if (ok) tokens.current -= 1
      batch.push({ at: performance.now() - started.current, ok })
      if (!ok) seen429.current = true
      else if (seen429.current) onGoal()
    }
    setHits((h) => [...batch.reverse(), ...h].slice(0, 14))
    setShown(tokens.current)
  }

  const t = shown
  const ok = hits.filter((h) => h.ok).length
  return (
    <div className="sim">
      <div className="controls">
        <button className="btn primary" onClick={() => send(1)}>
          Send 1 request
        </button>
        <button className="btn" onClick={() => send(8)}>
          Burst ×8
        </button>
        <button className="btn ghost" onClick={() => setHits([])}>
          Clear log
        </button>
      </div>
      <div className="bucket-viz">
        <div className="tokens" aria-label={`${t.toFixed(1)} tokens`}>
          {Array.from({ length: CAPACITY }, (_, i) => {
            const fill = Math.max(0, Math.min(1, t - i))
            return (
              <div key={i} className="token">
                <div style={{ height: `${fill * 100}%` }} />
              </div>
            )
          })}
        </div>
        <div>
          <div className="counter">{t.toFixed(1)}</div>
          <div className="dim">
            tokens · capacity {CAPACITY} · refill {REFILL_PER_SEC}/s
          </div>
        </div>
      </div>
      <div className="stats">
        <span>
          shown <b>{hits.length}</b>
        </span>
        <span>
          200 OK <b>{ok}</b>
        </span>
        <span>
          429 <b>{hits.length - ok}</b>
        </span>
      </div>
      <div className="hits">
        {hits.map((h, i) => (
          <span key={i} className={`hit ${h.ok ? 'ok' : 'bad'}`}>
            {h.ok ? '200' : '429'} <small>{(h.at / 1000).toFixed(1)}s</small>
          </span>
        ))}
      </div>
    </div>
  )
}
