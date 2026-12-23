import { useEffect, useState } from 'react'
import type { Question, TrackId } from '../types.ts'
import { TRACKS } from '../data/levels.ts'
import { MODULES } from '../data/modules.ts'
import { infoOf, loadAllQuestions } from '../data/catalog.ts'
import { useLoaded } from '../useLoaded.ts'
import type { QuestionInfo } from '../data/catalog.ts'
import { ALL_PROBLEMS } from '../data/problems.ts'
import { DRILLS } from '../data/drills.ts'
import { currentStreak, today } from '../practice.ts'
import type { PracticeState } from '../practice.ts'
import type { Progress } from '../progress.ts'
import { Quiz } from './Quiz.tsx'
import { Inline } from './Rich.tsx'

interface Props {
  practice: PracticeState
  progress: Progress
  onAnswer: (q: Question, correct: boolean) => void
  onDailyDone: () => void
  onNavigate: (hash: string) => void
}

type Run =
  | { kind: 'daily'; qs: QuestionInfo[] }
  | { kind: 'interview'; qs: QuestionInfo[]; minutes: number }
  | { kind: 'weak'; title: string; qs: QuestionInfo[] }

const DAILY_SIZE = 10
const INTERVIEW_SIZE = 15

function shuffle<T>(xs: T[]): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Due reviews first, then questions you haven't seen from levels you've passed,
// then anything unseen, so a new user still gets a full set.
function pickDaily(QUESTIONS: QuestionInfo[], practice: PracticeState, progress: Progress): QuestionInfo[] {
  const day = today()
  const due = QUESTIONS.filter((i) => practice.cards[i.id] && practice.cards[i.id].due <= day).sort((a, b) =>
    practice.cards[a.id].due.localeCompare(practice.cards[b.id].due),
  )
  const unseen = QUESTIONS.filter((i) => !practice.cards[i.id])
  const learned = shuffle(unseen.filter((i) => (progress[i.level.id]?.stars ?? 0) > 0))
  const rest = shuffle(unseen.filter((i) => (progress[i.level.id]?.stars ?? 0) === 0))
  return [...due, ...learned, ...rest].slice(0, DAILY_SIZE)
}

function accuracy(practice: PracticeState, infos: QuestionInfo[]) {
  let seen = 0
  let right = 0
  for (const i of infos) {
    const c = practice.cards[i.id]
    if (c) {
      seen += c.seen
      right += c.right
    }
  }
  return { seen, right, pct: seen ? right / seen : 0 }
}

// Practice draws from every level, so it loads all tracks' questions (once per visit).
export function PracticeView(props: Props) {
  const all = useLoaded('all', loadAllQuestions)
  if (all.value) return <PracticeBody {...props} QUESTIONS={all.value} />
  return (
    <main className="map">
      <section className="panel">
        {all.failed ? (
          <>
            <p>Couldn’t load the questions. Check your connection and try again.</p>
            <button className="btn primary" onClick={all.retry}>
              Try again
            </button>
          </>
        ) : (
          <p className="dim">Loading questions…</p>
        )}
      </section>
    </main>
  )
}

