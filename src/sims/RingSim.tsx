import { useState } from 'react'
import type { SimProps } from '../types.ts'

const KEYS = Array.from({ length: 60 }, (_, i) => `user:${i + 1}`)
const COLORS = ['#e4572e', '#2e86ab', '#3bb273', '#f2a541', '#8e5ed6', '#d6457a']
const NAMES = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6']
const MAX = 2 ** 32

function fnv1a(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  // murmur3 finalizer: similar inputs like "user:1" / "user:2" land far apart
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  h ^= h >>> 16
  return h >>> 0
}

interface Point {
  pos: number
  server: string
}

function ring(servers: string[], vnodes: number): Point[] {
  return servers
    .flatMap((s) => Array.from({ length: vnodes }, (_, v) => ({ pos: fnv1a(`node/${s}/${v}`), server: s })))
    .sort((a, b) => a.pos - b.pos)
}

function ringOwners(servers: string[], vnodes: number): Record<string, string> {
  const pts = ring(servers, vnodes)
  const out: Record<string, string> = {}
  for (const k of KEYS) {
    const h = fnv1a(k)
    out[k] = (pts.find((p) => p.pos >= h) ?? pts[0]).server
  }
  return out
}

function modOwners(servers: string[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (const k of KEYS) out[k] = servers[fnv1a(k) % servers.length]
  return out
}

const moved = (a: Record<string, string>, b: Record<string, string>) => KEYS.filter((k) => a[k] !== b[k]).length

export function RingSim({ onGoal }: SimProps) {
  const [servers, setServers] = useState(['S1', 'S2', 'S3'])
  const [vnodes, setVnodes] = useState(1)
  const [last, setLast] = useState<{ ring: number; mod: number; what: string } | null>(null)

  function change(next: string[], what: string) {
    const r = moved(ringOwners(servers, vnodes), ringOwners(next, vnodes))
    const m = moved(modOwners(servers), modOwners(next))
    setServers(next)
    setLast({ ring: r, mod: m, what })
    if (r < m) onGoal()
  }

  const owners = ringOwners(servers, vnodes)
  const pts = ring(servers, vnodes)
  const color = (s: string) => COLORS[NAMES.indexOf(s)]
  const C = 150
  const R = 115
  const at = (h: number, r: number) => {
    const a = (h / MAX) * 2 * Math.PI - Math.PI / 2
    return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) }
  }
  const load = servers.map((s) => ({ s, n: KEYS.filter((k) => owners[k] === s).length }))
  const free = NAMES.find((n) => !servers.includes(n))

  return (
    <div className="sim">
      <div className="controls">
        <button className="btn primary" disabled={!free} onClick={() => free && change([...servers, free], `added ${free}`)}>
          Add server
        </button>
        <label className="toggle">
          <input
            type="checkbox"
            checked={vnodes > 1}
            onChange={(e) => {
              setVnodes(e.target.checked ? 8 : 1)
              setLast(null)
            }}
          />
          8 virtual nodes per server
        </label>
      </div>
      <div className="ring-wrap">
        <svg viewBox="0 0 300 300" className="ring-svg" role="img" aria-label="Hash ring">
          <circle cx={C} cy={C} r={R} className="ring-line" />
          {KEYS.map((k) => {
            const p = at(fnv1a(k), R - 14)
            return <circle key={k} cx={p.x} cy={p.y} r={3.2} fill={color(owners[k])} />
          })}
          {pts.map((p, i) => {
            const q = at(p.pos, R)
            return <rect key={i} x={q.x - 6} y={q.y - 6} width={12} height={12} rx={2} fill={color(p.server)} className="server-pt" />
          })}
        </svg>
        <div className="legend">
          {load.map(({ s, n }) => (
            <div key={s} className="legend-row">
              <span className="swatch" style={{ background: color(s) }} />
              <b>{s}</b>
              <span className="dim">{n} keys</span>
              <div className="meter small">
                <div style={{ width: `${(n / KEYS.length) * 100}%`, background: color(s) }} />
              </div>
              <button
                className="btn ghost tiny"
                disabled={servers.length <= 2}
                onClick={() => change(servers.filter((x) => x !== s), `removed ${s}`)}
                aria-label={`Remove ${s}`}
              >
                remove
              </button>
            </div>
          ))}
          <small className="dim">Squares = servers on the ring, dots = keys. Each key belongs to the next server clockwise.</small>
        </div>
      </div>
      {last && (
        <div className="result-card">
          <div className="plan">After you {last.what}:</div>
          <div className="compare">
            <span>consistent hashing moved</span>
            <div className="meter">
              <div style={{ width: `${(last.ring / KEYS.length) * 100}%` }} />
            </div>
            <b>{Math.round((last.ring / KEYS.length) * 100)}%</b>
            <span>hash % N would move</span>
            <div className="meter bad">
              <div style={{ width: `${(last.mod / KEYS.length) * 100}%` }} />
            </div>
            <b>{Math.round((last.mod / KEYS.length) * 100)}%</b>
          </div>
        </div>
      )}
    </div>
  )
}
