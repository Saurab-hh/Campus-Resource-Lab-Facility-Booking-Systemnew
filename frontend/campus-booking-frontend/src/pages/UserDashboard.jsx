import { Link } from 'react-router-dom'
import { Building2, CalendarClock, CalendarPlus, ClipboardList, CalendarDays, ArrowRight } from 'lucide-react'
import useFetch from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import { getBookings } from '../api/bookings'
import { getActiveResources } from '../api/resources'
import { BOOKING_STATUSES, ROLE_LABELS, formatDate, formatTimeRange, todayISO } from '../utils/format'
import PageHeader from '../components/PageHeader'
import Loading from '../components/Loading'
import ErrorAlert from '../components/ErrorAlert'
import EmptyState from '../components/EmptyState'
import StatusBadge, { STATUS_DOT, STATUS_LABEL } from '../components/StatusBadge'

const quickLinks = [
  { to: '/bookings/new', label: 'Request a booking', icon: CalendarPlus },
  { to: '/availability', label: 'Check availability', icon: CalendarClock },
  { to: '/resources', label: 'Browse resources', icon: Building2 },
  { to: '/bookings', label: 'My bookings', icon: ClipboardList },
  { to: '/timetable', label: 'View timetable', icon: CalendarDays },
]

export default function UserDashboard() {
  const { user } = useAuth()
  const { data, loading, error, reload } = useFetch(async () => {
    const [bookings, resources] = await Promise.all([getBookings(), getActiveResources()])
    return { bookings, resources }
  })

  if (loading) return <Loading text="Loading your dashboard…" />
  if (error) return <ErrorAlert message={error} onRetry={reload} />

  const resourceName = (id) => data.resources.find((r) => r.id === id)?.name || `Resource #${id}`
  // Non-admin users only receive their own bookings; the filter is a safety net
  const mine = data.bookings.filter((b) => b.requested_by === user.id)
  const countOf = (status) => mine.filter((b) => b.status === status).length

  const today = todayISO()
  const upcoming = mine
    .filter((b) => b.status === 'APPROVED' && b.date >= today)
    .sort((a, b) => (a.date + a.start_time).localeCompare(b.date + b.start_time))
    .slice(0, 5)
  const recent = mine.slice(0, 5) // the backend returns newest first

  const name = user.first_name || user.username

  return (
    <div>
      <PageHeader
        title={`Welcome, ${name}`}
        subtitle={`${ROLE_LABELS[user.role] || user.role}${user.department ? ' · ' + user.department : ''}`}
      />

      {/* Status counts in one strip */}
      <div className="panel mb-6 grid grid-cols-2 divide-slate-200 sm:grid-cols-4 sm:divide-x">
        {BOOKING_STATUSES.map((s) => (
          <div key={s} className="px-5 py-4">
            <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
              <span className={`h-2 w-2 rounded-full ${STATUS_DOT[s]}`} />
              {STATUS_LABEL[s]}
            </p>
            <p className="mt-1 text-2xl font-semibold text-navy-900">{countOf(s)}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="panel">
            <h2 className="panel-title">Upcoming approved bookings</h2>
            {upcoming.length === 0 ? (
              <EmptyState icon={CalendarDays} title="Nothing coming up" text="Approved bookings from today onward will be listed here." />
            ) : (
              <ul className="divide-y divide-slate-100">
                {upcoming.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{b.subject}</p>
                      <p className="text-xs text-slate-500">{resourceName(b.resource)}</p>
                    </div>
                    <div className="text-right text-sm text-slate-700">
                      {formatDate(b.date)}
                      <p className="text-xs text-slate-500">{formatTimeRange(b.start_time, b.end_time)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-900">Recent requests</h2>
              <Link to="/bookings" className="text-xs font-medium text-teal-700 hover:underline">View all</Link>
            </div>
            {recent.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No booking requests yet"
                action={<Link to="/bookings/new" className="btn-primary btn-sm">Make your first request</Link>}
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {recent.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{b.subject}</p>
                      <p className="text-xs text-slate-500">
                        {resourceName(b.resource)} · {formatDate(b.date)}
                      </p>
                    </div>
                    <StatusBadge status={b.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside>
          <section className="panel">
            <h2 className="panel-title">Quick actions</h2>
            <ul className="divide-y divide-slate-100">
              {quickLinks.map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <Link to={to} className="flex items-center gap-3 px-4 py-3 text-sm text-slate-700 hover:bg-slate-50">
                    <Icon className="h-4 w-4 text-navy-500" />
                    <span className="flex-1">{label}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  )
}
