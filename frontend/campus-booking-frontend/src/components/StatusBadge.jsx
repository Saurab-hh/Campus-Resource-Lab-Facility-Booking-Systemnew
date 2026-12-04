// Colour-coded booking status: Pending, Approved, Rejected, Cancelled
const STYLES = {
  PENDING: { label: 'Pending', badge: 'bg-amber-50 text-amber-800 border-amber-200', dot: 'bg-amber-500' },
  APPROVED: { label: 'Approved', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200', dot: 'bg-emerald-500' },
  REJECTED: { label: 'Rejected', badge: 'bg-red-50 text-red-800 border-red-200', dot: 'bg-red-500' },
  CANCELLED: { label: 'Cancelled', badge: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400' },
}

export const STATUS_DOT = Object.fromEntries(Object.entries(STYLES).map(([k, v]) => [k, v.dot]))
export const STATUS_LABEL = Object.fromEntries(Object.entries(STYLES).map(([k, v]) => [k, v.label]))

export default function StatusBadge({ status }) {
  const style = STYLES[status] || STYLES.CANCELLED
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  )
}
