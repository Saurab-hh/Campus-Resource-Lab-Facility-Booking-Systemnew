// Labels for the choices defined in the Django models
export const RESOURCE_TYPES = {
  CLASSROOM: 'Classroom',
  LAB: 'Laboratory',
  SEMINAR_HALL: 'Seminar Hall',
  CONFERENCE_ROOM: 'Conference Room',
  EQUIPMENT: 'Equipment',
}

export const ROLE_LABELS = {
  STUDENT: 'Student',
  FACULTY: 'Faculty',
  ADMIN: 'Administrator',
}

export const BOOKING_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED']

// Today's date as YYYY-MM-DD in the user's local time (used as the minimum for date inputs)
export function todayISO() {
  const d = new Date()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

// "2026-11-30" -> "30 Nov 2026"
export function formatDate(isoDate) {
  if (!isoDate) return ''
  const [y, m, d] = isoDate.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

// "14:30:00" -> "2:30 PM"
export function formatTime(time) {
  if (!time) return ''
  const [h, m] = time.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 === 0 ? 12 : h % 12
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`
}

export const formatTimeRange = (start, end) => `${formatTime(start)} – ${formatTime(end)}`

// Turns an Axios error into something a page can show.
// Returns { message, fields, conflicts }
//   message   -> one sentence for an alert box
//   fields    -> { fieldName: 'error text' } for 400 validation errors
//   conflicts -> list of booking-conflict messages from the backend
export function parseError(err) {
  if (!err.response) {
    return {
      message: 'Cannot reach the server. Please check that the Django backend is running.',
      fields: {},
      conflicts: [],
    }
  }

  const { status, data } = err.response
  let message = ''
  let conflicts = []
  const fields = {}

  if (status === 401) {
    message = 'Your session has expired. Please log in again.'
  } else if (status === 403) {
    message = data?.detail || 'You do not have permission to do this.'
  } else if (status >= 500) {
    message = 'Something went wrong on the server. Please try again.'
  } else if (data && typeof data === 'object') {
    if (data.error) message = data.error
    if (data.detail) message = data.detail
    if (Array.isArray(data.conflicts)) conflicts = data.conflicts
    if (Array.isArray(data.booking_conflicts)) {
      conflicts = data.booking_conflicts
      if (!message) message = 'This time slot is not available.'
    }
    const special = ['error', 'detail', 'conflicts', 'booking_conflicts']
    Object.entries(data).forEach(([key, value]) => {
      if (!special.includes(key)) {
        fields[key] = Array.isArray(value) ? value.join(' ') : String(value)
      }
    })
    if (!message && Object.keys(fields).length > 0) {
      message = 'Please fix the highlighted fields.'
    }
  }

  return { message: message || 'Request failed. Please try again.', fields, conflicts }
}
