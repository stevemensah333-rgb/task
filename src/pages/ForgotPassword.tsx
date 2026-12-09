import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { usePageTitle } from '../lib/a11y'
import { ThemeToggle } from '../components/ThemeToggle'
import { EMAIL_RE } from '../lib/authErrors'

export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  usePageTitle('Reset password')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const value = email.trim()
    if (!value) return setError('Please enter your email.')
    if (!EMAIL_RE.test(value)) return setError('Please enter a valid email address.')
    setBusy(true)
    const { error } = await supabase.auth.resetPasswordForEmail(value, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setBusy(false)
    if (error?.code === 'over_email_send_rate_limit' || error?.status === 429)
      return setError('Too many reset emails were sent recently. Please wait a while and try again.')
    if (error && error.status !== 400 && error.status !== 422) return setError('Could not send the email. Please try again.')
    // Same message whether or not the account exists, so this can't be used to discover accounts.
    setSent(true)
  }

  return (
    <main className="auth-page" id="main">
      <ThemeToggle className="auth-theme" />
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <h1>Reset your password</h1>
        {sent ? (
          <>
            <p className="alert alert-info" role="status">
              If an account exists for {email.trim()}, we've sent a link to reset the password. Check your inbox and spam folder.
            </p>
            <p className="switch"><Link to="/login">Back to log in</Link></p>
          </>
        ) : (
          <>
            <p className="muted">Enter your account email and we'll send you a reset link.</p>
            {error && <p className="alert alert-error" role="alert" id="form-error">{error}</p>}
            <label htmlFor="email">Email</label>
            <input id="email"
          aria-invalid={!!error}
          aria-describedby={error ? "form-error" : undefined} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
            <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
            <p className="muted switch"><Link to="/login">Back to log in</Link></p>
          </>
        )}
      </form>
    </main>
  )
}
