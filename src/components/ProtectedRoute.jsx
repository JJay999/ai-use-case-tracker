import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Wrap pages that need a login. Not logged in -> /login.
// (This is only for UX: the real protection is RLS in the database.)
export default function ProtectedRoute() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <p className="py-16 text-center text-slate-500">Loading…</p>
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}

// Wrap manager-only pages (inside ProtectedRoute). Not a manager -> /use-cases.
// UX only: RLS in the database is what really limits what a user can read and change.
export function ManagerRoute() {
  const { isManager, profileLoading } = useAuth()

  if (profileLoading) {
    return <p className="py-16 text-center text-slate-500">Loading…</p>
  }

  if (!isManager) {
    return <Navigate to="/use-cases" replace />
  }

  return <Outlet />
}

// Wrap pages only for visitors (login, sign-up). Logged in -> /use-cases.
export function GuestOnlyRoute() {
  const { user, loading } = useAuth()

  if (loading) {
    return <p className="py-16 text-center text-slate-500">Loading…</p>
  }

  if (user) {
    return <Navigate to="/use-cases" replace />
  }

  return <Outlet />
}
