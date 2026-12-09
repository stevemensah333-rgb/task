import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { usePageTitle } from '../lib/a11y'
import { ThemeToggle } from '../components/ThemeToggle'
import { EMAIL_RE, friendlyError, type Mode } from '../lib/authErrors'

export function AuthForm({ mode }: { mode: Mode }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const isLogin = mode === 'login'
  usePageTitle(isLogin ? 'Log in' : 'Sign up')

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
        // RedirectIfAuthed handles the redirect once the session is set.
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
    <main className="auth-page" id="main">
      <ThemeToggle className="auth-theme" />
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <h1>{isLogin ? 'Log in' : 'Create your account'}</h1>
        <p className="muted">{isLogin ? 'Welcome back to your to-do lists.' : 'Sign up to start making lists.'}</p>

        {error && <p className="alert alert-error" role="alert" id="form-error">{error}</p>}
        {info && <p className="alert alert-info" role="status">{info}</p>}

        <label htmlFor="email">Email</label>
        <input
          id="email"
          aria-invalid={!!error}
          aria-describedby={error ? "form-error" : undefined}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoFocus
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          aria-invalid={!!error}
          aria-describedby={error ? "form-error" : undefined}
          type="password"
          autoComplete={isLogin ? 'current-password' : 'new-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {!isLogin && <small className="muted">At least 6 characters.</small>}
        {isLogin && <Link to="/forgot-password" className="forgot">Forgot password?</Link>}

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
