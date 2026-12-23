import { lazy, Suspense } from 'react'

// The Markdown parser is the biggest dependency, so it loads with the first lesson or drill, not with the app.
const MarkdownRenderer = lazy(() => import('./MarkdownRenderer.tsx'))

export function Markdown({ text }: { text: string }) {
  return (
    <Suspense fallback={<p className="dim">Loading…</p>}>
      <MarkdownRenderer text={text} />
    </Suspense>
  )
}
