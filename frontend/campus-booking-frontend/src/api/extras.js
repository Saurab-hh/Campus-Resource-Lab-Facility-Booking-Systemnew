import api from './client'

// Notifications
export const getNotifications = () => api.get('/notifications/').then((r) => r.data)
export const markNotificationRead = (id) => api.post(`/notifications/${id}/read/`).then((r) => r.data)
export const markAllNotificationsRead = () => api.post('/notifications/read-all/').then((r) => r.data)

// Admin Analytics & QR
export const getAdminAnalytics = () => api.get('/admin/analytics/').then((r) => r.data)
export const verifyBookingQR = (payload) => api.post('/admin/qr/verify/', payload).then((r) => r.data)

// Admin Maintenance
export const getMaintenances = () => api.get('/admin/maintenance/').then((r) => r.data)
export const createMaintenance = (data) => api.post('/admin/maintenance/', data).then((r) => r.data)
export const deleteMaintenance = (id) => api.delete(`/admin/maintenance/${id}/`).then((r) => r.data)

// Admin Users
export const getAdminUsers = (params) => api.get('/admin/users/', { params }).then((r) => r.data)
export const toggleUserActive = (id) => api.post(`/admin/users/${id}/toggle-active/`).then((r) => r.data)

// Booking QR & Check-in / Check-out
export const getBookingQR = (id) => api.get(`/bookings/${id}/qr/`).then((r) => r.data)
export const checkInBooking = (id) => api.post(`/bookings/${id}/check-in/`).then((r) => r.data)
export const checkOutBooking = (id) => api.post(`/bookings/${id}/check-out/`).then((r) => r.data)

// Auth extras
export const forgotPassword = (email) => api.post('/auth/forgot-password/', { email }).then((r) => r.data)
export const updateProfile = (data) => api.patch('/auth/profile/', data).then((r) => r.data)

// Smart Recommendations & Waitlist
export const recommendResources = (params) => api.get('/resources/recommend/', { params }).then((r) => r.data)
export const getWaitlist = () => api.get('/waitlist/').then((r) => r.data)
export const joinWaitlist = (data) => api.post('/waitlist/', data).then((r) => r.data)
