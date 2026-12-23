import { useCallback, useEffect, useRef, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { supabase } from './lib/supabase.ts'
import { diffProgress, fromRows, mergeProgress } from './progress.ts'
import type { Progress } from './progress.ts'

export type SyncStatus = 'off' | 'signed-out' | 'syncing' | 'synced' | 'offline' | 'error'

export interface Sync {
  configured: boolean
  userId: string | null
  email: string | null
  status: SyncStatus
  sendCode: (email: string) => Promise<string | null>
  verifyCode: (email: string, code: string) => Promise<string | null>
  signOut: () => Promise<void>
  syncNow: () => Promise<void>
}

function upload(p: Progress) {
  const items = Object.entries(p).map(([level_id, s]) => ({ level_id, stars: s.stars, mission: s.mission }))
  return supabase!.rpc('save_progress', { items })
}

const failed = (): SyncStatus => (navigator.onLine ? 'error' : 'offline')

// Local-first sync: progress always lives in localStorage; when signed in it is
// merged with the server copy (best result wins) and changes are pushed up.
export function useSync(progress: Progress, setProgress: Dispatch<SetStateAction<Progress>>): Sync {
  const [userId, setUserId] = useState<string | null>(null)
  const [email, setEmail] = useState<string | null>(null)
  const [status, setStatus] = useState<SyncStatus>('syncing') // only meaningful while signed in
  const latest = useRef(progress)
  const server = useRef<Progress | null>(null) // what the server is known to hold; null = not synced yet

  useEffect(() => {
    latest.current = progress
  }, [progress])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setUserId(data.session?.user.id ?? null)
      setEmail(data.session?.user.email ?? null)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null)
      setEmail(session?.user.email ?? null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const syncNow = useCallback(async () => {
    if (!supabase || !userId) return
    setStatus('syncing')
    const { data, error } = await supabase.from('progress').select('level_id, stars, mission')
    if (error) return setStatus(failed())
    const remote = fromRows(data)
    const merged = mergeProgress(latest.current, remote)
    const missing = diffProgress(merged, remote)
    if (Object.keys(missing).length) {
      const { error: upErr } = await upload(missing)
      if (upErr) return setStatus(failed())
    }
    server.current = merged
    setProgress((p) => mergeProgress(p, merged))
    setStatus('synced')
  }, [userId, setProgress])

  // full sync on sign-in; reset on sign-out
  useEffect(() => {
    // starting a network sync is the external work this effect exists for
    // oxlint-disable-next-line react/set-state-in-effect
    if (userId) void syncNow()
    else server.current = null
  }, [userId, syncNow])

  // push improvements shortly after they happen
  useEffect(() => {
    if (!supabase || !userId || !server.current) return
    const changes = diffProgress(progress, server.current)
    if (!Object.keys(changes).length) return
    const t = setTimeout(async () => {
      setStatus('syncing')
      const { error } = await upload(changes)
      if (error) return setStatus(failed())
      server.current = mergeProgress(server.current ?? {}, changes)
      setStatus('synced')
    }, 600)
    return () => clearTimeout(t)
  }, [progress, userId])

  // catch up after the phone comes back online
  useEffect(() => {
    const onOnline = () => void syncNow()
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [syncNow])

  const sendCode = useCallback(async (address: string) => {
    if (!supabase) return 'Cloud sync is not configured.'
    const { error } = await supabase.auth.signInWithOtp({ email: address, options: { shouldCreateUser: true } })
    return error ? error.message : null
  }, [])

  const verifyCode = useCallback(async (address: string, code: string) => {
    if (!supabase) return 'Cloud sync is not configured.'
    const { error } = await supabase.auth.verifyOtp({ email: address, token: code, type: 'email' })
    return error ? error.message : null
  }, [])

  const signOut = useCallback(async () => {
    // 'local' = only this device; the phone stays signed in when the laptop signs out
    if (supabase) await supabase.auth.signOut({ scope: 'local' })
  }, [])

  const shown: SyncStatus = !supabase ? 'off' : userId ? status : 'signed-out'
  return { configured: !!supabase, userId, email, status: shown, sendCode, verifyCode, signOut, syncNow }
}
