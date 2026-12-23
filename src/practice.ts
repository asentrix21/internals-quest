// Practice state: spaced-repetition review per question, solved coding problems,
// system design drill scores and the daily streak. Saved in this browser, and
// synced to Supabase when signed in (see usePracticeSync.ts).
const KEY = 'internals-quest:practice:v1'

export interface CardState {
  box: number // 0..5, Leitner box; higher = known better, reviewed less often
  due: string // YYYY-MM-DD
  seen: number
  right: number
}

export interface DrillResult {
  best: number
  total: number
  date: string
}

export interface PracticeState {
  cards: Record<string, CardState>
  solved: Record<string, string> // problem slug -> date solved
  drills: Record<string, DrillResult>
  streak: { last: string; count: number }
}

export const EMPTY: PracticeState = { cards: {}, solved: {}, drills: {}, streak: { last: '', count: 0 } }

// days until the next review, by box after a correct answer
const INTERVALS = [1, 2, 4, 7, 15, 30]
export const MAX_BOX = INTERVALS.length - 1

export function today(d = new Date()): string {
  return d.toLocaleDateString('en-CA') // local date as YYYY-MM-DD
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00`)
  d.setDate(d.getDate() + n)
  return today(d)
}

const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const count = (v: unknown) => (typeof v === 'number' && v >= 0 ? Math.floor(v) : 0)

export function loadPractice(): PracticeState {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? sanitizePractice(JSON.parse(raw)) : EMPTY
  } catch {
    return EMPTY
  }
}

// Anything read from storage or the server is untrusted: keep only well-formed entries.
export function sanitizePractice(value: unknown): PracticeState {
  if (!value || typeof value !== 'object') return EMPTY
  const p = value as Partial<Record<keyof PracticeState, unknown>>
  const out: PracticeState = { cards: {}, solved: {}, drills: {}, streak: { last: '', count: 0 } }
  for (const [id, v] of Object.entries((p.cards ?? {}) as Record<string, Record<string, unknown>>)) {
    if (!v || !isDay(v.due)) continue
    const seen = count(v.seen)
    out.cards[id] = { box: Math.min(MAX_BOX, count(v.box)), due: v.due, seen, right: Math.min(seen, count(v.right)) }
  }
  for (const [slug, v] of Object.entries((p.solved ?? {}) as Record<string, unknown>)) if (isDay(v)) out.solved[slug] = v
  for (const [id, v] of Object.entries((p.drills ?? {}) as Record<string, Record<string, unknown>>)) {
    if (v && isDay(v.date)) out.drills[id] = { best: count(v.best), total: count(v.total), date: v.date }
  }
  const s = (p.streak ?? {}) as Record<string, unknown>
  if (isDay(s.last)) out.streak = { last: s.last, count: count(s.count) }
  return out
}

export function savePractice(p: PracticeState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p))
  } catch {
    // storage blocked (private mode); practice lasts for this visit only
  }
}

// Leitner: right moves the card up a box and pushes the next review further out;
// wrong sends it back to box 0, due tomorrow.
export function recordAnswer(p: PracticeState, id: string, correct: boolean, day = today()): PracticeState {
  const c = p.cards[id] ?? { box: 0, due: day, seen: 0, right: 0 }
  const box = correct ? Math.min(MAX_BOX, c.seen === 0 ? 1 : c.box + 1) : 0
  const due = addDays(day, correct ? INTERVALS[box] : 1)
  return { ...p, cards: { ...p.cards, [id]: { box, due, seen: c.seen + 1, right: c.right + (correct ? 1 : 0) } } }
}

// Called when a Daily 10 is finished: consecutive days extend the streak.
export function markDailyDone(p: PracticeState, day = today()): PracticeState {
  if (p.streak.last === day) return p
  const count = p.streak.last === addDays(day, -1) ? p.streak.count + 1 : 1
  return { ...p, streak: { last: day, count } }
}

// The streak still counts if today's Daily 10 isn't done yet.
export function currentStreak(p: PracticeState, day = today()): number {
  return p.streak.last === day || p.streak.last === addDays(day, -1) ? p.streak.count : 0
}

export function toggleSolved(p: PracticeState, slug: string, day = today()): PracticeState {
  const solved = { ...p.solved }
  if (solved[slug]) delete solved[slug]
  else solved[slug] = day
  return { ...p, solved }
}

export function recordDrill(p: PracticeState, id: string, score: number, total: number, day = today()): PracticeState {
  const prev = p.drills[id]
  const best = prev && prev.best > score ? prev.best : score
  return { ...p, drills: { ...p.drills, [id]: { best, total, date: day } } }
}

// Combine two devices' practice without losing work: per question the copy with
// more answers wins, solved problems are the union, best drill scores win, and
// the streak comes from whichever device practised most recently.
// (So un-ticking a problem on one device doesn't propagate; tick it off again there.)
export function mergePractice(a: PracticeState, b: PracticeState): PracticeState {
  const cards = { ...a.cards }
  for (const [id, c] of Object.entries(b.cards)) {
    const cur = cards[id]
    if (!cur || c.seen > cur.seen || (c.seen === cur.seen && c.due > cur.due)) cards[id] = c
  }
  const solved = { ...a.solved }
  for (const [slug, day] of Object.entries(b.solved)) if (!solved[slug] || day < solved[slug]) solved[slug] = day
  const drills = { ...a.drills }
  for (const [id, r] of Object.entries(b.drills)) {
    const cur = drills[id]
    if (!cur || r.best > cur.best) drills[id] = cur ? { ...r, date: r.date > cur.date ? r.date : cur.date } : r
  }
  const streak =
    a.streak.last === b.streak.last
      ? { last: a.streak.last, count: Math.max(a.streak.count, b.streak.count) }
      : a.streak.last > b.streak.last
        ? a.streak
        : b.streak
  return { cards, solved, drills, streak }
}

// Order-independent JSON, to tell whether a merge changed anything.
export function practiceKey(p: PracticeState): string {
  const sort = (o: Record<string, unknown>) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]))
  return JSON.stringify([sort(p.cards), sort(p.solved), sort(p.drills), p.streak])
}
