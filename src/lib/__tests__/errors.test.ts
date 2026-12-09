import { describe, expect, it } from 'vitest'
import { EMAIL_RE, friendlyError } from '../authErrors'
import { shareErrorMessage } from '../shareErrors'
import { nextTheme } from '../theme'

describe('friendlyError', () => {
  it('maps wrong credentials', () =>
    expect(friendlyError('login', { code: 'invalid_credentials', message: 'Invalid login credentials' })).toBe('Wrong email or password.'))
  it('maps duplicate accounts', () =>
    expect(friendlyError('signup', { code: 'user_already_exists', message: 'User already registered' })).toMatch(/already exists/))
  it('maps weak passwords', () =>
    expect(friendlyError('signup', { code: 'weak_password', message: 'Password should be at least 6 characters' })).toMatch(/too weak/))
  it('maps rate limits', () =>
    expect(friendlyError('login', { code: 'over_request_rate_limit', message: 'x' })).toMatch(/Too many attempts/))
  it('falls back to the raw message with context', () =>
    expect(friendlyError('signup', { message: 'Something odd' })).toBe('Could not sign up: Something odd'))
})

describe('EMAIL_RE', () => {
  it.each(['a@b.co', 'first.last@example.org'])('accepts %s', (e) => expect(EMAIL_RE.test(e)).toBe(true))
  it.each(['', 'nope', 'a@b', 'a b@c.com'])('rejects %s', (e) => expect(EMAIL_RE.test(e)).toBe(false))
})

describe('shareErrorMessage', () => {
  it('explains an unknown email', () => expect(shareErrorMessage('user_not_found')).toMatch(/No account/))
  it('explains sharing with yourself', () => expect(shareErrorMessage('cannot_share_with_self')).toMatch(/your own email/))
  it('explains non-owners', () => expect(shareErrorMessage('not_owner')).toMatch(/Only the owner/))
  it('has a generic fallback', () => expect(shareErrorMessage('boom')).toMatch(/Could not share/))
})

describe('nextTheme', () => {
  it('cycles system → light → dark → system', () => {
    expect(nextTheme('system')).toBe('light')
    expect(nextTheme('light')).toBe('dark')
    expect(nextTheme('dark')).toBe('system')
  })
})
