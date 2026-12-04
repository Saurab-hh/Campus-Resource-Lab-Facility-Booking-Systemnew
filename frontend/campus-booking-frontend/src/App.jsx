import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Resources from './pages/Resources'
import Availability from './pages/Availability'
import NewBooking from './pages/NewBooking'
import MyBookings from './pages/MyBookings'
import Timetable from './pages/Timetable'
import AdminResources from './pages/AdminResources'
import AdminApprovals from './pages/AdminApprovals'
import AdminAnalytics from './pages/AdminAnalytics'
import AdminMaintenance from './pages/AdminMaintenance'
import AdminUsers from './pages/AdminUsers'
import Notifications from './pages/Notifications'
import Profile from './pages/Profile'
import ForgotPassword from './pages/ForgotPassword'

export default function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      {/* Pages for any logged-in user */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/resources" element={<Resources />} />
          <Route path="/availability" element={<Availability />} />
          <Route path="/bookings" element={<MyBookings />} />
          <Route path="/bookings/new" element={<NewBooking />} />
          <Route path="/timetable" element={<Timetable />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/profile" element={<Profile />} />

          {/* Admin-only pages */}
          <Route element={<ProtectedRoute roles={['ADMIN']} />}>
            <Route path="/admin/analytics" element={<AdminAnalytics />} />
            <Route path="/admin/approvals" element={<AdminApprovals />} />
            <Route path="/admin/resources" element={<AdminResources />} />
            <Route path="/admin/maintenance" element={<AdminMaintenance />} />
            <Route path="/admin/users" element={<AdminUsers />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
