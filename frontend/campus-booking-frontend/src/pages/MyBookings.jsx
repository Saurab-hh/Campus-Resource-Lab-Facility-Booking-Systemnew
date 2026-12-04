import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ClipboardList, CalendarPlus, Loader2 } from 'lucide-react'
import useFetch from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import { getBookings, cancelBooking } from '../api/bookings'
import { getActiveResources, getAllResources } from '../api/resources'
import { BOOKING_STATUSES, formatDate, formatTimeRange, parseError } from '../utils/format'
import PageHeader from '../components/PageHeader'
import Loading from '../components/Loading'
import ErrorAlert from '../components/ErrorAlert'
import SuccessAlert from '../components/SuccessAlert'
import EmptyState from '../components/EmptyState'
import StatusBadge, { STATUS_LABEL } from '../components/StatusBadge'
import Modal from '../components/Modal'

export default function MyBookings() {
  const { user, isAdmin } = useAuth()
  const location = useLocation()

  // Bookings return the resource as an id, so we also load resources to show names.
  // Admins use the "all resources" endpoint so deactivated resources still show a name.
  const { data, loading, error, reload } = useFetch(async () => {
    const [bookings, resources] = await Promise.all([
      getBookings(),
      isAdmin ? getAllResources() : getActiveResources(),
    ])
    return { bookings, resources }
  })

  const [statusFilter, setStatusFilter] = useState('ALL')
  const [toCancel, setToCancel] = useState(null)
  const [cancelling, setCancelling] = useState(false)
  const [message, setMessage] = useState(location.state?.created ? 'Booking request submitted. It is now pending review.' : '')
  const [actionError, setActionError] = useState('')

  if (loading) return <Loading text="Loading your bookings…" />
  if (error) return <ErrorAlert message={error} onRetry={reload} />

  const resourceName = (id) => data.resources.find((r) => r.id === id)?.name || `Resource #${id}`

  // The admin endpoint returns everybody's bookings, so keep only this user's own here
  const myBookings = data.bookings.filter((b) => b.requested_by === user.id)
  const visible = statusFilter === 'ALL' ? myBookings : myBookings.filter((b) => b.status === statusFilter)
  const countOf = (status) => myBookings.filter((b) => b.status === status).length

  async function confirmCancel() {
    setCancelling(true)
    setActionError('')
    try {
      await cancelBooking(toCancel.id)
      setToCancel(null)
      setMessage('Booking cancelled.')
      await reload()
    } catch (err) {
      setActionError(parseError(err).message)
    } finally {
      setCancelling(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="My Bookings"
        subtitle="Requests you have made and their current status."
        actions={
          <Link to="/bookings/new" className="btn-primary">
            <CalendarPlus className="h-4 w-4" /> New booking
          </Link>
        }
      />

      <div className="mb-4 space-y-3">
        <SuccessAlert message={message} />
        {!toCancel && <ErrorAlert message={actionError} />}
      </div>

      {/* Status tabs with counts */}
      <div className="mb-4 flex flex-wrap gap-2">
        {['ALL', ...BOOKING_STATUSES].map((s) => {
          const active = statusFilter === s
          const count = s === 'ALL' ? myBookings.length : countOf(s)
          return (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`rounded-md border px-3 py-1.5 text-sm font-medium ${
                active
                  ? 'border-navy-800 bg-navy-800 text-white'
                  : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {s === 'ALL' ? 'All' : STATUS_LABEL[s]} <span className="opacity-70">({count})</span>
            </button>
          )
        })}
      </div>

      <div className="panel overflow-x-auto">
        {visible.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title={myBookings.length === 0 ? 'No bookings yet' : 'No bookings with this status'}
            text={myBookings.length === 0 ? 'Requests you make will be listed here.' : 'Choose another status tab.'}
            action={
              myBookings.length === 0 && (
                <Link to="/bookings/new" className="btn-primary btn-sm">Make a booking request</Link>
              )
            }
          />
        ) : (
          <table className="min-w-full text-sm">
            <thead className="table-head">
              <tr>
                <th className="px-4 py-2.5">Subject</th>
                <th className="px-4 py-2.5">Resource</th>
                <th className="px-4 py-2.5">Date &amp; time</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((b) => (
                <tr key={b.id} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{b.subject}</p>
                    <p className="mt-0.5 max-w-xs text-xs text-slate-500">{b.purpose}</p>
                    {/* The backend only sends rejection_reason if the serializer includes it (see README) */}
                    {b.status === 'REJECTED' && b.rejection_reason && (
                      <p className="mt-1 text-xs text-red-700">Reason: {b.rejection_reason}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{resourceName(b.resource)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                    {formatDate(b.date)}
                    <p className="text-xs text-slate-500">{formatTimeRange(b.start_time, b.end_time)}</p>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                  <td className="px-4 py-3 text-right">
                    {b.status === 'PENDING' ? (
                      <button className="btn-secondary btn-sm" onClick={() => { setActionError(''); setToCancel(b) }}>
                        Cancel
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {toCancel && (
        <Modal
          title="Cancel this booking?"
          onClose={() => setToCancel(null)}
          footer={
            <>
              <button className="btn-secondary" onClick={() => setToCancel(null)}>Keep booking</button>
              <button className="btn-danger" onClick={confirmCancel} disabled={cancelling}>
                {cancelling && <Loader2 className="h-4 w-4 animate-spin" />}
                Cancel booking
              </button>
            </>
          }
        >
          <p className="text-sm text-slate-600">
            “{toCancel.subject}” on {formatDate(toCancel.date)} ({formatTimeRange(toCancel.start_time, toCancel.end_time)})
            will be cancelled. Only pending bookings can be cancelled.
          </p>
          <div className="mt-3"><ErrorAlert message={actionError} /></div>
        </Modal>
      )}
    </div>
  )
}
