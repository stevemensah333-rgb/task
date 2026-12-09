export type Mode = 'login' | 'signup'

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function friendlyError(mode: Mode, err: { message: string; code?: string }): string {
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

