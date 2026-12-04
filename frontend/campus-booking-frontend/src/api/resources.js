import client from './client'

// GET /api/resources/ -> active resources only (any logged-in user)
export const getActiveResources = () => client.get('/resources/').then((r) => r.data)

// GET /api/admin/resources/ -> all resources, including inactive (admin only)
export const getAllResources = () => client.get('/admin/resources/').then((r) => r.data)

// POST /api/admin/resources/
export const createResource = (data) => client.post('/admin/resources/', data).then((r) => r.data)

// PATCH /api/admin/resources/<id>/
export const updateResource = (id, data) =>
  client.patch(`/admin/resources/${id}/`, data).then((r) => r.data)

// DELETE /api/admin/resources/<id>/ -> the backend does a "soft delete" (is_active = false)
export const deactivateResource = (id) => client.delete(`/admin/resources/${id}/`)
