import type { ReactNode } from 'react'
import { APP_NAME } from '../../lib/brand'
import { Icon } from '../ui/Icon'
import { Illustration } from '../ui/Illustration'
import { ThemeToggle } from '../ui/ThemeToggle'

/** Split screen for login, sign-up and password pages: a welcome panel and the form. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth-shell">
      <aside className="auth-panel" aria-hidden="true">
        <div className="brand brand-large">
          <span className="brand-mark"><Icon name="check" size={18} /></span>
          {APP_NAME}
        </div>
        <div className="auth-panel-body">
          <Illustration name="welcome" size={220} />
          <p className="auth-tagline">A calmer place for everything you need to do.</p>
          <ul className="auth-points">
            <li>Lists that sync across all your devices</li>
            <li>Due dates that gently nudge you</li>
            <li>Share a list with the people you plan with</li>
          </ul>
        </div>
      </aside>
      <main className="auth-main" id="main">
        <div className="auth-top">
          <div className="brand auth-mobile-brand">
            <span className="brand-mark" aria-hidden="true"><Icon name="check" size={16} /></span>
            {APP_NAME}
          </div>
          <ThemeToggle />
        </div>
        <div className="auth-card">{children}</div>
      </main>
    </div>
  )
}
