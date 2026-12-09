import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './lib/auth'
import { RedirectIfAuthed, RequireAuth } from './components/RequireAuth'
import { Layout } from './components/Layout'
import { AuthForm } from './pages/AuthForm'
import { ListsPage } from './pages/ListsPage'
import { ListPage } from './pages/ListPage'
import { ForgotPassword } from './pages/ForgotPassword'
import { ResetPassword } from './pages/ResetPassword'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<RedirectIfAuthed />}>
            <Route path="/login" element={<AuthForm mode="login" />} />
            <Route path="/signup" element={<AuthForm mode="signup" />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
          </Route>
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route element={<RequireAuth />}>
            <Route element={<Layout />}>
              <Route path="/" element={<ListsPage />} />
              <Route path="/lists/:id" element={<ListPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <div id="announcer" className="sr-only" role="status" aria-live="polite" aria-atomic="true" />
    </AuthProvider>
  )
}
