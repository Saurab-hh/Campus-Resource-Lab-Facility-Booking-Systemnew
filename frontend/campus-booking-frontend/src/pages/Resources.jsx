import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Building2, MapPin, Users, Search } from 'lucide-react'
import useFetch from '../hooks/useFetch'
import { getActiveResources } from '../api/resources'
import { RESOURCE_TYPES } from '../utils/format'
import PageHeader from '../components/PageHeader'
import Loading from '../components/Loading'
import ErrorAlert from '../components/ErrorAlert'
import EmptyState from '../components/EmptyState'

export default function Resources() {
  const { data: resources, loading, error, reload } = useFetch(getActiveResources)
  const [search, setSearch] = useState('')
  const [type, setType] = useState('ALL')
  const [minCapacity, setMinCapacity] = useState('')

  // Filtering happens in the browser because the backend returns the full list
  const filtered = useMemo(() => {
    if (!resources) return []
    const text = search.trim().toLowerCase()
    return resources.filter((r) => {
      const matchesText =
        !text || r.name.toLowerCase().includes(text) || r.location.toLowerCase().includes(text)
      const matchesType = type === 'ALL' || r.resource_type === type
      const matchesCapacity = !minCapacity || r.capacity >= Number(minCapacity)
      return matchesText && matchesType && matchesCapacity
    })
  }, [resources, search, type, minCapacity])

  return (
    <div>
      <PageHeader
        title="Resource Catalogue"
        subtitle="Classrooms, labs, halls and equipment available for booking."
      />

      {/* Filters */}
      <div className="panel mb-5 flex flex-wrap items-end gap-3 p-3">
        <div className="min-w-[200px] flex-1">
          <label className="label" htmlFor="search">Search</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              id="search"
              className="input pl-9"
              placeholder="Name or location"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="type">Type</label>
          <select id="type" className="input" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="ALL">All types</option>
            {Object.entries(RESOURCE_TYPES).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <div className="w-36">
          <label className="label" htmlFor="capacity">Min. capacity</label>
          <input
            id="capacity"
            type="number"
            min="0"
            className="input"
            value={minCapacity}
            onChange={(e) => setMinCapacity(e.target.value)}
          />
        </div>
      </div>

      {loading && <Loading text="Loading resources…" />}
      {error && <ErrorAlert message={error} onRetry={reload} />}

      {!loading && !error && filtered.length === 0 && (
        <div className="panel">
          <EmptyState
            icon={Building2}
            title="No resources found"
            text={
              resources?.length
                ? 'Try changing the search or filters.'
                : 'No resources have been added yet. An administrator can add them.'
            }
          />
        </div>
      )}

      {!loading && !error && filtered.length > 0 && (
        <>
          <p className="mb-3 text-sm text-slate-500">
            Showing {filtered.length} of {resources.length} resources
          </p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((r) => (
              <div key={r.id} className="panel flex flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-slate-900">{r.name}</h3>
                  <span className="shrink-0 rounded bg-navy-50 px-2 py-0.5 text-xs font-medium text-navy-700">
                    {RESOURCE_TYPES[r.resource_type] || r.resource_type}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" /> {r.location}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-slate-400" /> Capacity {r.capacity}
                  </span>
                </div>
                {r.description && (
                  <p className="mt-2 line-clamp-2 text-sm text-slate-500">{r.description}</p>
                )}
                <div className="mt-auto flex gap-2 pt-4">
                  <Link to="/availability" state={{ resource: r.id }} className="btn-secondary btn-sm">
                    Check availability
                  </Link>
                  <Link to="/bookings/new" state={{ resource: r.id }} className="btn-primary btn-sm">
                    Book
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
