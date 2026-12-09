import { Link, Outlet, useNavigate } from 'react-router-dom'
import { ListsProvider } from '../../hooks/useLists'
import { announce } from '../../lib/a11y'
import { useAuth } from '../../lib/auth'
import { APP_NAME } from '../../lib/brand'
import { supabase } from '../../lib/supabase'
import { Icon } from '../ui/Icon'
import { ThemeToggle } from '../ui/ThemeToggle'
import { Sidebar } from './Sidebar'

/** Frame for signed-in pages: top bar, sidebar (desktop) and the current page. */
export function AppLayout() {
  const { session } = useAuth()
  const navigate = useNavigate()

  async function logOut() {
    await supabase.auth.signOut()
    announce('Logged out.')
    navigate('/login', { replace: true })
  }

  return (
    <ListsProvider>
      <a href="#main" className="skip-link">Skip to main content</a>
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true"><Icon name="check" size={16} /></span>
          {APP_NAME}
        </Link>
        <div className="topbar-actions">
          <span className="topbar-email">{session?.user.email}</span>
          <ThemeToggle />
          <button type="button" className="icon-btn" onClick={logOut} aria-label="Log out" title="Log out">
            <Icon name="logout" />
          </button>
        </div>
      </header>
      <div className="app-shell">
        <Sidebar />
        <main className="app-main" id="main" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </ListsProvider>
  )
}
