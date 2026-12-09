import { Link, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { ThemeToggle } from './ThemeToggle'
import { announce } from '../lib/a11y'

export function Layout() {
  const { session } = useAuth()
  const navigate = useNavigate()

  async function logOut() {
    await supabase.auth.signOut()
    announce('Logged out.')
    navigate('/login', { replace: true })
  }

  return (
    <>
      <a href="#main" className="skip-link">Skip to main content</a>
      <header className="topbar">
        <Link to="/" className="brand">✓ To-Do</Link>
        <div className="topbar-right">
          <span className="muted email">{session?.user.email}</span>
          <ThemeToggle />
          <button className="btn-secondary" onClick={logOut}>Log out</button>
        </div>
      </header>
      <main className="container" id="main" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  )
}
