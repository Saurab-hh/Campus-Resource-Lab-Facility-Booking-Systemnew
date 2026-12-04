import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import useFetch from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import { getActiveResources } from '../api/resources'
import { createBooking, getStudentGroups, checkAvailability } from '../api/bookings'
import { parseError, todayISO } from '../utils/format'
import PageHeader from '../components/PageHeader'
import Loading from '../components/Loading'
import ErrorAlert from '../components/ErrorAlert'
import SuccessAlert from '../components/SuccessAlert'

// Loads the two dropdown lists at once
const loadFormOptions = async () => {
  const [resources, groups] = await Promise.all([getActiveResources(), getStudentGroups()])
  return { resources, groups }
}

export default function NewBooking() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { data, loading, error } = useFetch(loadFormOptions)

  // The Resources / Availability pages can pre-fill some fields through router state
  const preset = location.state || {}
  const [form, setForm] = useState({
    resource: preset.resource ? String(preset.resource) : '',
    student_group: '',
    subject: '',
    purpose: '',
    date: preset.date || todayISO(),
    start_time: preset.start_time || '',
    end_time: preset.end_time || '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [checking, setChecking] = useState(false)
  const [formError, setFormError] = useState('')
  const [conflicts, setConflicts] = useState([])
  const [fieldErrors, setFieldErrors] = useState({})
  const [availableMsg, setAvailableMsg] = useState('')

  const update = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setAvailableMsg('')
  }

  function clearMessages() {
    setFormError('')
    setConflicts([])
    setFieldErrors({})
    setAvailableMsg('')
  }

  const hasSlot = form.resource && form.date && form.start_time && form.end_time

  async function handleCheck() {
    clearMessages()
    if (form.end_time <= form.start_time) {
      setFormError('End time must be later than start time.')
      return
    }
    setChecking(true)
    try {
      const result = await checkAvailability({
        resource: form.resource,
        date: form.date,
        start_time: form.start_time,
        end_time: form.end_time,
      })
      if (result.available) {
        setAvailableMsg('This slot is currently available.')
      } else {
        setFormError('This slot is not available.')
        setConflicts(result.conflicts)
      }
    } catch (err) {
      setFormError(parseError(err).message)
    } finally {
      setChecking(false)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    clearMessages()

    if (form.end_time <= form.start_time) {
      setFieldErrors({ end_time: 'End time must be later than start time.' })
      return
    }

    // Build the request body exactly as the backend's BookingSerializer expects
    const body = {
      resource: Number(form.resource),
      subject: form.subject.trim(),
      purpose: form.purpose.trim(),
      date: form.date,
      start_time: form.start_time,
      end_time: form.end_time,
    }
    if (form.student_group) body.student_group = Number(form.student_group)
    // Faculty users are recorded as the faculty member for the class
    if (user.role === 'FACULTY') body.faculty = user.id

    setSubmitting(true)
    try {
      await createBooking(body)
      navigate('/bookings', { state: { created: true } })
    } catch (err) {
      const parsed = parseError(err)
      setFormError(parsed.message)
      setConflicts(parsed.conflicts)
      setFieldErrors(parsed.fields)
    } finally {
      setSubmitting(false)
    }
  }

  const FieldError = ({ name }) =>
    fieldErrors[name] ? <p className="field-error">{fieldErrors[name]}</p> : null

  if (loading) return <Loading text="Loading form…" />
  if (error) return <ErrorAlert message={error} />

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="New Booking Request"
        subtitle="Your request will be reviewed by an administrator."
      />

      <form onSubmit={handleSubmit} className="panel space-y-5 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="resource">Resource *</label>
            <select id="resource" name="resource" className="input" value={form.resource} onChange={update} required>
              <option value="">Select a resource…</option>
              {data.resources.map((r) => (
                <option key={r.id} value={r.id}>{r.name} — {r.location}</option>
              ))}
            </select>
            <FieldError name="resource" />
          </div>
          <div>
            <label className="label" htmlFor="student_group">Student group (optional)</label>
            <select id="student_group" name="student_group" className="input" value={form.student_group} onChange={update}>
              <option value="">None</option>
              {data.groups.map((g) => (
                <option key={g.id} value={g.id}>{g.code} — {g.name}</option>
              ))}
            </select>
            <FieldError name="student_group" />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="subject">Subject / event title *</label>
          <input id="subject" name="subject" className="input" maxLength={150} value={form.subject} onChange={update} required />
          <FieldError name="subject" />
        </div>

        <div>
          <label className="label" htmlFor="purpose">Purpose *</label>
          <textarea id="purpose" name="purpose" rows={3} className="input" value={form.purpose} onChange={update} required />
          <FieldError name="purpose" />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="date">Date *</label>
            <input id="date" name="date" type="date" min={todayISO()} className="input" value={form.date} onChange={update} required />
            <FieldError name="date" />
          </div>
          <div>
            <label className="label" htmlFor="start_time">Start time *</label>
            <input id="start_time" name="start_time" type="time" className="input" value={form.start_time} onChange={update} required />
            <FieldError name="start_time" />
          </div>
          <div>
            <label className="label" htmlFor="end_time">End time *</label>
            <input id="end_time" name="end_time" type="time" className="input" value={form.end_time} onChange={update} required />
            <FieldError name="end_time" />
          </div>
        </div>

        <ErrorAlert message={formError} conflicts={conflicts} />
        <SuccessAlert message={availableMsg} />

        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4">
          <button type="button" className="btn-secondary" onClick={handleCheck} disabled={!hasSlot || checking}>
            {checking && <Loader2 className="h-4 w-4 animate-spin" />}
            Check availability
          </button>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Submitting…' : 'Submit request'}
          </button>
        </div>
      </form>
    </div>
  )
}
