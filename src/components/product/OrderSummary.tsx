import type { PriceBreakdown } from '../../types'
import { cn, formatINR } from '../../utils/format'

export function OrderSummary({ b, className, compact = false }: { b: PriceBreakdown; className?: string; compact?: boolean }) {
  const row = 'flex justify-between py-1.5 text-sm'
  return (
    <div className={cn(className)}>
      {!compact && <h2 className="mb-3 text-xs font-bold tracking-[0.2em] uppercase">Price details ({b.itemCount} {b.itemCount === 1 ? 'item' : 'items'})</h2>}
      <div className={row}><span className="text-muted">Total MRP</span><span>{formatINR(b.mrpTotal)}</span></div>
      {b.productSavings > 0 && <div className={row}><span className="text-muted">Discount on MRP</span><span className="text-success">−{formatINR(b.productSavings)}</span></div>}
      <div className={cn(row, 'border-t border-line pt-2.5')}><span>Subtotal</span><span>{formatINR(b.subtotal)}</span></div>
      <div className={row}><span className="text-muted">Coupon discount{b.couponCode && <span className="ml-1 font-semibold text-ink">({b.couponCode})</span>}</span><span className={b.couponDiscount ? 'text-success' : ''}>{b.couponDiscount ? `−${formatINR(b.couponDiscount)}` : formatINR(0)}</span></div>
      <div className={row}><span className="text-muted">Delivery charge</span><span className={b.delivery === 0 ? 'font-semibold text-success' : ''}>{b.delivery === 0 ? 'FREE' : formatINR(b.delivery)}</span></div>
      <div className="mt-2 flex justify-between border-t border-ink pt-3 text-base font-bold"><span>Total amount</span><span>{formatINR(b.total)}</span></div>
      {b.productSavings + b.couponDiscount > 0 && <p className="mt-3 bg-success/10 px-3 py-2 text-xs font-semibold text-success">You save {formatINR(b.productSavings + b.couponDiscount)} on this order</p>}
    </div>
  )
}
