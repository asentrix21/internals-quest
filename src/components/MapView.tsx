import type { Level, TrackId } from '../types.ts'
import { TRACKS } from '../data/levels.ts'
import { levelsIn, modulesIn, trackPath } from '../data/catalog.ts'
import { isComplete, isUnlocked } from '../progress.ts'
import type { Progress } from '../progress.ts'
import type { PracticeState } from '../practice.ts'
import { PROBLEMS } from '../data/problems.ts'
import { DRILLS } from '../data/drills.ts'

interface Props {
  track: TrackId
  progress: Progress
  practice: PracticeState
  onTrack: (t: TrackId) => void
  onOpen: (l: Level) => void
  onNavigate: (route: string) => void
}

function Stars({ n }: { n: number }) {
  return (
    <span className="stars" aria-label={`${n} stars`}>
      {'★'.repeat(n)}
      <span className="dim">{'★'.repeat(3 - n)}</span>
    </span>
  )
}

export function MapView({ track, progress, practice, onTrack, onOpen, onNavigate }: Props) {
  const current = TRACKS.find((t) => t.id === track) ?? TRACKS[0]

  return (
    <>
      <div className="track-tabs" role="tablist" aria-label="Tracks">
        {TRACKS.map((t) => {
          const levels = trackPath(t.id)
          const done = levels.filter((l) => isComplete(l, progress[l.id])).length
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={t.id === current.id}
              className={`track-tab ${t.id === current.id ? 'active' : ''}`}
              onClick={() => onTrack(t.id)}
            >
              <span aria-hidden="true">{t.icon}</span>
              <span className="track-tab-title">{t.title}</span>
              <span className="dim">{levels.length ? `${done}/${levels.length}` : 'soon'}</span>
            </button>
          )
        })}
      </div>

      <section className="track-intro" role="tabpanel" aria-label={current.title}>
        <h2>
          <span aria-hidden="true">{current.icon}</span> {current.title}
        </h2>
        <p className="dim">{current.tagline}</p>
      </section>

      <div className="modules">
        {modulesIn(current.id).map((m) => {
          const levels = levelsIn(m.id)
          const done = levels.filter((l) => isComplete(l, progress[l.id])).length
          const problems = PROBLEMS[m.id] ?? []
          const drills = DRILLS.filter((d) => d.module === m.id)
          return (
            <section key={m.id} className="module">
              <header className="module-head">
                <h3>{m.title}</h3>
                <span className="dim">{levels.length ? `${done}/${levels.length}` : 'soon'}</span>
              </header>
              <p className="dim module-summary">{m.summary}</p>
              {levels.length > 0 && (
                <ol className="path">
                  {levels.map((l, i) => {
                    const s = progress[l.id]
                    const unlocked = isUnlocked(l, progress)
                    const complete = isComplete(l, s)
                    return (
                      <li key={l.id}>
                        <button
                          className={`node-card ${complete ? 'complete' : ''} ${unlocked ? '' : 'locked'}`}
                          disabled={!unlocked}
                          onClick={() => onOpen(l)}
                        >
                          <span className="node-no">{unlocked ? i + 1 : '🔒'}</span>
                          <span className="node-body">
                            <span className="node-title">{l.title}</span>
                            <span className="node-meta">
                              {l.sim && <span className="badge">interactive</span>}
                              <Stars n={s?.stars ?? 0} />
                            </span>
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ol>
              )}
              {(problems.length > 0 || drills.length > 0) && (
                <div className="module-links">
                  {problems.length > 0 && (
                    <button className="btn ghost tiny" onClick={() => onNavigate('problems')}>
                      💻 {problems.filter((p) => practice.solved[p.slug]).length}/{problems.length} practice problems
                    </button>
                  )}
                  {drills.map((d) => (
                    <button key={d.id} className="btn ghost tiny" onClick={() => onNavigate(`drill-${d.id}`)}>
                      🧭 Drill: {d.title}
                    </button>
                  ))}
                </div>
              )}
              {m.planned.length > 0 && (
                <details className="planned" open={levels.length === 0}>
                  <summary>
                    {m.planned.length} topic{m.planned.length === 1 ? '' : 's'} coming soon
                  </summary>
                  <ul>
                    {m.planned.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </details>
              )}
            </section>
          )
        })}
      </div>
    </>
  )
}
