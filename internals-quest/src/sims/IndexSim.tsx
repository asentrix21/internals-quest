import { useState } from 'react'
import type { SimProps } from '../types.ts'

const SIZES = [1_000, 100_000, 10_000_000]
const ROWS_PER_PAGE = 100
const FANOUT = 500
const MS_PER_PAGE = 0.05 // rough model: mix of cached and disk reads

type Query = 'like' | 'eq'

const SAMPLE = [
  { id: 1, phone: '(555) 010-2231', norm: '5550102231' },
  { id: 2, phone: '555.010.4410', norm: '5550104410' },
  { id: 3, phone: '+1 555 010 7781', norm: '15550107781' },
  { id: 4, phone: '555-010-1234', norm: '5550101234' },
]

interface Run {
  size: number
  plan: string
  pages: number
  ms: number
}

export function IndexSim({ onGoal }: SimProps) {
  const [size, setSize] = useState(SIZES[0])
  const [indexed, setIndexed] = useState(false)
  const [query, setQuery] = useState<Query>('like')
  const [runs, setRuns] = useState<Run[]>([])

  const sql =
    query === 'like'
      ? "SELECT * FROM staff WHERE phone LIKE '%0101234';"
      : "SELECT * FROM staff WHERE phone_normalized = '5550101234';"

  function run() {
    const fullPages = Math.ceil(size / ROWS_PER_PAGE)
    const depth = Math.max(1, Math.ceil(Math.log(size) / Math.log(FANOUT)))
    const seek = indexed && query === 'eq'
    const pages = seek ? depth + 1 : fullPages
    const plan = seek
      ? `INDEX SEEK idx_phone_normalized (B+ tree depth ${depth}) + 1 row lookup`
      : indexed
        ? "FULL TABLE SCAN: the leading '%' means the index's sort order can't be used"
        : 'FULL TABLE SCAN: no index on this column'
    const r = { size, plan, pages, ms: pages * MS_PER_PAGE }
    setRuns((old) => [r, ...old].slice(0, 6))
    if (size === SIZES[2] && pages < 10) onGoal()
  }

  const latest = runs[0]
  const worst = Math.ceil(size / ROWS_PER_PAGE)

  return (
    <div className="sim">
      <table className="mini-table">
        <thead>
          <tr>
            <th>id</th>
            <th>phone (as typed)</th>
            <th>phone_normalized</th>
          </tr>
        </thead>
        <tbody>
          {SAMPLE.map((r) => (
            <tr key={r.id}>
              <td>{r.id}</td>
              <td>{r.phone}</td>
              <td>{r.norm}</td>
            </tr>
          ))}
          <tr>
            <td colSpan={3} className="dim">
              … {size.toLocaleString()} rows in total (synthetic data)
            </td>
          </tr>
        </tbody>
      </table>
      <div className="controls">
        <label>
          Table size{' '}
          <select value={size} onChange={(e) => setSize(Number(e.target.value))}>
            {SIZES.map((s) => (
              <option key={s} value={s}>
                {s.toLocaleString()} rows
              </option>
            ))}
          </select>
        </label>
        <label>
          Query{' '}
          <select value={query} onChange={(e) => setQuery(e.target.value as Query)}>
            <option value="like">LIKE '%…' on raw phone</option>
            <option value="eq">= on normalized phone</option>
          </select>
        </label>
        <label className="toggle">
          <input type="checkbox" checked={indexed} onChange={(e) => setIndexed(e.target.checked)} />
          B+ tree index on phone_normalized
        </label>
      </div>
      <pre className="code">{sql}</pre>
      <button className="btn primary" onClick={run}>
        Run EXPLAIN + query
      </button>
      {latest && (
        <div className="result-card">
          <div className="plan">{latest.plan}</div>
          <div className="stats">
            <span>
              pages read <b>{latest.pages.toLocaleString()}</b>
            </span>
            <span>
              ≈ time <b>{latest.ms < 1 ? `${latest.ms.toFixed(2)} ms` : latest.ms < 1000 ? `${Math.round(latest.ms)} ms` : `${(latest.ms / 1000).toFixed(1)} s`}</b>
            </span>
          </div>
          <div className="meter" aria-hidden="true">
            <div style={{ width: `${Math.max(0.5, (latest.pages / Math.max(worst, latest.pages)) * 100)}%` }} />
          </div>
          <small className="dim">bar = pages read vs a full scan of this table · model: {ROWS_PER_PAGE} rows/page, {FANOUT} keys per index page, {MS_PER_PAGE} ms/page</small>
        </div>
      )}
      {runs.length > 1 && (
        <ol className="log">
          {runs.slice(1).map((r, i) => (
            <li key={i}>
              {r.size.toLocaleString()} rows · {r.pages.toLocaleString()} pages · {r.plan.split(':')[0]}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
