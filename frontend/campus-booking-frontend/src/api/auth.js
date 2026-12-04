import client from './client'

// POST /api/auth/login/  -> { token, user: { id, username, role, department } }
export const loginRequest = (username, password) =>
  client.post('/auth/login/', { username, password }, { skipAuth: true }).then((r) => r.data)

// POST /api/auth/register/  (role can only be STUDENT or FACULTY)
export const registerRequest = (form) =>
  client.post('/auth/register/', form, { skipAuth: true }).then((r) => r.data)

// GET /api/auth/profile/  -> { id, username, email, first_name, last_name, role, department }
export const getProfile = () => client.get('/auth/profile/').then((r) => r.data)
