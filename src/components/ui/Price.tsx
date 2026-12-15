import { cn, discountPercent, formatINR } from '../../utils/format'

export function Price({ price, mrp, size = 'sm', className }: { price: number; mrp: number; size?: 'sm' | 'lg'; className?: string }) {
  const off = discountPercent(mrp, price)
  return (
    <div className={cn('flex flex-wrap items-baseline gap-x-2 gap-y-0.5', className)}>
      <span className={cn('font-bold text-ink', size === 'lg' ? 'text-2xl md:text-3xl' : 'text-[15px]')}>{formatINR(price)}</span>
      {off > 0 && (
        <>
          <span className={cn('text-muted line-through', size === 'lg' ? 'text-base' : 'text-xs')}>{formatINR(mrp)}</span>
          <span className={cn('font-bold text-gold-dark', size === 'lg' ? 'text-base' : 'text-xs')}>{off}% OFF</span>
        </>
      )}
    </div>
  )
}
