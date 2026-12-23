import { useCallback, useEffect, useRef } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { supabase } from './lib/supabase.ts'
import { mergePractice, practiceKey, sanitizePractice } from './practice.ts'
import type { PracticeState } from './practice.ts'

const ATTEMPTS = 3

// Keeps the practice document in sync while signed in. Each save is conditional on the
// version we last read, so two devices can't silently overwrite each other: if the
// server moved on, we re-read, merge and try again.
export function usePracticeSync(userId: string | null, practice: PracticeState, setPractice: Dispatch<SetStateAction<PracticeState>>) {
  const latest = useRef(practice)
  const synced = useRef<string | null>(null) // practiceKey of what the server is known to hold
  const running = useRef(false)

  useEffect(() => {
    latest.current = practice
  }, [practice])

  const sync = useCallback(async () => {
    if (!supabase || !userId || running.current) return
    running.current = true
    try {
      for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
        const { data, error } = await supabase.from('practice_state').select('data, version').maybeSingle()
        if (error) return
        const remote = sanitizePractice(data?.data)
        const version = typeof data?.version === 'number' ? data.version : 0
        const merged = mergePractice(latest.current, remote)
        const key = practiceKey(merged)
        if (data && key === practiceKey(remote)) {
          synced.current = key
          setPractice((p) => mergePractice(p, merged))
          return
        }
        const { data: saved, error: saveErr } = await supabase.rpc('save_practice', { new_data: merged, expected_version: version })
        if (saveErr) return
        if (saved !== null) {
          synced.current = key
          setPractice((p) => mergePractice(p, merged))
          return
        }
        // someone else saved first: loop to re-read and merge their changes
      }
    } finally {
      running.current = false
    }
  }, [userId, setPractice])

  // on sign-in; forget what we knew on sign-out
  useEffect(() => {
    synced.current = null
    if (userId) void sync()
  }, [userId, sync])

  // shortly after practice changes
  useEffect(() => {
    if (!userId || practiceKey(practice) === synced.current) return
    const t = setTimeout(() => void sync(), 1500)
    return () => clearTimeout(t)
  }, [practice, userId, sync])

  useEffect(() => {
    const onOnline = () => void sync()
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [sync])
}
