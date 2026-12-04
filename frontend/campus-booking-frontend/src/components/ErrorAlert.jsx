import { AlertCircle } from 'lucide-react'

// Red message box. `conflicts` is the optional list of booking conflicts from the backend.
export default function ErrorAlert({ message, conflicts = [], onRetry }) {
  if (!message) return null
  return (
    <div className="flex gap-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="flex-1">
        <p>{message}</p>
        {conflicts.length > 0 && (
          <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
            {conflicts.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        )}
        {onRetry && (
          <button onClick={onRetry} className="mt-2 font-medium underline">
            Try again
          </button>
        )}
      </div>
    </div>
  )
}
