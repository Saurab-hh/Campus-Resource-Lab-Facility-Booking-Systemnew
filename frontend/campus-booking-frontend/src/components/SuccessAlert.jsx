import { CheckCircle2 } from 'lucide-react'

export default function SuccessAlert({ message }) {
  if (!message) return null
  return (
    <div className="flex items-center gap-3 rounded-md border border-teal-200 bg-teal-50 p-3 text-sm text-teal-900">
      <CheckCircle2 className="h-4 w-4 shrink-0" />
      <p>{message}</p>
    </div>
  )
}
