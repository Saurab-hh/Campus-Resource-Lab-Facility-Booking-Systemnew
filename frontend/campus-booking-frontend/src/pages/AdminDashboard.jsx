import { Link } from 'react-router-dom'
import { ClipboardCheck, BarChart3 } from 'lucide-react'
import useFetch from '../hooks/useFetch'
import { getAdminDashboard, getBookings } from '../api/bookings'
import { getAllResources } from '../api/resources'
import { BOOKING_STATUSES, RESOURCE_TYPES, formatDate, formatTimeRange } from '../utils/format'
import PageHeader from '../components/PageHeader'
import Loading from '../components/Loading'
import ErrorAlert from '../components/ErrorAlert'
import EmptyState from '../components/EmptyState'
import { STATUS_DOT, STATUS_LABEL } from '../components/StatusBadge'

export default function AdminDashboard() {
  const { data, loading, error, reload } = useFetch(async () => {
    const [stats, bookings, resources] = await Promise.all([
      getAdminDashboard(),
      getBookings(),
      getAllResources(),
    ])
    return { stats, bookings, resources }
  })

  if (loading) return <Loading text="Loading dashboard…" />
  if (error) return <ErrorAlert message={error} onRetry={reload} />

  const { stats, bookings, resources } = data
  const resourceName = (id) => resources.find((r) => r.id === id)?.name || `Resource #${id}`

  // Counts per status come straight from /api/admin/dashboard/
  const statusCounts = {
    PENDING: stats.pending_bookings,
    APPROVED: stats.approved_bookings,
    REJECTED: stats.rejected_bookings,
    CANCELLED: stats.cancelled_bookings,
  }

  // Resource usage is worked out from the real booking list (the backend has no usage endpoint)
  const usage = resources
    .map((r) => {
      const own = bookings.filter((b) => b.resource === r.id)
      return {
        ...r,
        total: own.length,
        approved: own.filter((b) => b.status === 'APPROVED').length,
        pending: own.filter((b) => b.status === 'PENDING').length,
      }
    })
    .sort((a, b) => b.total - a.total)
  const maxTotal = Math.max(1, ...usage.map((u) => u.total))

  const pendingList = bookings.filter((b) => b.status === 'PENDING').slice(0, 5)

  return (
    <div>
      <PageHeader title="Admin Dashboard" subtitle="Overview of resources and booking activity." />

      {/* Key numbers */}
      <div className="panel mb-6 grid grid-cols-2 sm:grid-cols-4">
        <div className="border-b border-slate-200 px-5 py-4 sm:border-b-0 sm:border-r">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Total resources</p>
          <p className="mt-1 text-2xl font-semibold text-navy-900">{stats.total_resources}</p>
        </div>
        <div className="border-b border-slate-200 px-5 py-4 sm:border-b-0 sm:border-r">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Active resources</p>
          <p className="mt-1 text-2xl font-semibold text-navy-900">{stats.active_resources}</p>
        </div>
        <div className="border-r border-slate-200 px-5 py-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Total bookings</p>
          <p className="mt-1 text-2xl font-semibold text-navy-900">{stats.total_bookings}</p>
        </div>
        <Link to="/admin/approvals" className="bg-amber-50 px-5 py-4 hover:bg-amber-100">
          <p className="text-xs font-medium uppercase tracking-wide text-amber-800">Awaiting review</p>
          <p className="mt-1 text-2xl font-semibold text-amber-900">{stats.pending_bookings}</p>
        </Link>
      </div>

      {/* Status breakdown */}
      <section className="panel mb-6 p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Bookings by status</h2>
        {stats.total_bookings === 0 ? (
          <p className="text-sm text-slate-500">No bookings have been made yet.</p>
        ) : (
          <>
            <div className="flex h-2.5 overflow-hidden rounded-sm bg-slate-100">
              {BOOKING_STATUSES.map((s) => (
                <div
                  key={s}
                  className={STATUS_DOT[s]}
                  style={{ width: `${(statusCounts[s] / stats.total_bookings) * 100}%` }}
                  title={`${STATUS_LABEL[s]}: ${statusCounts[s]}`}
                />
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
              {BOOKING_STATUSES.map((s) => (
                <div key={s} className="flex items-center gap-2 text-sm text-slate-600">
                  <span className={`h-2.5 w-2.5 rounded-full ${STATUS_DOT[s]}`} />
                  {STATUS_LABEL[s]}
                  <span className="font-semibold text-slate-900">{statusCounts[s]}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Resource usage */}
        <section className="panel lg:col-span-3">
          <h2 className="panel-title">Resource usage</h2>
          {usage.length === 0 ? (
            <EmptyState icon={BarChart3} title="No resources yet" />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="table-head">
                  <tr>
                    <th className="px-4 py-2">Resource</th>
                    <th className="px-4 py-2">Requests</th>
                    <th className="px-4 py-2 text-center">Approved</th>
                    <th className="px-4 py-2 text-center">Pending</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usage.map((u) => (
                    <tr key={u.id} className={u.is_active ? '' : 'text-slate-400'}>
                      <td className="px-4 py-2.5">
                        <p className="font-medium text-slate-900">{u.name}{!u.is_active && ' (inactive)'}</p>
                        <p className="text-xs text-slate-500">{RESOURCE_TYPES[u.resource_type] || u.resource_type}</p>
                      </td>
                      <td className="w-40 px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 flex-1 rounded-sm bg-slate-100">
                            <div className="h-1.5 rounded-sm bg-teal-600" style={{ width: `${(u.total / maxTotal) * 100}%` }} />
                          </div>
                          <span className="w-5 text-right text-slate-700">{u.total}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-center">{u.approved}</td>
                      <td className="px-4 py-2.5 text-center">{u.pending}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="border-t border-slate-100 px-4 py-2 text-xs text-slate-400">
            Calculated from all booking requests.
          </p>
        </section>

        {/* Pending requests */}
        <section className="panel lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-900">Pending requests</h2>
            <Link to="/admin/approvals" className="text-xs font-medium text-teal-700 hover:underline">Review all</Link>
          </div>
          {pendingList.length === 0 ? (
            <EmptyState icon={ClipboardCheck} title="All caught up" text="There are no requests waiting for review." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {pendingList.map((b) => (
                <li key={b.id} className="px-4 py-3">
                  <p className="text-sm font-medium text-slate-900">{b.subject}</p>
                  <p className="text-xs text-slate-500">
                    {resourceName(b.resource)} · {formatDate(b.date)}, {formatTimeRange(b.start_time, b.end_time)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
