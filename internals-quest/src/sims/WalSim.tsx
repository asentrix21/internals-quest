import { useState } from 'react'
import type { SimProps } from '../types.ts'

type Acct = 'A' | 'B'
interface Entry {
  tx: number
  text: string
  kind: 'BEGIN' | 'UPDATE' | 'COMMIT'
  key?: Acct
  value?: number
}
interface Step {
  label: string
  run: (s: World) => World
}
interface World {
  disk: Record<Acct, number>
  log: Entry[]
  acked: boolean
}

const AMOUNT = 30
const START: World = { disk: { A: 100, B: 100 }, log: [], acked: false }

function buildSteps(wal: boolean, tx: number, a: number, b: number): Step[] {
  const write = (k: Acct, v: number) => (s: World): World => ({ ...s, disk: { ...s.disk, [k]: v } })
  const append = (e: Entry, acked = false) => (s: World): World => ({ ...s, log: [...s.log, e], acked: s.acked || acked })
  if (!wal) {
    return [
      { label: `Write page A = ${a - AMOUNT}`, run: write('A', a - AMOUNT) },
      { label: `Write page B = ${b + AMOUNT}`, run: (s) => ({ ...write('B', b + AMOUNT)(s), acked: true }) },
    ]
  }
  return [
    { label: `Log: BEGIN T${tx}`, run: append({ tx, kind: 'BEGIN', text: `BEGIN T${tx}` }) },
    { label: `Log: T${tx} A ${a} → ${a - AMOUNT}`, run: append({ tx, kind: 'UPDATE', key: 'A', value: a - AMOUNT, text: `T${tx} UPDATE A ${a} → ${a - AMOUNT}` }) },
    { label: `Log: T${tx} B ${b} → ${b + AMOUNT}`, run: append({ tx, kind: 'UPDATE', key: 'B', value: b + AMOUNT, text: `T${tx} UPDATE B ${b} → ${b + AMOUNT}` }) },
    { label: `Log: COMMIT T${tx} + fsync`, run: append({ tx, kind: 'COMMIT', text: `COMMIT T${tx}` }, true) },
    { label: `Checkpoint: write page A = ${a - AMOUNT}`, run: write('A', a - AMOUNT) },
    { label: `Checkpoint: write page B = ${b + AMOUNT}`, run: write('B', b + AMOUNT) },
  ]
}

export function WalSim({ onGoal }: SimProps) {
  const [wal, setWal] = useState(true)
  const [world, setWorld] = useState<World>(START)
  const [steps, setSteps] = useState<Step[]>([])
  const [idx, setIdx] = useState(0)
  const [tx, setTx] = useState(1)
  const [crashed, setCrashed] = useState(false)
  const [midTx, setMidTx] = useState(false)
  const [msg, setMsg] = useState('Start a transfer of 30 from A to B, step through it, and pull the plug whenever you like.')

  const running = steps.length > 0 && idx < steps.length
  const total = world.disk.A + world.disk.B

  function start() {
    if (world.disk.A < AMOUNT) {
      setMsg('A has less than 30. Reset to start again.')
      return
    }
    setWorld((w) => ({ ...w, log: [], acked: false })) // older entries are already on the data pages
    setSteps(buildSteps(wal, tx, world.disk.A, world.disk.B))
    setIdx(0)
    setTx((t) => t + 1)
    setMsg(`Transfer T${tx} started.`)
  }

  function next() {
    const s = steps[idx]
    const w = s.run(world)
    setWorld(w)
    setIdx(idx + 1)
    if (idx + 1 === steps.length) setMsg(`Transfer done. A + B = ${w.disk.A + w.disk.B}.`)
    else if (w.acked && !world.acked) setMsg('COMMIT is on disk, so the client is told "transfer complete". The data pages haven’t been written yet.')
    else setMsg(s.label)
  }

  function crash() {
    setCrashed(true)
    setMidTx(running && idx > 0)
    setSteps([])
    setIdx(0)
    setMsg('💥 Power lost. Memory is gone; only the data pages and the log on disk survive.')
  }

  function recover() {
    setCrashed(false)
    if (!wal) {
      setMsg(`No log to replay. The disk says A + B = ${total}. ${total !== 200 ? 'Money vanished, and nothing can say which write was missing.' : ''}`)
      return
    }
    const committed = new Set(world.log.filter((e) => e.kind === 'COMMIT').map((e) => e.tx))
    const disk = { ...world.disk }
    const notes: string[] = []
    for (const e of world.log) {
      if (e.kind !== 'UPDATE' || !e.key || e.value === undefined) continue
      if (committed.has(e.tx)) {
        disk[e.key] = e.value
        notes.push(`redo T${e.tx}: ${e.key} = ${e.value}`)
      }
    }
    const uncommitted = [...new Set(world.log.map((e) => e.tx))].filter((t) => !committed.has(t))
    uncommitted.forEach((t) => notes.push(`T${t} has no COMMIT → discarded`))
    setWorld({ disk, log: [], acked: false })
    const t = disk.A + disk.B
    setMsg(`Recovery replayed the log: ${notes.join('; ') || 'nothing to do'}. A + B = ${t}.`)
    if (midTx && t === 200) onGoal()
  }

  function reset(nextWal = wal) {
    setWal(nextWal)
    setWorld(START)
    setSteps([])
    setIdx(0)
    setCrashed(false)
    setMidTx(false)
    setMsg('Reset: A = 100, B = 100.')
  }

  return (
    <div className="sim">
      <div className="controls">
        <label className="toggle">
          <input type="checkbox" checked={wal} onChange={(e) => reset(e.target.checked)} disabled={running} />
          Write-ahead log
        </label>
        <button className="btn primary" onClick={start} disabled={running || crashed}>
          Start transfer
        </button>
        <button className="btn" onClick={next} disabled={!running || crashed}>
          Next step
        </button>
        <button className="btn danger" onClick={crash} disabled={crashed}>
          💥 Crash
        </button>
        <button className="btn" onClick={recover} disabled={!crashed}>
          Restart + recover
        </button>
        <button className="btn ghost" onClick={() => reset()}>
          Reset
        </button>
      </div>
      <div className="wal">
        <div className="wal-col">
          <div className="dim">data pages (disk)</div>
          <div className="accounts">
            <div className="acct">
              A<b>{world.disk.A}</b>
            </div>
            <div className="acct">
              B<b>{world.disk.B}</b>
            </div>
          </div>
          <div className={`total ${total === 200 ? 'ok' : 'bad'}`}>A + B = {total}</div>
          <div className="dim">client told done: {world.acked ? 'yes ✅' : 'no'}</div>
        </div>
        <div className="wal-col">
          <div className="dim">{wal ? 'write-ahead log (disk, append-only)' : 'no log'}</div>
          <ol className="log wal-log">
            {world.log.map((e, i) => (
              <li key={i} className={e.kind === 'COMMIT' ? 'commit' : ''}>
                {e.text}
              </li>
            ))}
          </ol>
          {wal && !world.log.length && <div className="dim">empty</div>}
        </div>
        <div className="wal-col">
          <div className="dim">plan</div>
          <ol className="log">
            {steps.map((s, i) => (
              <li key={i} className={i < idx ? 'done' : i === idx ? 'current' : ''}>
                {s.label}
              </li>
            ))}
          </ol>
        </div>
      </div>
      <p className={`sim-msg ${crashed ? 'bad' : ''}`}>{msg}</p>
    </div>
  )
}
