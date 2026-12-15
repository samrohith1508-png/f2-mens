import { Check, CircleX } from 'lucide-react'
import { STATUS_FLOW } from '../../services/order.service'
import type { Order, OrderStatus } from '../../types'
import { cn, formatDate } from '../../utils/format'

const STAGE_LABEL: Record<OrderStatus, string> = {
  awaiting_confirmation: 'Order Placed',
  confirmed: 'Order Confirmed',
  packed: 'Packed',
  shipped: 'Shipped',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

const STAGE_HINT: Partial<Record<OrderStatus, string>> = {
  awaiting_confirmation: 'Awaiting confirmation from F2 MENS on WhatsApp',
  confirmed: 'Store has confirmed your order',
  packed: 'Your items are packed and ready',
  shipped: 'Handed over to our delivery partner',
  out_for_delivery: 'Arriving today',
  delivered: 'Enjoy your new style!',
}

export function OrderTimeline({ order, horizontal = false }: { order: Order; horizontal?: boolean }) {
  const cancelled = order.status === 'cancelled'
  const reached = cancelled
    ? order.history.filter((h) => h.status !== 'cancelled').map((h) => h.status)
    : STATUS_FLOW.slice(0, STATUS_FLOW.indexOf(order.status) + 1)
  const stages: OrderStatus[] = cancelled ? [...reached, 'cancelled'] : STATUS_FLOW
  const at = (s: OrderStatus) => [...order.history].reverse().find((h) => h.status === s)?.at
  const currentIdx = stages.indexOf(order.status)

  if (horizontal) {
    return (
      <ol className="hidden grid-cols-6 md:grid">
        {stages.map((s, i) => {
          const done = i <= currentIdx
          return (
            <li key={s} className="relative flex flex-col items-center text-center">
              {i > 0 && <span className={cn('absolute top-4 right-1/2 h-0.5 w-full', done ? 'bg-gold' : 'bg-line')} />}
              <span className={cn('relative z-10 flex size-8 items-center justify-center rounded-full border-2 bg-paper', s === 'cancelled' ? 'border-danger bg-danger text-paper' : done ? 'border-gold bg-gold text-ink' : 'border-line text-muted', i === currentIdx && s !== 'cancelled' && 'ring-4 ring-gold/25')}>
                {s === 'cancelled' ? <CircleX className="size-4" /> : done ? <Check className="size-4" /> : <span className="text-xs font-bold">{i + 1}</span>}
              </span>
              <span className={cn('mt-2 text-xs font-semibold', !done && 'text-muted')}>{STAGE_LABEL[s]}</span>
              {at(s) && <span className="text-[10px] text-muted">{formatDate(at(s)!, true)}</span>}
            </li>
          )
        })}
      </ol>
    )
  }

  return (
    <ol className="relative">
      {stages.map((s, i) => {
        const done = i <= currentIdx
        const last = i === stages.length - 1
        return (
          <li key={s} className="relative flex gap-4 pb-6 last:pb-0">
            {!last && <span className={cn('absolute top-8 left-[15px] h-[calc(100%-2rem)] w-0.5', i < currentIdx ? 'bg-gold' : 'bg-line')} />}
            <span className={cn('relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2', s === 'cancelled' ? 'border-danger bg-danger text-paper' : done ? 'border-gold bg-gold text-ink' : 'border-line bg-paper text-muted', i === currentIdx && s !== 'cancelled' && 'ring-4 ring-gold/25')}>
              {s === 'cancelled' ? <CircleX className="size-4" /> : done ? <Check className="size-4" /> : <span className="text-xs font-bold">{i + 1}</span>}
            </span>
            <div className="pt-1">
              <p className={cn('text-sm font-semibold', !done && 'text-muted')}>{STAGE_LABEL[s]}</p>
              <p className="text-xs text-muted">{at(s) ? formatDate(at(s)!, true) : STAGE_HINT[s] && !done ? 'Pending' : ''}{done && STAGE_HINT[s] && i === currentIdx ? ` · ${STAGE_HINT[s]}` : ''}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
