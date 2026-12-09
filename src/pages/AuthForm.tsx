import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

type Mode = 'login' | 'signup'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function friendlyError(mode: Mode, err: { message: string; code?: string }): string {
  const code = err.code ?? ''
  const msg = err.message.toLowerCase()
  if (code === 'invalid_credentials' || msg.includes('invalid login credentials'))
    return 'Wrong email or password.'
  if (code === 'email_not_confirmed') return 'Please confirm your email address first. Check your inbox.'
  if (code === 'user_already_exists' || code === 'email_exists' || msg.includes('already registered'))
    return 'An account with this email already exists. Try logging in instead.'
  if (code === 'weak_password' || msg.includes('password should be'))
    return 'Password is too weak. Use at least 6 characters.'
  if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit')
    return 'Too many attempts. Please wait a minute and try again.'
  if (code === 'validation_failed' || msg.includes('invalid format')) return 'Please enter a valid email address.'
  return mode === 'login' ? `Could not log in: ${err.message}` : `Could not sign up: ${err.message}`
}

export function AuthForm({ mode }: { mode: Mode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const isLogin = mode === 'login'

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setInfo(null)

    const trimmedEmail = email.trim()
    if (!trimmedEmail && !password) return setError('Please enter your email and password.')
    if (!trimmedEmail) return setError('Please enter your email.')
    if (!password) return setError('Please enter your password.')
    if (!EMAIL_RE.test(trimmedEmail)) return setError('Please enter a valid email address.')
    if (!isLogin && password.length < 6) return setError('Password must be at least 6 characters.')

    setBusy(true)
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email: trimmedEmail, password })
        if (error) return setError(friendlyError(mode, error))
        const from = (location.state as { from?: string } | null)?.from
        navigate(from && from !== '/login' ? from : '/', { replace: true })
      } else {
        const { data, error } = await supabase.auth.signUp({ email: trimmedEmail, password })
        if (error) return setError(friendlyError(mode, error))
        // With email confirmation on, Supabase hides duplicates by returning a user with no identities.
        if (data.user && data.user.identities?.length === 0)
          return setError('An account with this email already exists. Try logging in instead.')
        if (!data.session) {
          setInfo('Account created. Check your email to confirm it, then log in.')
          return
        }
        navigate('/', { replace: true })
      }
    } catch {
      setError('Network error. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <h1>{isLogin ? 'Log in' : 'Create your account'}</h1>
        <p className="muted">{isLogin ? 'Welcome back to your to-do lists.' : 'Sign up to start making lists.'}</p>

        {error && <p className="alert alert-error" role="alert">{error}</p>}
        {info && <p className="alert alert-info" role="status">{info}</p>}

        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoFocus
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          autoComplete={isLogin ? 'current-password' : 'new-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {!isLogin && <small className="muted">At least 6 characters.</small>}

        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? 'Please wait…' : isLogin ? 'Log in' : 'Sign up'}
        </button>

        <p className="muted switch">
          {isLogin ? (
            <>No account yet? <Link to="/signup">Sign up</Link></>
          ) : (
            <>Already have an account? <Link to="/login">Log in</Link></>
          )}
        </p>
      </form>
    </main>
  )
}
