// Long-form lessons, one Markdown file per level id (e.g. java-hashmap.md).
// Each is its own chunk, fetched the first time its level is opened, so the
// app stays small as lessons are added.
const loaders = import.meta.glob('./*.md', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>

const byId = Object.fromEntries(Object.entries(loaders).map(([path, load]) => [path.slice(2, -3), load]))

export function hasLesson(id: string): boolean {
  return id in byId
}

export function loadLesson(id: string): Promise<string> {
  return byId[id]()
}

export function readingMinutes(md: string): number {
  return Math.max(1, Math.round(md.split(/\s+/).length / 200))
}
