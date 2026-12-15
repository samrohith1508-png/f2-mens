import { cn, discountPercent, formatINR } from '../../utils/format'

/** Marketplace-style price: selling price, struck M.R.P. and the discount in red. */
export function Price({ price, mrp, size = 'sm', className }: { price: number; mrp: number; size?: 'sm' | 'lg'; className?: string }) {
  const off = discountPercent(mrp, price)
  return (
    <div className={cn('flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5', className)}>
      <span className={cn('font-semibold text-ink', size === 'lg' ? 'text-2xl md:text-3xl' : 'text-[17px]')}>{formatINR(price)}</span>
      {off > 0 && (
        <>
          <span className={cn('text-muted', size === 'lg' ? 'text-base' : 'text-xs')}>M.R.P: <span className="line-through">{formatINR(mrp)}</span></span>
          <span className={cn('font-semibold text-danger', size === 'lg' ? 'text-base' : 'text-xs')}>({off}% off)</span>
        </>
      )}
    </div>
  )
}
