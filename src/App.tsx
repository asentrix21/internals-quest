import { useCallback, useEffect, useState } from 'react'
import { LEVELS, TRACKS } from './data/levels.ts'
import { PLANNED_COUNT, trackPath } from './data/catalog.ts'
import { MODULES } from './data/modules.ts'
import { MapView } from './components/MapView.tsx'
import type { TrackId } from './types.ts'
import { isComplete, isUnlocked, loadProgress, rank, saveProgress, starsFor, xp } from './progress.ts'
import type { Progress } from './progress.ts'
import { LevelView } from './components/LevelView.tsx'
import { AccountPanel } from './components/AccountPanel.tsx'
import { useSync } from './useSync.ts'
import { usePracticeSync } from './usePracticeSync.ts'
import type { SyncStatus } from './useSync.ts'
import { PracticeView } from './components/PracticeView.tsx'
import { ProblemsView } from './components/ProblemsView.tsx'
import { DrillView } from './components/DrillView.tsx'
import { DRILLS } from './data/drills.ts'
import { infoOf } from './data/catalog.ts'
import { EMPTY, loadPractice, markDailyDone, recordAnswer, recordDrill, savePractice, toggleSolved } from './practice.ts'
import type { PracticeState } from './practice.ts'
import type { Question } from './types.ts'

const SYNC_BADGE: Record<SyncStatus, string> = {
  off: 'Local only',
  'signed-out': 'Sign in to sync',
  syncing: 'Syncing…',
  synced: 'Synced',
  offline: 'Offline',
  error: 'Sync failed',
}

const TRACK_KEY = 'internals-quest:track'

function savedTrack(): TrackId {
  const fromLevel = LEVELS.find((l) => l.id === window.location.hash.slice(1))?.track
  if (fromLevel) return fromLevel
  try {
    const t = localStorage.getItem(TRACK_KEY)
    if (TRACKS.some((x) => x.id === t)) return t as TrackId
  } catch {
    // storage blocked; fall back to the first track
  }
  return TRACKS[0].id
}

// Routes live in the URL hash: a level id, 'practice', 'problems' or 'drill-<id>'.
const PAGES = new Set(['practice', 'problems'])

function fromHash(): string | null {
  const id = window.location.hash.slice(1)
  if (PAGES.has(id) || LEVELS.some((l) => l.id === id)) return id
  if (id.startsWith('drill-') && DRILLS.some((d) => `drill-${d.id}` === id)) return id
  return null
}

