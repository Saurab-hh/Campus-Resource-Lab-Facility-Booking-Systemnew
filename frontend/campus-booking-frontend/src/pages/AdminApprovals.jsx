import { useState } from 'react'
import { ClipboardCheck, Check, X, Loader2 } from 'lucide-react'
import useFetch from '../hooks/useFetch'
import { getBookings, getStudentGroups, reviewBooking } from '../api/bookings'
import { getAllResources } from '../api/resources'
import { BOOKING_STATUSES, formatDate, formatTimeRange, parseError } from '../utils/format'
import PageHeader from '../components/PageHeader'
import Loading from '../components/Loading'
import ErrorAlert from '../components/ErrorAlert'
import SuccessAlert from '../components/SuccessAlert'
import EmptyState from '../components/EmptyState'
import StatusBadge, { STATUS_LABEL } from '../components/StatusBadge'
import Modal from '../components/Modal'

export default function AdminApprovals() {
  const { data, loading, error, reload } = useFetch(async () => {
    const [bookings, resources, groups] = await Promise.all([
      getBookings(),
      getAllResources(),
      getStudentGroups(),
    ])
    return { bookings, resources, groups }
  })

  const [statusFilter, setStatusFilter] = useState('PENDING')
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState({ message: '', conflicts: [] })
  const [busyId, setBusyId] = useState(null)

  // Reject dialog
  const [toReject, setToReject] = useState(null)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const [rejecting, setRejecting] = useState(false)

  if (loading) return <Loading text="Loading booking requests…" />
  if (error) return <ErrorAlert message={error} onRetry={reload} />

  const resourceName = (id) => data.resources.find((r) => r.id === id)?.name || `Resource #${id}`
  const groupName = (id) => data.groups.find((g) => g.id === id)?.code
  const countOf = (status) => data.bookings.filter((b) => b.status === status).length
  const visible = data.bookings.filter((b) => statusFilter === 'ALL' || b.status === statusFilter)

  async function handleApprove(booking) {
    setMessage('')
    setActionError({ message: '', conflicts: [] })
    setBusyId(booking.id)
    try {
      await reviewBooking(booking.id, 'APPROVE')
      setMessage(`“${booking.subject}” was approved.`)
      await reload()
    } catch (err) {
      // The backend refuses approval if the slot now clashes, and sends the list of conflicts
      const parsed = parseError(err)
      setActionError({ message: parsed.message, conflicts: parsed.conflicts })
    } finally {
      setBusyId(null)
    }
  }

  function openReject(booking) {
    setToReject(booking)
    setReason('')
    setReasonError('')
  }

  async function handleReject() {
    if (!reason.trim()) {
      setReasonError('Please enter a reason for rejecting this request.')
      return
    }
    setRejecting(true)
    setReasonError('')
    try {
      await reviewBooking(toReject.id, 'REJECT', reason.trim())
      setMessage(`“${toReject.subject}” was rejected.`)
      setToReject(null)
      await reload()
    } catch (err) {
      setReasonError(parseError(err).message)
    } finally {
      setRejecting(false)
    }
  }

  return (
    <div>
      <PageHeader title="Booking Approvals" subtitle="Review requests from students and faculty." />

      <div className="mb-4 space-y-3">
        <SuccessAlert message={message} />
        <ErrorAlert message={actionError.message} conflicts={actionError.conflicts} />
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {['PENDING', ...BOOKING_STATUSES.filter((s) => s !== 'PENDING'), 'ALL'].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`rounded-md border px-3 py-1.5 text-sm font-medium ${
              statusFilter === s
                ? 'border-navy-800 bg-navy-800 text-white'
                : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {s === 'ALL' ? 'All' : STATUS_LABEL[s]}{' '}
            <span className="opacity-70">({s === 'ALL' ? data.bookings.length : countOf(s)})</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={ClipboardCheck}
            title={statusFilter === 'PENDING' ? 'No pending requests' : 'Nothing to show'}
            text={statusFilter === 'PENDING' ? 'New booking requests will appear here for review.' : 'No bookings with this status.'}
          />
        </div>
      ) : (
        <div className="panel divide-y divide-slate-100">
          {visible.map((b) => (
            <div key={b.id} className="flex flex-wrap items-start justify-between gap-4 p-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-slate-900">{b.subject}</h3>
                  <StatusBadge status={b.status} />
                </div>
                <p className="mt-1 text-sm text-slate-700">
                  {resourceName(b.resource)} · {formatDate(b.date)} · {formatTimeRange(b.start_time, b.end_time)}
                </p>
                <p className="mt-1 text-sm text-slate-500">{b.purpose}</p>
                <p className="mt-1.5 text-xs text-slate-400">
                  {/* requested_by_name only exists if the optional backend change in the README is made */}
                  Requested by {b.requested_by_name || `user #${b.requested_by}`}
                  {b.student_group && groupName(b.student_group) ? ` · Group ${groupName(b.student_group)}` : ''}
                </p>
                {b.status === 'REJECTED' && b.rejection_reason && (
                  <p className="mt-1 text-xs text-red-700">Rejection reason: {b.rejection_reason}</p>
                )}
              </div>

              {b.status === 'PENDING' && (
                <div className="flex gap-2">
                  <button className="btn-success btn-sm" onClick={() => handleApprove(b)} disabled={busyId === b.id}>
                    {busyId === b.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                    Approve
                  </button>
                  <button className="btn-secondary btn-sm text-red-700" onClick={() => openReject(b)} disabled={busyId === b.id}>
                    <X className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {toReject && (
        <Modal
          title="Reject booking request"
          onClose={() => setToReject(null)}
          footer={
            <>
              <button className="btn-secondary" onClick={() => setToReject(null)}>Cancel</button>
              <button className="btn-danger" onClick={handleReject} disabled={rejecting}>
                {rejecting && <Loader2 className="h-4 w-4 animate-spin" />}
                Reject request
              </button>
            </>
          }
        >
          <p className="mb-3 text-sm text-slate-600">
            “{toReject.subject}” — {resourceName(toReject.resource)}, {formatDate(toReject.date)}
          </p>
          <label className="label" htmlFor="reason">Reason for rejection *</label>
          <textarea
            id="reason"
            rows={3}
            className="input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain why this request cannot be approved"
          />
          {reasonError && <p className="field-error">{reasonError}</p>}
        </Modal>
      )}
    </div>
  )
}
