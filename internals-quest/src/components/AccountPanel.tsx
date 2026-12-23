import { useEffect, useState } from 'react'
import type { Sync } from '../useSync.ts'

const STATUS_TEXT: Record<Sync['status'], string> = {
  off: 'Cloud sync is not set up. Progress is saved on this device only.',
  'signed-out': 'Sign in to keep progress in sync across your laptop and phone.',
  syncing: 'Syncing…',
  synced: 'All progress is synced.',
  offline: 'Offline. Progress is saved here and will sync when you reconnect.',
  error: 'Could not reach the server. Progress is saved here; try again later.',
}

interface Props {
  sync: Sync
  onClose: () => void
  onClearDevice: () => void
}

export function AccountPanel({ sync, onClose, onClearDevice }: Props) {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  const validCode = /^\d{6,10}$/.test(code.trim())

  async function send() {
    setBusy(true)
    setError(null)
    const err = await sync.sendCode(email.trim())
    setBusy(false)
    if (err) return setError(err)
    setStep('code')
    setCooldown(60)
  }

  async function verify() {
    setBusy(true)
    setError(null)
    const err = await sync.verifyCode(email.trim(), code.trim())
    setBusy(false)
    if (err) return setError(err)
    setCode('')
    setStep('email')
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Account and sync" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>Account & sync</h2>
          <button className="btn ghost tiny" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <p className={`sync-line ${sync.status}`}>{STATUS_TEXT[sync.status]}</p>

        {sync.configured && sync.email && (
          <>
            <p>
              Signed in as <b>{sync.email}</b>
            </p>
            <div className="controls">
              <button className="btn" onClick={() => void sync.syncNow()} disabled={sync.status === 'syncing'}>
                Sync now
              </button>
              <button className="btn" onClick={() => void sync.signOut()}>
                Sign out
              </button>
              <button
                className="btn ghost"
                onClick={() => {
                  if (!confirm('Sign out and remove progress stored on this device? Your synced progress stays on the server.')) return
                  void sync.signOut().then(onClearDevice)
                }}
              >
                Sign out & clear this device
              </button>
            </div>
          </>
        )}

        {sync.configured && !sync.email && step === 'email' && (
          <form
            className="auth-form"
            onSubmit={(e) => {
              e.preventDefault()
              if (validEmail && !busy) void send()
            }}
          >
            <label htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} required />
            <button className="btn primary" disabled={!validEmail || busy}>
              {busy ? 'Sending…' : 'Email me a sign-in code'}
            </button>
            <small className="dim">No password. We only store your email, your level progress and your practice history.</small>
          </form>
        )}

        {sync.configured && !sync.email && step === 'code' && (
          <form
            className="auth-form"
            onSubmit={(e) => {
              e.preventDefault()
              if (validCode && !busy) void verify()
            }}
          >
            <label htmlFor="code">Code sent to {email.trim()}</label>
            <input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              maxLength={10}
              placeholder="123456"
              required
            />
            <button className="btn primary" disabled={!validCode || busy}>
              {busy ? 'Checking…' : 'Sign in'}
            </button>
            <div className="controls">
              <button type="button" className="btn ghost tiny" disabled={cooldown > 0 || busy} onClick={() => void send()}>
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
              </button>
              <button type="button" className="btn ghost tiny" onClick={() => (setStep('email'), setError(null))}>
                Use a different email
              </button>
            </div>
          </form>
        )}

        {error && <p className="sim-msg bad">{error}</p>}
      </div>
    </div>
  )
}
