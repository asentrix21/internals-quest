import { useState } from 'react'
import type { SimProps } from '../types.ts'

type Phase = 'read' | 'add' | 'write' | 'done'
interface T {
  phase: Phase
  local: number | null
}
type Name = 'T1' | 'T2'

const fresh = (): Record<Name, T> => ({ T1: { phase: 'read', local: null }, T2: { phase: 'read', local: null } })

export function RaceSim({ onGoal }: SimProps) {
  const [threads, setThreads] = useState(fresh)
  const [counter, setCounter] = useState(0)
  const [lock, setLock] = useState<Name | null>(null)
  const [sync, setSync] = useState(false)
  const [log, setLog] = useState<string[]>([])

  const finished = threads.T1.phase === 'done' && threads.T2.phase === 'done'

  function step(name: Name) {
    const t = threads[name]
    const next = { ...threads }
    const line: string[] = []
    let c = counter
    let l = lock
    if (t.phase === 'read') {
      if (sync) l = name
      next[name] = { phase: 'add', local: c }
      line.push(`${name} ${sync ? 'locks, ' : ''}READ counter → local = ${c}`)
    } else if (t.phase === 'add') {
      next[name] = { phase: 'write', local: (t.local ?? 0) + 1 }
      line.push(`${name} ADD → local = ${(t.local ?? 0) + 1}`)
    } else if (t.phase === 'write') {
      c = t.local ?? 0
      next[name] = { phase: 'done', local: t.local }
      if (sync) l = null
      line.push(`${name} WRITE counter = ${c}${sync ? ', unlocks' : ''}`)
    }
    setThreads(next)
    setCounter(c)
    setLock(l)
    setLog((old) => [...old, ...line])
    if (next.T1.phase === 'done' && next.T2.phase === 'done' && c < 2 && !sync) onGoal()
  }

  function reset(nextSync = sync) {
    setThreads(fresh())
    setCounter(0)
    setLock(null)
    setSync(nextSync)
    setLog([])
  }

  const blocked = (n: Name) => sync && lock !== null && lock !== n

  return (
    <div className="sim">
      <div className="controls">
        <label className="toggle">
          <input type="checkbox" checked={sync} onChange={(e) => reset(e.target.checked)} />
          <code>synchronized</code> block around <code>count++</code>
        </label>
        <button className="btn ghost" onClick={() => reset()}>
          Reset
        </button>
      </div>
      <div className="race">
        {(['T1', 'T2'] as Name[]).map((n) => {
          const t = threads[n]
          return (
            <div key={n} className={`thread ${blocked(n) ? 'blocked' : ''}`}>
              <div className="thread-name">Thread {n.slice(1)}</div>
              <div className="steps">
                {(['read', 'add', 'write'] as Phase[]).map((p) => (
                  <span key={p} className={`step ${t.phase === p ? 'current' : ''} ${stepDone(t.phase, p) ? 'done' : ''}`}>
                    {p.toUpperCase()}
                  </span>
                ))}
              </div>
              <div className="local">local = {t.local ?? '–'}</div>
              <button className="btn primary" disabled={t.phase === 'done' || blocked(n)} onClick={() => step(n)}>
                {t.phase === 'done' ? 'Done' : blocked(n) ? 'Waiting for lock…' : `Step ${n}`}
              </button>
            </div>
          )
        })}
        <div className="shared">
          <div className="dim">shared counter</div>
          <div className="counter">{counter}</div>
          <div className="dim">lock: {lock ?? 'free'}</div>
        </div>
      </div>
      {finished && (
        <p className={`sim-msg ${counter < 2 ? 'bad' : 'ok'}`}>
          {counter < 2
            ? `Two increments ran, but counter = ${counter}. That's a lost update.`
            : sync
              ? 'counter = 2. With the lock, the read-add-write steps could not interleave.'
              : 'counter = 2, you ran them one after another. Try interleaving: READ on both threads first.'}
        </p>
      )}
      <ol className="log">
        {log.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ol>
    </div>
  )
}

function stepDone(phase: Phase, p: Phase): boolean {
  const order: Phase[] = ['read', 'add', 'write', 'done']
  return order.indexOf(phase) > order.indexOf(p)
}
