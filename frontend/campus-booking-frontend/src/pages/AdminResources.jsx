import { useMemo, useState } from 'react'
import { Plus, Pencil, PowerOff, Building2, Loader2 } from 'lucide-react'
import useFetch from '../hooks/useFetch'
import { getAllResources, createResource, updateResource, deactivateResource } from '../api/resources'
import { RESOURCE_TYPES, parseError } from '../utils/format'
import PageHeader from '../components/PageHeader'
import Loading from '../components/Loading'
import ErrorAlert from '../components/ErrorAlert'
import SuccessAlert from '../components/SuccessAlert'
import EmptyState from '../components/EmptyState'
import Modal from '../components/Modal'

const emptyForm = { name: '', resource_type: 'CLASSROOM', location: '', capacity: '', description: '' }

export default function AdminResources() {
  const { data: resources, loading, error, reload } = useFetch(getAllResources)
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [message, setMessage] = useState('')
  const [pageError, setPageError] = useState('')

  // Add / edit dialog. editing = null (closed), 'new', or the resource being edited
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [formError, setFormError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [saving, setSaving] = useState(false)

  // Deactivate confirmation dialog
  const [toDeactivate, setToDeactivate] = useState(null)
  const [deactivating, setDeactivating] = useState(false)

  const visible = useMemo(() => {
    const list = resources || []
    if (statusFilter === 'ACTIVE') return list.filter((r) => r.is_active)
    if (statusFilter === 'INACTIVE') return list.filter((r) => !r.is_active)
    return list
  }, [resources, statusFilter])

  function openAdd() {
    setForm(emptyForm)
    setFormError('')
    setFieldErrors({})
    setEditing('new')
  }

  function openEdit(resource) {
    setForm({
      name: resource.name,
      resource_type: resource.resource_type,
      location: resource.location,
      capacity: String(resource.capacity),
      description: resource.description,
    })
    setFormError('')
    setFieldErrors({})
    setEditing(resource)
  }

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  async function handleSave(e) {
    e.preventDefault()
    setFormError('')
    setFieldErrors({})
    setSaving(true)
    const body = {
      name: form.name.trim(),
      resource_type: form.resource_type,
      location: form.location.trim(),
      capacity: Number(form.capacity),
      description: form.description.trim(),
    }
    try {
      if (editing === 'new') {
        await createResource(body)
        setMessage('Resource created.')
      } else {
        await updateResource(editing.id, body)
        setMessage('Resource updated.')
      }
      setEditing(null)
      await reload()
    } catch (err) {
      const parsed = parseError(err)
      setFormError(parsed.message)
      setFieldErrors(parsed.fields)
    } finally {
      setSaving(false)
    }
  }

  async function confirmDeactivate() {
    setDeactivating(true)
    try {
      await deactivateResource(toDeactivate.id)
      setMessage(`${toDeactivate.name} has been deactivated.`)
      setToDeactivate(null)
      await reload()
    } catch (err) {
      setPageError(parseError(err).message)
      setToDeactivate(null)
    } finally {
      setDeactivating(false)
    }
  }

  const FieldError = ({ name }) =>
    fieldErrors[name] ? <p className="field-error">{fieldErrors[name]}</p> : null

  return (
    <div>
      <PageHeader
        title="Manage Resources"
        subtitle="Add, edit or deactivate bookable resources."
        actions={<button className="btn-primary" onClick={openAdd}><Plus className="h-4 w-4" /> Add resource</button>}
      />

      <div className="mb-4 space-y-3">
        <SuccessAlert message={message} />
        <ErrorAlert message={pageError} />
      </div>

      <div className="mb-4 flex gap-2">
        {[['ALL', 'All'], ['ACTIVE', 'Active'], ['INACTIVE', 'Inactive']].map(([value, label]) => (
          <button
            key={value}
            onClick={() => setStatusFilter(value)}
            className={`rounded-md border px-3 py-1.5 text-sm font-medium ${
              statusFilter === value
                ? 'border-navy-800 bg-navy-800 text-white'
                : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading && <Loading text="Loading resources…" />}
      {error && <ErrorAlert message={error} onRetry={reload} />}

      {!loading && !error && (
        <div className="panel overflow-x-auto">
          {visible.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No resources to show"
              text="Add a resource to make it available for booking."
              action={<button className="btn-primary btn-sm" onClick={openAdd}>Add resource</button>}
            />
          ) : (
            <table className="min-w-full text-sm">
              <thead className="table-head">
                <tr>
                  <th className="px-4 py-2.5">Name</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5">Location</th>
                  <th className="px-4 py-2.5">Capacity</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((r) => (
                  <tr key={r.id} className={r.is_active ? '' : 'bg-slate-50 text-slate-500'}>
                    <td className="px-4 py-3 font-medium text-slate-900">{r.name}</td>
                    <td className="px-4 py-3">{RESOURCE_TYPES[r.resource_type] || r.resource_type}</td>
                    <td className="px-4 py-3">{r.location}</td>
                    <td className="px-4 py-3">{r.capacity}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded border px-2 py-0.5 text-xs font-medium ${
                        r.is_active ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-slate-100 text-slate-600'
                      }`}>
                        {r.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button className="btn-secondary btn-sm" onClick={() => openEdit(r)}>
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </button>
                        {r.is_active && (
                          <button className="btn-secondary btn-sm text-red-700" onClick={() => setToDeactivate(r)}>
                            <PowerOff className="h-3.5 w-3.5" /> Deactivate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {editing && (
        <Modal
          title={editing === 'new' ? 'Add resource' : 'Edit resource'}
          onClose={() => setEditing(null)}
          footer={
            <>
              <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" form="resource-form" className="btn-primary" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing === 'new' ? 'Create' : 'Save changes'}
              </button>
            </>
          }
        >
          <form id="resource-form" onSubmit={handleSave} className="space-y-4">
            <ErrorAlert message={formError} />
            <div>
              <label className="label" htmlFor="name">Name *</label>
              <input id="name" name="name" className="input" maxLength={100} value={form.name} onChange={update} required />
              <FieldError name="name" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="resource_type">Type *</label>
                <select id="resource_type" name="resource_type" className="input" value={form.resource_type} onChange={update}>
                  {Object.entries(RESOURCE_TYPES).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                <FieldError name="resource_type" />
              </div>
              <div>
                <label className="label" htmlFor="capacity">Capacity *</label>
                <input id="capacity" name="capacity" type="number" min="0" className="input" value={form.capacity} onChange={update} required />
                <FieldError name="capacity" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="location">Location *</label>
              <input id="location" name="location" className="input" maxLength={100} value={form.location} onChange={update} required />
              <FieldError name="location" />
            </div>
            <div>
              <label className="label" htmlFor="description">Description</label>
              <textarea id="description" name="description" rows={3} className="input" value={form.description} onChange={update} />
              <FieldError name="description" />
            </div>
          </form>
        </Modal>
      )}

      {toDeactivate && (
        <Modal
          title="Deactivate resource?"
          onClose={() => setToDeactivate(null)}
          footer={
            <>
              <button className="btn-secondary" onClick={() => setToDeactivate(null)}>Cancel</button>
              <button className="btn-danger" onClick={confirmDeactivate} disabled={deactivating}>
                {deactivating && <Loader2 className="h-4 w-4 animate-spin" />}
                Deactivate
              </button>
            </>
          }
        >
          <p className="text-sm text-slate-600">
            <strong>{toDeactivate.name}</strong> will no longer appear in the catalogue or be bookable.
            The current backend has no option to reactivate a resource from the app.
          </p>
        </Modal>
      )}
    </div>
  )
}
