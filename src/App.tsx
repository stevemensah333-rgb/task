import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './lib/auth'
import { AppLayout } from './components/layout/AppLayout'
import { RedirectIfAuthed, RequireAuth } from './components/layout/RouteGuards'
import { AuthForm } from './pages/AuthForm'
import { ForgotPassword } from './pages/ForgotPassword'
import { ListPage } from './pages/ListPage'
import { OverviewPage } from './pages/OverviewPage'
import { ResetPassword } from './pages/ResetPassword'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Pages for signed-out visitors */}
          <Route element={<RedirectIfAuthed />}>
            <Route path="/login" element={<AuthForm mode="login" />} />
            <Route path="/signup" element={<AuthForm mode="signup" />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
          </Route>

          {/* Reached from the reset email, which signs the user in temporarily */}
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Pages for signed-in users */}
          <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<OverviewPage />} />
              <Route path="/lists/:id" element={<ListPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>

      {/* Screen readers read messages written here by announce() */}
      <div id="announcer" className="sr-only" role="status" aria-live="polite" aria-atomic="true" />
    </AuthProvider>
  )
}
