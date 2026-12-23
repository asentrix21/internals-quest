import { useState } from 'react'
import type { Drill } from '../data/drills.ts'
import type { DrillResult } from '../practice.ts'
import { Markdown } from './Markdown.tsx'

interface Props {
  drill: Drill
  best: DrillResult | undefined
  onScore: (score: number, total: number) => void
  onBack: () => void
}

// Notes are a per-device draft: kept in this browser so a refresh doesn't lose them.
const notesKey = (id: string) => `internals-quest:drill-notes:${id}`

function loadNotes(id: string): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(notesKey(id)) ?? '[]')
    return Array.isArray(v) ? v.map((x) => (typeof x === 'string' ? x : '')) : []
  } catch {
    return []
  }
}

export function DrillView({ drill, best, onScore, onBack }: Props) {
  const [step, setStep] = useState(0)
  const [revealed, setRevealed] = useState<boolean[]>([])
  const [hints, setHints] = useState<boolean[]>([])
  const [notes, setNotes] = useState<string[]>(() => loadNotes(drill.id))
  const [checked, setChecked] = useState<boolean[]>([])
  const [scored, setScored] = useState(false)
  const total = drill.steps.reduce((n, s) => n + s.minutes, 0)
  const atRubric = step === drill.steps.length

  function writeNote(i: number, text: string) {
    const next = [...notes]
    next[i] = text
    setNotes(next)
    try {
      localStorage.setItem(notesKey(drill.id), JSON.stringify(next))
    } catch {
      // storage blocked; notes last for this visit
    }
  }

  const set = (arr: boolean[], i: number, v: boolean) => {
    const next = [...arr]
    next[i] = v
    return next
  }

  return (
    <main className="level">
      <button className="btn ghost back" onClick={onBack}>
        ← Practice
      </button>
      <header className="level-head">
        <div className="eyebrow">System design drill · {total} min</div>
        <h1>{drill.title}</h1>
        <p className="dim">{drill.brief}</p>
        {best && (
          <p className="dim">
            Your best: {best.best}/{best.total}
          </p>
        )}
      </header>

      <ol className="drill-steps" aria-label="Steps">
        {drill.steps.map((s, i) => (
          <li key={s.title}>
            <button className={`step-dot ${i === step ? 'on' : ''} ${revealed[i] ? 'done' : ''}`} onClick={() => setStep(i)} aria-label={`Step ${i + 1}: ${s.title}`}>
              {i + 1}
            </button>
          </li>
        ))}
        <li>
          <button className={`step-dot ${atRubric ? 'on' : ''}`} onClick={() => setStep(drill.steps.length)} aria-label="Score yourself">
            ✓
          </button>
        </li>
      </ol>

      {!atRubric ? (
        (() => {
          const s = drill.steps[step]
          return (
            <section className="panel">
              <h2>
                <span className="step-no">{step + 1}</span> {s.title} <span className="dim drill-min">~{s.minutes} min</span>
              </h2>
              <p>{s.prompt}</p>
              <label className="dim" htmlFor={`note-${step}`}>
                Your answer (saved on this device)
              </label>
              <textarea
                id={`note-${step}`}
                className="drill-notes"
                rows={6}
                value={notes[step] ?? ''}
                onChange={(e) => writeNote(step, e.target.value)}
                placeholder="Write it as you'd say it to the interviewer…"
              />
              <div className="controls">
                <button className="btn ghost tiny" onClick={() => setHints(set(hints, step, !hints[step]))}>
                  {hints[step] ? 'Hide hints' : 'Show hints'}
                </button>
                <button className="btn" onClick={() => setRevealed(set(revealed, step, true))} disabled={revealed[step]}>
                  Compare with the model answer
                </button>
              </div>
              {hints[step] && (
                <ul className="dim">
                  {s.hints.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              )}
              {revealed[step] && (
                <div className="model-answer">
                  <Markdown text={s.model} />
                </div>
              )}
              <div className="controls drill-nav">
                <button className="btn ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>
                  ← Back
                </button>
                <button className="btn primary" onClick={() => setStep(step + 1)}>
                  {step + 1 < drill.steps.length ? 'Next step →' : 'Score yourself →'}
                </button>
              </div>
            </section>
          )
        })()
      ) : (
        <section className="panel">
          <h2>Score yourself</h2>
          <p className="dim">Tick what you covered without looking at the model answers. Be strict: interviewers are.</p>
          <ul className="rubric">
            {drill.rubric.map((r, i) => (
              <li key={r}>
                <label>
                  <input type="checkbox" checked={!!checked[i]} onChange={(e) => setChecked(set(checked, i, e.target.checked))} /> {r}
                </label>
              </li>
            ))}
          </ul>
          {scored ? (
            <p className="sim-msg ok">
              Saved: {checked.filter(Boolean).length}/{drill.rubric.length}. Redo this drill in a week and aim higher.
            </p>
          ) : (
            <button
              className="btn primary"
              onClick={() => {
                onScore(checked.filter(Boolean).length, drill.rubric.length)
                setScored(true)
              }}
            >
              Save my score ({checked.filter(Boolean).length}/{drill.rubric.length})
            </button>
          )}
        </section>
      )}
    </main>
  )
}
