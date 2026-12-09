import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { usePageTitle } from '../lib/a11y'
import { EMAIL_RE } from '../lib/authErrors'
import { supabase } from '../lib/supabase'
import { AuthLayout } from '../components/layout/AuthLayout'
import { Field } from '../components/ui/Field'

/** Ask for a password reset email. */
export function ForgotPassword() {
  usePageTitle('Reset password')
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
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
    // Same message whether or not the account exists, so this form can't be used to discover accounts.
    setSent(true)
  }

  return (
    <AuthLayout>
      <h1 className="display auth-title">Reset your password</h1>
      {sent ? (
        <>
          <p className="alert alert-info" role="status">
            If an account exists for {email.trim()}, we've sent a link to reset the password. Check your inbox and spam folder.
          </p>
          <p className="auth-switch"><Link to="/login">Back to log in</Link></p>
        </>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <p className="lede auth-lede">Enter your account email and we'll send you a link to choose a new password.</p>
          {error && <p className="alert alert-error" role="alert" id="form-error">{error}</p>}
          <Field
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            errorId={error ? 'form-error' : undefined}
            autoFocus
          />
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Sending…' : 'Send reset link'}
          </button>
          <p className="auth-switch"><Link to="/login">Back to log in</Link></p>
        </form>
      )}
    </AuthLayout>
  )
}
