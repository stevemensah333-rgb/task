import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { usePageTitle } from '../lib/a11y'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { AuthLayout } from '../components/layout/AuthLayout'
import { Field } from '../components/ui/Field'

/**
 * Landing page for the emailed reset link. The link signs the user in with a
 * short-lived recovery session; here they choose a new password.
 */
export function ResetPassword() {
  usePageTitle('Choose a new password')
  const { session, loading } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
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

  if (loading) return <p className="center-note">Loading…</p>

  const errorId = error ? 'form-error' : undefined

  return (
    <AuthLayout>
      {!session ? (
        <>
          <h1 className="display auth-title">Link expired</h1>
          <p className="lede auth-lede">This reset link is invalid or has expired.</p>
          <Link to="/forgot-password" className="btn btn-primary btn-block">Request a new link</Link>
        </>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <h1 className="display auth-title">Choose a new password</h1>
          <p className="lede auth-lede">For {session.user.email}</p>
          {error && <p className="alert alert-error" role="alert" id="form-error">{error}</p>}
          <Field
            id="new-password"
            label="New password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            errorId={errorId}
            hint="At least 6 characters."
            autoFocus
          />
          <Field
            id="confirm-password"
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            errorId={errorId}
          />
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Saving…' : 'Save new password'}
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
