import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { usePageTitle } from '../lib/a11y'
import { EMAIL_RE, friendlyError, type Mode } from '../lib/authErrors'
import { supabase } from '../lib/supabase'
import { AuthLayout } from '../components/layout/AuthLayout'
import { Field } from '../components/ui/Field'

/** Log in or sign up, depending on `mode`. */
export function AuthForm({ mode }: { mode: Mode }) {
  const isLogin = mode === 'login'
  usePageTitle(isLogin ? 'Log in' : 'Sign up')
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  /** Check the fields before calling Supabase; returns an error message or null. */
  function validate(trimmedEmail: string): string | null {
    if (!trimmedEmail && !password) return 'Please enter your email and password.'
    if (!trimmedEmail) return 'Please enter your email.'
    if (!password) return 'Please enter your password.'
    if (!EMAIL_RE.test(trimmedEmail)) return 'Please enter a valid email address.'
    if (!isLogin && password.length < 6) return 'Password must be at least 6 characters.'
    return null
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setInfo(null)
    const trimmedEmail = email.trim()
    const problem = validate(trimmedEmail)
    if (problem) return setError(problem)

    setBusy(true)
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email: trimmedEmail, password })
        if (error) return setError(friendlyError(mode, error))
        // <RedirectIfAuthed> takes the user onward once the session exists.
      } else {
        const { data, error } = await supabase.auth.signUp({ email: trimmedEmail, password })
        if (error) return setError(friendlyError(mode, error))
        // With email confirmation on, Supabase hides duplicates by returning a user with no identities.
        if (data.user?.identities?.length === 0) return setError('An account with this email already exists. Try logging in instead.')
        if (!data.session) return setInfo('Account created. Check your email to confirm it, then log in.')
        navigate('/', { replace: true })
      }
    } catch {
      setError('Network error. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  const errorId = error ? 'form-error' : undefined

  return (
    <AuthLayout>
      <form onSubmit={handleSubmit} noValidate>
        <h1 className="display auth-title">{isLogin ? 'Welcome back' : 'Create your account'}</h1>
        <p className="lede auth-lede">{isLogin ? 'Log in to pick up where you left off.' : 'It takes ten seconds. No credit card, no fuss.'}</p>

        {error && <p className="alert alert-error" role="alert" id="form-error">{error}</p>}
        {info && <p className="alert alert-info" role="status">{info}</p>}

        <Field
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          errorId={errorId}
          autoFocus
        />
        <Field
          id="password"
          label="Password"
          type="password"
          autoComplete={isLogin ? 'current-password' : 'new-password'}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          errorId={errorId}
          hint={isLogin ? undefined : 'At least 6 characters.'}
        />
        {isLogin && <Link to="/forgot-password" className="auth-forgot">Forgot password?</Link>}

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}
        </button>

        <p className="auth-switch">
          {isLogin ? (
            <>New here? <Link to="/signup">Create an account</Link></>
          ) : (
            <>Already have an account? <Link to="/login">Log in</Link></>
          )}
        </p>
      </form>
    </AuthLayout>
  )
}
