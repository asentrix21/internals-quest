import type { Level } from './types.ts'
import { LEVELS } from './data/levels.ts'

const KEY = 'internals-quest:v1'

export interface LevelState {
  stars: number
  mission: boolean
}

export type Progress = Record<string, LevelState>

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return {}
    const ids = new Set(LEVELS.map((l) => l.id))
    const out: Progress = {}
    for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!ids.has(id) || !value || typeof value !== 'object') continue
      const v = value as Record<string, unknown>
      const stars = typeof v.stars === 'number' ? Math.max(0, Math.min(3, Math.floor(v.stars))) : 0
      out[id] = { stars, mission: v.mission === true }
    }
    return out
  } catch {
    return {}
  }
}

export function saveProgress(p: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p))
  } catch {
    // storage blocked (private mode); progress lasts for this visit only
  }
}

export function isComplete(level: Level, s: LevelState | undefined): boolean {
  if (!s || s.stars < 1) return false
  return !level.sim || s.mission
}

// Every module is open; inside a module, levels unlock in order.
export function isUnlocked(level: Level, p: Progress): boolean {
  const mod = LEVELS.filter((l) => l.module === level.module)
  const i = mod.findIndex((l) => l.id === level.id)
  return i <= 0 || isComplete(mod[i - 1], p[mod[i - 1].id])
}

export function xp(p: Progress): number {
  return Object.values(p).reduce((sum, s) => sum + s.stars * 50 + (s.mission ? 25 : 0), 0)
}

const RANKS: [number, string][] = [
  [0, 'Intern'],
  [250, 'Junior Engineer'],
  [700, 'Software Engineer'],
  [1400, 'Senior Engineer'],
  [2300, 'Staff Engineer'],
  [3200, 'Principal Engineer'],
]

export function rank(points: number): { title: string; floor: number; next: number | null } {
  let i = 0
  while (i + 1 < RANKS.length && points >= RANKS[i + 1][0]) i++
  return { title: RANKS[i][1], floor: RANKS[i][0], next: i + 1 < RANKS.length ? RANKS[i + 1][0] : null }
}

export function starsFor(correct: number, total: number): number {
  const ratio = total ? correct / total : 0
  if (ratio === 1) return 3
  if (ratio >= 0.6) return 2
  if (ratio >= 0.5) return 1
  return 0
}

// Combine two progress maps without ever losing progress:
// best stars win, and a finished mission stays finished.
export function mergeProgress(a: Progress, b: Progress): Progress {
  const out: Progress = { ...a }
  for (const [id, s] of Object.entries(b)) {
    const cur = out[id]
    out[id] = cur ? { stars: Math.max(cur.stars, s.stars), mission: cur.mission || s.mission } : s
  }
  return out
}

// Entries in `next` that are better than in `base`, i.e. what still needs uploading.
export function diffProgress(next: Progress, base: Progress): Progress {
  const out: Progress = {}
  for (const [id, s] of Object.entries(next)) {
    const b = base[id]
    if (!b || s.stars > b.stars || (s.mission && !b.mission)) out[id] = s
  }
  return out
}

// Rows from the server are still untrusted input: keep only known levels and valid values.
export function fromRows(rows: unknown): Progress {
  const out: Progress = {}
  if (!Array.isArray(rows)) return out
  const ids = new Set(LEVELS.map((l) => l.id))
  for (const r of rows) {
    if (!r || typeof r !== 'object') continue
    const row = r as Record<string, unknown>
    if (typeof row.level_id !== 'string' || !ids.has(row.level_id)) continue
    const stars = typeof row.stars === 'number' ? Math.max(0, Math.min(3, Math.floor(row.stars))) : 0
    out[row.level_id] = { stars, mission: row.mission === true }
  }
  return out
}
