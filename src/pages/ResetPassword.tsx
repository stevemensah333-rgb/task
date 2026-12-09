import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { usePageTitle } from '../lib/a11y'
import { ThemeToggle } from '../components/ThemeToggle'
import { useAuth } from '../lib/auth'

// The emailed link signs the user in with a short-lived recovery session,
// then lands here so they can choose a new password.
export function ResetPassword() {
  const { session, loading } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  usePageTitle('Choose a new password')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!password || !confirm) return setError('Please fill in both fields.')
    if (password.length < 6) return setError('Password must be at least 6 characters.')
    if (password !== confirm) return setError("The passwords don't match.")
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error?.code === 'same_password') return setError('Choose a password different from your old one.')
    if (error) return setError('Could not update your password. The link may have expired; request a new one.')
    navigate('/', { replace: true })
  }

  if (loading) return <p className="center muted">Loading…</p>

  return (
    <main className="auth-page" id="main">
      <ThemeToggle className="auth-theme" />
      {!session ? (
        <div className="card auth-card">
          <h1>Link expired</h1>
          <p className="muted">This reset link is invalid or has expired.</p>
          <p className="switch"><Link to="/forgot-password">Request a new link</Link></p>
        </div>
      ) : (
        <form className="card auth-card" onSubmit={onSubmit} noValidate>
          <h1>Choose a new password</h1>
          <p className="muted">For {session.user.email}</p>
          {error && <p className="alert alert-error" role="alert" id="form-error">{error}</p>}
          <label htmlFor="new-password">New password</label>
          <input id="new-password"
          aria-invalid={!!error}
          aria-describedby={error ? "form-error" : undefined} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
          <label htmlFor="confirm-password">Confirm new password</label>
          <input id="confirm-password"
          aria-invalid={!!error}
          aria-describedby={error ? "form-error" : undefined} type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <small className="muted">At least 6 characters.</small>
          <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
        </form>
      )}
    </main>
  )
}
