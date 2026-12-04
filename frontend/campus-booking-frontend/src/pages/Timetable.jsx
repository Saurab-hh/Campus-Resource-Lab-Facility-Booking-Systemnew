import { useMemo, useState } from 'react'
import { CalendarDays, Search } from 'lucide-react'
import useFetch from '../hooks/useFetch'
import { getTimetable } from '../api/bookings'
import { formatDate, formatTimeRange } from '../utils/format'
import PageHeader from '../components/PageHeader'
import Loading from '../components/Loading'
import ErrorAlert from '../components/ErrorAlert'
import EmptyState from '../components/EmptyState'

const CLASS_TYPE_LABELS = { REGULAR: 'Regular', MAKEUP: 'Makeup' }

export default function Timetable() {
  const { data: entries, loading, error, reload } = useFetch(getTimetable)
  const [search, setSearch] = useState('')
  const [resource, setResource] = useState('')
  const [date, setDate] = useState('')

  // Resource dropdown is built from the entries we received
  const resourceNames = useMemo(
    () => [...new Set((entries || []).map((e) => e.resource_name))].sort(),
    [entries]
  )

  // Filter, then group the rows by date (the backend already sorts by date and time)
  const groupedByDate = useMemo(() => {
    const text = search.trim().toLowerCase()
    const filtered = (entries || []).filter((e) => {
      const matchesText =
        !text ||
        e.subject.toLowerCase().includes(text) ||
        e.faculty_name.toLowerCase().includes(text) ||
        e.group_name.toLowerCase().includes(text)
      return matchesText && (!resource || e.resource_name === resource) && (!date || e.date === date)
    })
    const groups = {}
    filtered.forEach((e) => {
      if (!groups[e.date]) groups[e.date] = []
      groups[e.date].push(e)
    })
    return Object.entries(groups)
  }, [entries, search, resource, date])

  return (
    <div>
      <PageHeader title="Timetable" subtitle="Scheduled classes. Rooms in use here cannot be booked at the same time." />

      <div className="panel mb-5 flex flex-wrap items-end gap-3 p-3">
        <div className="min-w-[200px] flex-1">
          <label className="label" htmlFor="search">Search</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input id="search" className="input pl-9" placeholder="Subject, faculty or group" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="resource">Resource</label>
          <select id="resource" className="input" value={resource} onChange={(e) => setResource(e.target.value)}>
            <option value="">All resources</option>
            {resourceNames.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="date">Date</label>
          <input id="date" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>

      {loading && <Loading text="Loading timetable…" />}
      {error && <ErrorAlert message={error} onRetry={reload} />}

      {!loading && !error && groupedByDate.length === 0 && (
        <div className="panel">
          <EmptyState
            icon={CalendarDays}
            title="No timetable entries"
            text={entries?.length ? 'No entries match your filters.' : 'No classes have been scheduled yet.'}
          />
        </div>
      )}

      <div className="space-y-5">
        {groupedByDate.map(([day, rows]) => (
          <section key={day}>
            <h2 className="mb-2 text-sm font-semibold text-navy-800">{formatDate(day)}</h2>
            <div className="panel overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="table-head">
                  <tr>
                    <th className="px-4 py-2">Time</th>
                    <th className="px-4 py-2">Subject</th>
                    <th className="px-4 py-2">Resource</th>
                    <th className="px-4 py-2">Student group</th>
                    <th className="px-4 py-2">Faculty</th>
                    <th className="px-4 py-2">Type</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((e) => (
                    <tr key={e.id}>
                      <td className="whitespace-nowrap px-4 py-2.5 font-medium text-slate-900">{formatTimeRange(e.start_time, e.end_time)}</td>
                      <td className="px-4 py-2.5">{e.subject}</td>
                      <td className="px-4 py-2.5">{e.resource_name}</td>
                      <td className="px-4 py-2.5">{e.group_name}</td>
                      <td className="px-4 py-2.5">{e.faculty_name}</td>
                      <td className="px-4 py-2.5 text-slate-500">{CLASS_TYPE_LABELS[e.class_type] || e.class_type}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