export default function App() {
  const [progress, setProgress] = useState<Progress>(loadProgress)
  const [openId, setOpenId] = useState<string | null>(fromHash)
  const [toast, setToast] = useState<string | null>(null)
  const [accountOpen, setAccountOpen] = useState(false)
  const [track, setTrack] = useState<TrackId>(savedTrack)
  const [practice, setPractice] = useState<PracticeState>(loadPractice)
  const sync = useSync(progress, setProgress)

  usePracticeSync(sync.userId, practice, setPractice)
  useEffect(() => saveProgress(progress), [progress])
  useEffect(() => savePractice(practice), [practice])
  useEffect(() => {
    window.scrollTo(0, 0)
    const hash = openId ? `#${openId}` : ''
    if (window.location.hash !== hash) history.pushState(null, '', hash || window.location.pathname)
  }, [openId])
  useEffect(() => {
    const onPop = () => setOpenId(fromHash())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(t)
  }, [toast])

  const chooseTrack = useCallback((t: TrackId) => {
    setTrack(t)
    try {
      localStorage.setItem(TRACK_KEY, t)
    } catch {
      // storage blocked; the choice lasts for this visit
    }
  }, [])

  // every answered question, in a level or in practice, feeds the review schedule
  const onAnswer = useCallback((q: Question, correct: boolean) => {
    const info = infoOf(q)
    if (info) setPractice((p) => recordAnswer(p, info.id, correct))
  }, [])

  const onMission = useCallback((id: string) => {
    setProgress((p) => {
      if (p[id]?.mission) return p
      setToast('🎯 Mission complete +25 XP')
      return { ...p, [id]: { stars: p[id]?.stars ?? 0, mission: true } }
    })
  }, [])

  const onQuiz = useCallback((id: string, correct: number, total: number) => {
    const stars = starsFor(correct, total)
    setProgress((p) => {
      const prev = p[id]?.stars ?? 0
      if (stars > prev) setToast(`${'★'.repeat(stars)} +${(stars - prev) * 50} XP`)
      return { ...p, [id]: { stars: Math.max(prev, stars), mission: p[id]?.mission ?? false } }
    })
  }, [])

  const points = xp(progress)
  const r = rank(points)
  const pct = r.next ? ((points - r.floor) / (r.next - r.floor)) * 100 : 100
  const cleared = LEVELS.filter((l) => isComplete(l, progress[l.id])).length

  const level = openId ? LEVELS.find((l) => l.id === openId) : undefined
  const drill = openId?.startsWith('drill-') ? DRILLS.find((d) => `drill-${d.id}` === openId) : undefined
  const page = openId === 'practice' || openId === 'problems' ? openId : null
  const path = level ? trackPath(level.track) : []
  const pos = level ? path.findIndex((l) => l.id === level.id) : -1
  const nextLevel = pos >= 0 && pos + 1 < path.length ? path[pos + 1] : null
  const mod = level ? MODULES.find((m) => m.id === level.module) : undefined
  const eyebrow = level && mod ? `${mod.title} · Level ${path.filter((l) => l.module === mod.id).indexOf(level) + 1}` : ''

  return (
    <>
      <header className="topbar">
        <button className="brand" onClick={() => setOpenId(null)}>
          <span aria-hidden="true">⚙️</span> Internals Quest
        </button>
        <nav className="topnav" aria-label="Sections">
          <button className={!openId || level ? 'on' : ''} onClick={() => setOpenId(null)}>
            Learn
          </button>
          <button className={page === 'practice' || drill ? 'on' : ''} onClick={() => setOpenId('practice')}>
            Practice
          </button>
          <button className={page === 'problems' ? 'on' : ''} onClick={() => setOpenId('problems')}>
            Problems
          </button>
        </nav>
        <div className="topbar-right">
          <button className={`sync-badge ${sync.status}`} onClick={() => setAccountOpen(true)}>
            {SYNC_BADGE[sync.status]}
          </button>
          <div className="rank">
            <div>
              <b>{r.title}</b> <span className="dim">· {points} XP</span>
            </div>
            <div className="xpbar" aria-label={`${Math.round(pct)}% to next rank`}>
              <div style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>
      </header>
      {accountOpen && <AccountPanel sync={sync} onClose={() => setAccountOpen(false)} onClearDevice={() => {
            setProgress({})
            setPractice(EMPTY)
          }} />}

      {level ? (
        <LevelView
          level={level}
          state={progress[level.id]}
          eyebrow={eyebrow}
          onMission={onMission}
          onQuiz={onQuiz}
          onAnswer={onAnswer}
          onBack={() => {
            chooseTrack(level.track)
            setOpenId(null)
          }}
          onNext={nextLevel && isUnlocked(nextLevel, progress) ? () => setOpenId(nextLevel.id) : null}
        />
      ) : drill ? (
        <DrillView
          key={drill.id}
          drill={drill}
          best={practice.drills[drill.id]}
          onScore={(score, total) => setPractice((p) => recordDrill(p, drill.id, score, total))}
          onBack={() => setOpenId('practice')}
        />
      ) : page === 'practice' ? (
        <PracticeView
          practice={practice}
          progress={progress}
          onAnswer={onAnswer}
          onDailyDone={() => setPractice((p) => markDailyDone(p))}
          onNavigate={setOpenId}
        />
      ) : page === 'problems' ? (
        <ProblemsView practice={practice} onToggle={(slug) => setPractice((p) => toggleSolved(p, slug))} />
      ) : (
        <main className="map">
          <section className="hero">
            <h1>Level up on what's under the hood.</h1>
            <p className="dim">
              Java, Spring, data structures, databases and system design. Each level: a lesson, often a hands-on simulation, and a boss quiz.
            </p>
            <p>
              <b>{cleared}</b> / {LEVELS.length} levels cleared{PLANNED_COUNT > 0 && ` · ${PLANNED_COUNT} more topics on the roadmap`}
            </p>
          </section>
          <MapView track={track} progress={progress} practice={practice} onTrack={chooseTrack} onOpen={(l) => setOpenId(l.id)} onNavigate={setOpenId} />
          <footer className="foot">
            <button
              className="btn ghost tiny"
              onClick={() => {
                if (!confirm('Reset all progress, reviews and solved problems?')) return
                setProgress({})
                setPractice(EMPTY)
              }}
            >
              Reset progress
            </button>
          </footer>
        </main>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  )
}
