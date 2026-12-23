import { useState } from 'react'
import { MODULES } from '../data/modules.ts'
import { ALL_PROBLEMS, PROBLEMS } from '../data/problems.ts'
import type { Difficulty } from '../data/problems.ts'
import type { PracticeState } from '../practice.ts'

interface Props {
  practice: PracticeState
  onToggle: (slug: string) => void
}

const LEVELS: Difficulty[] = ['Easy', 'Medium', 'Hard']

export function ProblemsView({ practice, onToggle }: Props) {
  const [hideSolved, setHideSolved] = useState(false)
  const solved = (slug: string) => !!practice.solved[slug]
  const modules = MODULES.filter((m) => PROBLEMS[m.id]?.length)

  return (
    <main className="map">
      <section className="hero">
        <h1>Coding problems</h1>
        <p className="dim">
          The NeetCode 150, grouped by pattern. Aim for one or two a day: give each one 25–40 minutes, then read a solution and redo it the next day if
          you were stuck. Tick it off when you can solve it without help.
        </p>
        <p className="practice-stats">
          <span>
            <b>{ALL_PROBLEMS.filter((p) => solved(p.slug)).length}</b>/{ALL_PROBLEMS.length} solved
          </span>
          {LEVELS.map((d) => {
            const all = ALL_PROBLEMS.filter((p) => p.difficulty === d)
            return (
              <span key={d} className={`diff ${d.toLowerCase()}`}>
                {d} {all.filter((p) => solved(p.slug)).length}/{all.length}
              </span>
            )
          })}
        </p>
        <label className="toggle">
          <input type="checkbox" checked={hideSolved} onChange={(e) => setHideSolved(e.target.checked)} /> Hide solved
        </label>
      </section>

      <div className="problem-groups">
        {modules.map((m) => {
          const list = PROBLEMS[m.id]
          const done = list.filter((p) => solved(p.slug)).length
          const shown = hideSolved ? list.filter((p) => !solved(p.slug)) : list
          const patterns = [...new Set(list.map((p) => p.pattern))]
          return (
            <details key={m.id} className="module problem-group" open={done < list.length}>
              <summary className="module-head">
                <h3>{m.title}</h3>
                <span className="dim">
                  {done}/{list.length}
                </span>
              </summary>
              {patterns.map((pat) => {
                const rows = shown.filter((p) => p.pattern === pat)
                if (!rows.length) return null
                return (
                  <div key={pat}>
                    {patterns.length > 1 && <h4 className="pattern">{pat}</h4>}
                    <ul className="problems">
                      {rows.map((p) => (
                        <li key={p.slug} className={solved(p.slug) ? 'solved' : ''}>
                          <input type="checkbox" checked={solved(p.slug)} onChange={() => onToggle(p.slug)} aria-label={`Mark ${p.title} solved`} />
                          <a href={`https://leetcode.com/problems/${p.slug}/`} target="_blank" rel="noopener noreferrer">
                            {p.title}
                          </a>
                          <span className={`diff ${p.difficulty.toLowerCase()}`}>{p.difficulty}</span>
                          {p.premium && <span className="badge">Premium</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </details>
          )
        })}
      </div>
    </main>
  )
}
