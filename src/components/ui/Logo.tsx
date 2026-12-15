import { Link } from 'react-router-dom'
import { cn } from '../../utils/format'

export function Logo({ light = false, className, to = '/' }: { light?: boolean; className?: string; to?: string }) {
  return (
    <Link to={to} className={cn('group inline-flex items-baseline gap-1.5 leading-none select-none', className)} aria-label="F2 MENS home">
      <span className="font-display text-[34px] font-bold tracking-tight text-gold italic">F2</span>
      <span className={cn('text-[14px] font-extrabold tracking-[0.38em]', light ? 'text-paper' : 'text-ink')}>MENS</span>
    </Link>
  )
}
