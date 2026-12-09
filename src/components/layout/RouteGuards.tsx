import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../lib/auth'

/** Wraps signed-in pages. Signed-out visitors are sent to /login (remembering where they were going). */
export function RequireAuth() {
  const { session, loading } = useAuth()
  const location = useLocation()
  if (loading) return <p className="center-note">Loading…</p>
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

/**
 * Wraps /login, /signup and /forgot-password. Signed-in users are sent on:
 * back to the page they originally wanted, or to the overview.
 */
export function RedirectIfAuthed() {
  const { session, loading } = useAuth()
  const location = useLocation()
  if (loading) return <p className="center-note">Loading…</p>
  const from = (location.state as { from?: string } | null)?.from
  if (session) return <Navigate to={from?.startsWith('/') ? from : '/'} replace />
  return <Outlet />
}
