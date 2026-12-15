import { Star } from 'lucide-react'
import { cn } from '../../utils/format'

export function Stars({ value, size = 'sm', className }: { value: number; size?: 'sm' | 'md'; className?: string }) {
  const s = size === 'sm' ? 'size-3.5' : 'size-4'
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cn(s, i <= Math.round(value) ? 'fill-gold text-gold' : 'fill-line text-line')} />
      ))}
    </span>
  )
}

export function RatingPill({ value, count }: { value: number; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <span className="inline-flex items-center gap-0.5 bg-ink px-1.5 py-0.5 font-bold text-paper">
        {value.toFixed(1)} <Star className="size-3 fill-gold text-gold" />
      </span>
      {count != null && <span className="text-muted">({count.toLocaleString('en-IN')})</span>}
    </span>
  )
}
