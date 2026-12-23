import { useCallback, useEffect, useState } from 'react'
import type { Level, Question } from '../types.ts'
import type { LevelState } from '../progress.ts'
import { isComplete } from '../progress.ts'
import { SIMS } from '../sims/index.ts'
import { Inline, Lines } from './Rich.tsx'
import { Quiz } from './Quiz.tsx'
import { loadLevelQuestions } from '../data/catalog.ts'
import { useLoaded } from '../useLoaded.ts'
import { hasLesson, loadLesson, readingMinutes } from '../content/index.ts'
import { Markdown } from './Markdown.tsx'

interface Props {
  level: Level
  state: LevelState | undefined
  eyebrow: string
  onMission: (id: string) => void
  onQuiz: (id: string, correct: number, total: number) => void
  onAnswer: (q: Question, correct: boolean) => void
  onBack: () => void
  onNext: (() => void) | null
}

export function LevelView({ level, state, eyebrow, onMission, onQuiz, onAnswer, onBack, onNext }: Props) {
  const Sim = level.sim ? SIMS[level.sim] : null
  const goal = useCallback(() => onMission(level.id), [onMission, level.id])
  const done = isComplete(level, state)
  const [loaded, setLoaded] = useState<{ id: string; text: string | null } | null>(null)
  const hasLong = hasLesson(level.id)
  const long = loaded?.id === level.id ? loaded.text : null
  const loading = hasLong && loaded?.id !== level.id

  useEffect(() => {
    if (!hasLesson(level.id)) return
    let live = true
    loadLesson(level.id).then(
      (text) => live && setLoaded({ id: level.id, text }),
      () => live && setLoaded({ id: level.id, text: null }), // offline: fall back to the recap
    )
    return () => {
      live = false
    }
  }, [level.id])
  const pool = useLoaded(level.id, () => loadLevelQuestions(level))
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  let step = 1

  return (
    <main className="level">
      <button className="btn ghost back" onClick={onBack}>
        ← Map
      </button>
      <header className="level-head">
        <div className="eyebrow">{eyebrow}</div>
        <h1>{level.title}</h1>
        <p className="dim">{level.blurb}</p>
        {long && (
          <div className="jump">
            <span className="dim">{readingMinutes(long)} min read</span>
            {Sim && (
              <button className="btn ghost tiny" onClick={() => jump('play')}>
                Jump to the game
              </button>
            )}
            <button className="btn ghost tiny" onClick={() => jump('quiz')}>
              Jump to the quiz
            </button>
          </div>
        )}
      </header>

      <section className="panel">
        <h2>
          <span className="step-no">{step++}</span> Learn
        </h2>
        {loading ? (
          <p className="dim">Loading the lesson…</p>
        ) : long ? (
          <>
            <Markdown text={long} />
            <aside className="recap">
              <b>Quick recap</b>
              <Lines lines={level.lesson} />
            </aside>
          </>
        ) : (
          <Lines lines={level.lesson} />
        )}
        {level.rails && !long && (
          <aside className="rails">
            <b>Coming from Rails:</b> <Inline text={level.rails} />
          </aside>
        )}
      </section>

      {Sim && (
        <section className="panel" id="play">
          <h2>
            <span className="step-no">{step++}</span> Play
          </h2>
          <div className={`mission ${state?.mission ? 'done' : ''}`}>
            {state?.mission ? '✅ Mission complete: ' : '🎯 Mission: '}
            {level.mission}
          </div>
          <Sim onGoal={goal} />
        </section>
      )}

      <section className="panel" id="quiz">
        <h2>
          <span className="step-no">{step++}</span> Boss quiz
        </h2>
        {pool.value ? (
          <Quiz
            key={level.id}
            pool={pool.value}
            size={level.quizSize ?? 4}
            onAnswer={onAnswer}
            onFinish={(c, t) => onQuiz(level.id, c, t)}
          />
        ) : pool.failed ? (
          <p>
            Couldn’t load the quiz. Check your connection and{' '}
            <button className="btn ghost tiny" onClick={pool.retry}>
              try again
            </button>
          </p>
        ) : (
          <p className="dim">Loading the quiz…</p>
        )}
      </section>

      {done ? (
        <div className="level-done">
          <span>Level cleared.</span>
          {onNext ? (
            <button className="btn primary" onClick={onNext}>
              Next level →
            </button>
          ) : (
            <button className="btn primary" onClick={onBack}>
              Track complete. Back to the map
            </button>
          )}
        </div>
      ) : (
        <p className="dim center">
          {Sim && !state?.mission ? 'Finish the mission and pass the quiz to clear this level.' : 'Pass the quiz to clear this level.'}
        </p>
      )}
    </main>
  )
}