function PracticeBody({ practice, progress, onAnswer, onDailyDone, onNavigate, QUESTIONS }: Props & { QUESTIONS: QuestionInfo[] }) {
  const [run, setRun] = useState<Run | null>(null)
  const [tracks, setTracks] = useState<TrackId[]>(TRACKS.map((t) => t.id))

  const day = today()
  const dueCount = QUESTIONS.filter((i) => practice.cards[i.id] && practice.cards[i.id].due <= day).length
  const streak = currentStreak(practice)
  const doneToday = practice.streak.last === day
  const solved = ALL_PROBLEMS.filter((p) => practice.solved[p.slug]).length
  const interviewPool = QUESTIONS.filter((i) => tracks.includes(i.level.track))

  const weak = MODULES.map((m) => {
    const infos = QUESTIONS.filter((i) => i.level.module === m.id)
    return { m, infos, ...accuracy(practice, infos) }
  })
    .filter((w) => w.seen >= 3)
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 6)

  if (run) {
    return (
      <main className="level">
        <button className="btn ghost back" onClick={() => setRun(null)}>
          ← Practice
        </button>
        {run.kind === 'interview' ? (
          <InterviewRun qs={run.qs} minutes={run.minutes} onAnswer={onAnswer} onExit={() => setRun(null)} />
        ) : (
          <section className="panel">
            <h2>{run.kind === 'daily' ? 'Daily 10' : `Weak spot: ${run.title}`}</h2>
            <Quiz
              pool={run.qs.map((i) => i.question)}
              size={run.qs.length}
              onAnswer={onAnswer}
              onFinish={() => run.kind === 'daily' && onDailyDone()}
              result={(c, t) => (
                <div className="quiz-result">
                  <p className="big-num">
                    {c} / {t}
                  </p>
                  <p>
                    {run.kind === 'daily' ? `Done for today. 🔥 Streak: ${currentStreak(practice) || 1} day(s).` : 'Missed questions come back in your daily review.'}
                  </p>
                  <button className="btn primary" onClick={() => setRun(null)}>
                    Back to practice
                  </button>
                </div>
              )}
            />
          </section>
        )}
      </main>
    )
  }

  return (
    <main className="map">
      <section className="hero">
        <h1>Practice</h1>
        <p className="dim">Short daily reviews make it stick. Questions you miss come back sooner; ones you know come back less often.</p>
        <p className="practice-stats">
          <span>
            🔥 <b>{streak}</b> day streak
          </span>
          <span>
            📬 <b>{dueCount}</b> due today
          </span>
          <span>
            💻 <b>{solved}</b>/{ALL_PROBLEMS.length} problems solved
          </span>
        </p>
      </section>

      <div className="practice-grid">
        <section className="module practice-card">
          <h3>Daily 10</h3>
          <p className="dim">{dueCount ? `${Math.min(dueCount, DAILY_SIZE)} reviews due, topped up with new questions.` : 'Ten mixed questions, new ones first while nothing is due.'}</p>
          <button className="btn primary" onClick={() => setRun({ kind: 'daily', qs: pickDaily(QUESTIONS, practice, progress) })}>
            {doneToday ? 'Do another 10' : 'Start today’s 10'}
          </button>
        </section>

        <section className="module practice-card">
          <h3>Interview mode</h3>
          <p className="dim">
            {INTERVIEW_SIZE} questions, {INTERVIEW_SIZE} minutes, no answers until the end. Score by track.
          </p>
          <div className="chips" role="group" aria-label="Tracks to include">
            {TRACKS.map((t) => {
              const on = tracks.includes(t.id)
              const n = QUESTIONS.filter((i) => i.level.track === t.id).length
              return (
                <button
                  key={t.id}
                  className={`chip ${on ? 'on' : ''}`}
                  aria-pressed={on}
                  disabled={n === 0}
                  onClick={() => setTracks(on ? tracks.filter((x) => x !== t.id) : [...tracks, t.id])}
                >
                  {t.icon} {t.title}
                </button>
              )
            })}
          </div>
          <button
            className="btn primary"
            disabled={interviewPool.length < 5}
            onClick={() => setRun({ kind: 'interview', qs: shuffle(interviewPool).slice(0, INTERVIEW_SIZE), minutes: INTERVIEW_SIZE })}
          >
            Start the interview
          </button>
        </section>

        <section className="module practice-card">
          <h3>Weak spots</h3>
          {weak.length === 0 ? (
            <p className="dim">Answer a few quizzes first. Modules where you score lowest will show here.</p>
          ) : (
            <ul className="weak-list">
              {weak.map((w) => (
                <li key={w.m.id}>
                  <div className="weak-row">
                    <span>
                      {TRACKS.find((t) => t.id === w.m.track)?.icon} {w.m.title}
                    </span>
                    <span className="dim">{Math.round(w.pct * 100)}%</span>
                  </div>
                  <div className="xpbar">
                    <div style={{ width: `${w.pct * 100}%` }} />
                  </div>
                  <button
                    className="btn ghost tiny"
                    onClick={() => {
                      const box = (i: QuestionInfo) => practice.cards[i.id]?.box ?? -1
                      const qs = [...w.infos].sort((a, b) => box(a) - box(b)).slice(0, 10)
                      setRun({ kind: 'weak', title: w.m.title, qs })
                    }}
                  >
                    Practise this
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="module practice-card">
          <h3>Coding problems</h3>
          <p className="dim">The NeetCode 150 on LeetCode, grouped by pattern. Learn the pattern here, then solve the problems there.</p>
          <button className="btn" onClick={() => onNavigate('problems')}>
            Open the tracker ({solved}/{ALL_PROBLEMS.length})
          </button>
        </section>

        <section className="module practice-card">
          <h3>System design drills</h3>
          <p className="dim">A 45-minute design, one step at a time. Write your answer, compare with a model answer, score yourself.</p>
          <ul className="drill-list">
            {DRILLS.map((d) => {
              const r = practice.drills[d.id]
              return (
                <li key={d.id}>
                  <button className="btn" onClick={() => onNavigate(`drill-${d.id}`)}>
                    {d.title}
                  </button>{' '}
                  {r && (
                    <span className="dim">
                      best {r.best}/{r.total}
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </main>
  )
}

const fmt = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.floor((ms % 60_000) / 1000)).padStart(2, '0')}`

interface Answer {
  info: QuestionInfo
  correct: boolean
}

function InterviewRun({ qs, minutes, onAnswer, onExit }: { qs: QuestionInfo[]; minutes: number; onAnswer: Props['onAnswer']; onExit: () => void }) {
  const [deadline] = useState(() => Date.now() + minutes * 60_000)
  const [now, setNow] = useState(() => Date.now())
  const [answers, setAnswers] = useState<Answer[]>([])
  const [finished, setFinished] = useState(false)
  const left = Math.max(0, deadline - now)
  const timeUp = left === 0

  useEffect(() => {
    if (finished || timeUp) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [finished, timeUp])

  if (finished || timeUp) {
    const byTrack = TRACKS.map((t) => {
      const asked = qs.filter((i) => i.level.track === t.id)
      const right = answers.filter((a) => a.correct && a.info.level.track === t.id).length
      return { t, asked: asked.length, right }
    }).filter((r) => r.asked > 0)
    const right = answers.filter((a) => a.correct).length
    const missed = qs.filter((i) => !answers.some((a) => a.info.id === i.id && a.correct))
    return (
      <section className="panel">
        <h2>Interview result</h2>
        <p className="big-num">
          {right} / {qs.length}
        </p>
        <p className="dim center">
          {timeUp && !finished ? `Time ran out after ${answers.length} answers. Unanswered questions count as missed.` : `Finished in ${fmt(minutes * 60_000 - left)} of ${minutes}:00.`}
        </p>
        <ul className="weak-list">
          {byTrack.map((r) => (
            <li key={r.t.id}>
              <div className="weak-row">
                <span>
                  {r.t.icon} {r.t.title}
                </span>
                <span className="dim">
                  {r.right}/{r.asked}
                </span>
              </div>
              <div className="xpbar">
                <div style={{ width: `${(r.right / r.asked) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
        {missed.length > 0 && (
          <>
            <h3>Review what you missed</h3>
            <ol className="review-list">
              {missed.map((i) => (
                <li key={i.id}>
                  <p>
                    <Inline text={i.question.q} />
                  </p>
                  {i.question.code && <pre className="code">{i.question.code.trim()}</pre>}
                  <p>
                    <b>Answer:</b> <Inline text={i.question.options[i.question.answer]} />
                  </p>
                  <p className="dim">
                    <Inline text={i.question.explain} />
                  </p>
                </li>
              ))}
            </ol>
          </>
        )}
        <button className="btn primary" onClick={onExit}>
          Back to practice
        </button>
      </section>
    )
  }

  return (
    <section className="panel">
      <h2 className="interview-head">
        Interview mode{' '}
        <span className={`timer ${left < 60_000 ? 'low' : ''}`} aria-live="off">
          ⏱ {fmt(left)}
        </span>
      </h2>
      <Quiz
        pool={qs.map((i) => i.question)}
        size={qs.length}
        exam
        onAnswer={(q, correct) => {
          onAnswer(q, correct)
          const info = infoOf(q)
          if (info) setAnswers((a) => [...a, { info, correct }])
        }}
        onFinish={() => setFinished(true)}
        result={() => null}
      />
    </section>
  )
}
