import client from './client'

// GET /api/bookings/ -> admin gets every booking, other users get only their own
export const getBookings = () => client.get('/bookings/').then((r) => r.data)

// POST /api/bookings/
export const createBooking = (data) => client.post('/bookings/', data).then((r) => r.data)

// PATCH /api/bookings/<id>/cancel/  (owner only, PENDING only)
export const cancelBooking = (id) => client.patch(`/bookings/${id}/cancel/`).then((r) => r.data)

// PATCH /api/bookings/<id>/review/  body: { action: 'APPROVE' | 'REJECT', rejection_reason }
export const reviewBooking = (id, action, rejection_reason = '') =>
  client.patch(`/bookings/${id}/review/`, { action, rejection_reason }).then((r) => r.data)

// GET /api/availability/?resource=&date=&start_time=&end_time=
export const checkAvailability = (params) =>
  client.get('/availability/', { params }).then((r) => r.data)

// GET /api/student-groups/
export const getStudentGroups = () => client.get('/student-groups/').then((r) => r.data)

// GET /api/timetable/
export const getTimetable = () => client.get('/timetable/').then((r) => r.data)

// GET /api/admin/dashboard/ -> counts only (admin only)
export const getAdminDashboard = () => client.get('/admin/dashboard/').then((r) => r.data)
