import type { Level, Question, TrackId } from '../types.ts'
import { LEVELS } from './levels.ts'
import { BANK } from './bank.ts'
import { MODULES } from './modules.ts'
import { hasQuizFile, loadModuleQuiz } from './quizzes.ts'

export function levelsIn(moduleId: string): Level[] {
  return LEVELS.filter((l) => l.module === moduleId)
}

export function modulesIn(track: TrackId) {
  return MODULES.filter((m) => m.track === track)
}

// A track's levels in syllabus order: module by module.
export function trackPath(track: TrackId): Level[] {
  return modulesIn(track).flatMap((m) => levelsIn(m.id))
}

export const PLANNED_COUNT = MODULES.reduce((n, m) => n + m.planned.length, 0)

export interface QuestionInfo {
  id: string
  question: Question
  level: Level
}

// Stable id from the question's content, so reordering the bank keeps review history.
function fnv1a(s: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36)
}

// Questions a level has right now: inline ones, bank extras, and its quiz file if already loaded.
function inlineOf(level: Level): Question[] {
  return [...(level.quiz ?? []), ...(BANK[level.id] ?? [])]
}

const BY_QUESTION = new Map<Question, QuestionInfo>()
const BY_LEVEL = new Map<string, QuestionInfo[]>()

function register(level: Level, questions: Question[]): QuestionInfo[] {
  const infos = questions.map((question) => {
    const known = BY_QUESTION.get(question)
    if (known) return known
    const info = { id: `${level.id}:${fnv1a([question.q, question.code ?? '', ...question.options].join('\u0000'))}`, question, level }
    BY_QUESTION.set(question, info)
    return info
  })
  BY_LEVEL.set(level.id, infos)
  return infos
}

export function infoOf(q: Question): QuestionInfo | undefined {
  return BY_QUESTION.get(q)
}

async function loadInfos(level: Level): Promise<QuestionInfo[]> {
  const cached = BY_LEVEL.get(level.id)
  if (cached && !hasQuizFile(level.module)) return cached
  const fromFile = (await loadModuleQuiz(level.module))[level.id] ?? []
  return register(level, [...inlineOf(level), ...fromFile])
}

// Every question a level's boss quiz draws from.
export async function loadLevelQuestions(level: Level): Promise<Question[]> {
  return (await loadInfos(level)).map((i) => i.question)
}

let all: Promise<QuestionInfo[]> | null = null

// Every question in the app, for Daily 10, interview mode and weak spots.
export function loadAllQuestions(): Promise<QuestionInfo[]> {
  if (!all) {
    all = Promise.all(LEVELS.map(loadInfos)).then((lists) => lists.flat())
    all.catch(() => (all = null))
  }
  return all
}
