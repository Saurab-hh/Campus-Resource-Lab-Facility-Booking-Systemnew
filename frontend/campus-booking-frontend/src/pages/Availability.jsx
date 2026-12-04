import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CheckCircle2, XCircle, Loader2, CalendarPlus } from 'lucide-react'
import useFetch from '../hooks/useFetch'
import { getActiveResources } from '../api/resources'
import { checkAvailability } from '../api/bookings'
import { parseError, todayISO, formatDate, formatTimeRange } from '../utils/format'
import PageHeader from '../components/PageHeader'
import Loading from '../components/Loading'
import ErrorAlert from '../components/ErrorAlert'

export default function Availability() {
  const location = useLocation()
  const { data: resources, loading, error } = useFetch(getActiveResources)

  const [form, setForm] = useState({
    resource: location.state?.resource ? String(location.state.resource) : '',
    date: todayISO(),
    start_time: '',
    end_time: '',
  })
  const [checking, setChecking] = useState(false)
  const [formError, setFormError] = useState('')
  const [result, setResult] = useState(null)

  const update = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setResult(null) // the old answer no longer matches the form
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setFormError('')
    setResult(null)

    if (form.end_time <= form.start_time) {
      setFormError('End time must be later than start time.')
      return
    }

    setChecking(true)
    try {
      const data = await checkAvailability(form)
      setResult({ ...data, resourceId: form.resource })
    } catch (err) {
      setFormError(parseError(err).message)
    } finally {
      setChecking(false)
    }
  }

  if (loading) return <Loading text="Loading resources…" />
  if (error) return <ErrorAlert message={error} />

  return (
    <div>
      <PageHeader
        title="Check Availability"
        subtitle="Pick a resource and a time slot to see if it is free. The check includes approved bookings and the timetable."
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <form onSubmit={handleSubmit} className="panel space-y-4 p-5 lg:col-span-2">
          <div>
            <label className="label" htmlFor="resource">Resource</label>
            <select id="resource" name="resource" className="input" value={form.resource} onChange={update} required>
              <option value="">Select a resource…</option>
              {resources.map((r) => (
                <option key={r.id} value={r.id}>{r.name} — {r.location}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="date">Date</label>
            <input id="date" name="date" type="date" min={todayISO()} className="input" value={form.date} onChange={update} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="start_time">Start time</label>
              <input id="start_time" name="start_time" type="time" className="input" value={form.start_time} onChange={update} required />
            </div>
            <div>
              <label className="label" htmlFor="end_time">End time</label>
              <input id="end_time" name="end_time" type="time" className="input" value={form.end_time} onChange={update} required />
            </div>
          </div>
          <ErrorAlert message={formError} />
          <button type="submit" className="btn-primary w-full" disabled={checking}>
            {checking && <Loader2 className="h-4 w-4 animate-spin" />}
            {checking ? 'Checking…' : 'Check availability'}
          </button>
        </form>

        {/* Result panel */}
        <div className="lg:col-span-3">
          {!result && (
            <div className="panel flex h-full min-h-[200px] items-center justify-center p-6 text-center text-sm text-slate-500">
              The result will appear here after you check a slot.
            </div>
          )}

          {result && result.available && (
            <div className="panel border-teal-300">
              <div className="flex items-start gap-3 bg-teal-50 p-5">
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-teal-600" />
                <div>
                  <h2 className="font-semibold text-teal-900">This slot is available</h2>
                  <p className="mt-1 text-sm text-teal-800">
                    {result.resource} is free on {formatDate(result.date)},{' '}
                    {formatTimeRange(result.start_time, result.end_time)}.
                  </p>
                </div>
              </div>
              <div className="p-4">
                <Link
                  to="/bookings/new"
                  state={{
                    resource: result.resourceId,
                    date: form.date,
                    start_time: form.start_time,
                    end_time: form.end_time,
                  }}
                  className="btn-primary"
                >
                  <CalendarPlus className="h-4 w-4" />
                  Request this slot
                </Link>
              </div>
            </div>
          )}

          {result && !result.available && (
            <div className="panel border-red-300">
              <div className="flex items-start gap-3 bg-red-50 p-5">
                <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
                <div>
                  <h2 className="font-semibold text-red-900">This slot is not available</h2>
                  <p className="mt-1 text-sm text-red-800">
                    {result.resource} on {formatDate(result.date)},{' '}
                    {formatTimeRange(result.start_time, result.end_time)}
                  </p>
                </div>
              </div>
              <div className="p-4">
                <p className="mb-2 text-sm font-medium text-slate-700">Conflicts found</p>
                <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
                  {result.conflicts.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
                <p className="mt-3 text-sm text-slate-500">Try a different time or resource.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
