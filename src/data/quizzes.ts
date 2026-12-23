import type { Question } from '../types.ts'

// Quiz questions for the newer tracks live next to their levels in <track>/<module>.quiz.ts.
// vite.config.ts bundles each track's quiz files into one chunk, so opening a level fetches
// that track's questions once, and the start-up bundle only carries level metadata.
const loaders = import.meta.glob<Record<string, Question[]>>('./*/*.quiz.ts', { import: 'quiz' })

// './ds/ds-arrays.quiz.ts' -> 'ds-arrays'
const byModule = new Map(Object.entries(loaders).map(([path, load]) => [path.split('/')[2].replace('.quiz.ts', ''), load]))

const cache = new Map<string, Promise<Record<string, Question[]>>>()

export function hasQuizFile(moduleId: string): boolean {
  return byModule.has(moduleId)
}

export function moduleQuizIds(): string[] {
  return [...byModule.keys()]
}

export function loadModuleQuiz(moduleId: string): Promise<Record<string, Question[]>> {
  const load = byModule.get(moduleId)
  if (!load) return Promise.resolve({})
  let p = cache.get(moduleId)
  if (!p) {
    p = load()
    // a failed fetch (offline) shouldn't stick: the next call tries again
    p.catch(() => cache.delete(moduleId))
    cache.set(moduleId, p)
  }
  return p
}
