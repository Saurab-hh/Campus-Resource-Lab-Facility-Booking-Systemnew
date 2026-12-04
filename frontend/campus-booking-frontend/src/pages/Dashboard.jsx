import { useAuth } from '../context/AuthContext'
import AdminDashboard from './AdminDashboard'
import UserDashboard from './UserDashboard'

// One route, two layouts: admins see system statistics, everyone else sees their own bookings
export default function Dashboard() {
  const { isAdmin } = useAuth()
  return isAdmin ? <AdminDashboard /> : <UserDashboard />
}
