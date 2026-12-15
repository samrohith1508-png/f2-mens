import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { cn } from '../../utils/format'

/** Goes to the previous page; if the visitor landed here directly, goes to `fallback` instead. */
export function BackButton({ fallback = '/', label = 'Back', className }: { fallback?: string; label?: string; className?: string }) {
  const navigate = useNavigate()
  return (
    <button
      type="button"
      onClick={() => {
        const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
        if (idx > 0) navigate(-1)
        else navigate(fallback)
      }}
      className={cn('inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-3 py-1.5 text-[13px] font-semibold text-ink shadow-sm transition-colors hover:border-ink hover:bg-mist', className)}
    >
      <ArrowLeft className="size-4" /> {label}
    </button>
  )
}
