import { Loader2 } from 'lucide-react'

export default function Loading({ text = 'Loading…', full = false }) {
  return (
    <div
      className={`flex items-center justify-center gap-2 text-sm text-slate-500 ${
        full ? 'min-h-screen' : 'py-16'
      }`}
    >
      <Loader2 className="h-4 w-4 animate-spin" />
      {text}
    </div>
  )
}
