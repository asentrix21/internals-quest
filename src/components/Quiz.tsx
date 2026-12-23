import { useState } from 'react'
import type { ReactNode } from 'react'
import type { Question } from '../types.ts'
import { Inline } from './Rich.tsx'
import { starsFor } from '../progress.ts'

function shuffled(n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i)
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

interface Props {
  pool: Question[]
  size: number
  onFinish: (correct: number, total: number) => void
  onAnswer?: (q: Question, correct: boolean) => void
  exam?: boolean // no feedback until the end, like a real screen
  result?: (correct: number, total: number) => ReactNode // replaces the default stars + retry screen
}

// a fresh random subset of the pool, each with its own option order
function makeRound(pool: Question[], size: number) {
  const questions = shuffled(pool.length)
    .slice(0, Math.min(size, pool.length))
    .map((i) => pool[i])
  return { questions, orders: questions.map((q) => shuffled(q.options.length)) }
}

export function Quiz({ pool, size, onFinish, onAnswer, exam = false, result }: Props) {
  const [round, setRound] = useState(() => makeRound(pool, size))
  const { questions, orders } = round
  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [correct, setCorrect] = useState(0)
  const [done, setDone] = useState(false)

  const q = questions[idx]

  function pick(i: number) {
    if (picked !== null) return
    setPicked(i)
    if (i === q.answer) setCorrect((c) => c + 1)
    onAnswer?.(q, i === q.answer)
  }

  function next() {
    if (idx + 1 < questions.length) {
      setIdx(idx + 1)
      setPicked(null)
    } else {
      setDone(true)
      onFinish(correct, questions.length)
    }
  }

  function retry() {
    setRound(makeRound(pool, size))
    setIdx(0)
    setPicked(null)
    setCorrect(0)
    setDone(false)
  }

  if (done && result) return <>{result(correct, questions.length)}</>
  if (done) {
    const stars = starsFor(correct, questions.length)
    return (
      <div className="quiz-result">
        <div className="big-stars" aria-label={`${stars} of 3 stars`}>
          {'★'.repeat(stars)}
          <span className="dim">{'★'.repeat(3 - stars)}</span>
        </div>
        <p>
          {correct} / {questions.length} correct.{' '}
          {stars === 0 ? 'Not passed yet. Reread the lesson and try again.' : stars < 3 ? 'Passed. Go again for 3 stars?' : 'Perfect run.'}
        </p>
        <button className="btn" onClick={retry}>
          New quiz ({pool.length} questions in the pool)
        </button>
      </div>
    )
  }

  return (
    <div className="quiz">
      <div className="quiz-head">
        Question {idx + 1} of {questions.length}
      </div>
      <p className="quiz-q">
        <Inline text={q.q} />
      </p>
      {q.code && <pre className="code">{q.code.trim()}</pre>}
      <div className="options">
        {orders[idx].map((oi) => {
          let cls = 'option'
          if (picked !== null && exam) {
            cls += oi === picked ? ' chosen' : ' faded'
          } else if (picked !== null) {
            if (oi === q.answer) cls += ' right'
            else if (oi === picked) cls += ' wrong'
            else cls += ' faded'
          }
          return (
            <button key={oi} className={cls} onClick={() => pick(oi)} disabled={picked !== null}>
              <Inline text={q.options[oi]} />
            </button>
          )
        })}
      </div>
      {picked !== null && exam && (
        <div>
          <button className="btn primary" onClick={next}>
            {idx + 1 < questions.length ? 'Next question' : 'Finish'}
          </button>
        </div>
      )}
      {picked !== null && !exam && (
        <div className={`explain ${picked === q.answer ? 'ok' : 'bad'}`}>
          <strong>{picked === q.answer ? 'Correct.' : 'Not quite.'}</strong> <Inline text={q.explain} />
          <div>
            <button className="btn primary" onClick={next}>
              {idx + 1 < questions.length ? 'Next question' : 'Finish'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
