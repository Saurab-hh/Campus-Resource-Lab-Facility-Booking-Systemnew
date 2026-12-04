import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import Loading from './Loading'
import EmptyState from './EmptyState'

// Wrap routes with this to require login, and optionally a role: <ProtectedRoute roles={['ADMIN']} />
export default function ProtectedRoute({ roles }) {
  const { user, checking } = useAuth()
  const location = useLocation()

  if (checking) return <Loading text="Checking your session…" full />

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Access denied"
        text="Your account does not have permission to view this page."
      />
    )
  }

  return <Outlet />
}
