import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'

// Signed-out visitors never see list pages; they are sent to /login.
export function RequireAuth() {
  const { session, loading } = useAuth()
  const location = useLocation()
  if (loading) return <p className="center muted">Loading…</p>
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

// Logged-in users visiting /login or /signup go straight to their lists.
// If they were bounced here from a protected page, send them back to it.
export function RedirectIfAuthed() {
  const { session, loading } = useAuth()
  const location = useLocation()
  if (loading) return <p className="center muted">Loading…</p>
  const from = (location.state as { from?: string } | null)?.from
  if (session) return <Navigate to={from?.startsWith('/') ? from : '/'} replace />
  return <Outlet />
}
