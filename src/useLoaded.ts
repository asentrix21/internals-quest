import { useCallback, useEffect, useState } from 'react'

// Runs `load` whenever `key` changes. `value` is undefined while loading, and `failed`
// is true if it rejected (usually offline); `retry` runs it again.
export function useLoaded<T>(key: string, load: () => Promise<T>) {
  const [state, setState] = useState<{ key: string; value?: T; failed?: boolean } | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let live = true
    load().then(
      (value) => live && setState({ key, value }),
      () => live && setState({ key, failed: true }),
    )
    return () => {
      live = false
    }
    // `load` is recreated each render; `key` says when the thing to load changed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt])

  const retry = useCallback(() => {
    setState(null)
    setAttempt((a) => a + 1)
  }, [])
  const current = state?.key === key ? state : null
  return { value: current?.value, failed: current?.failed ?? false, retry }
}
