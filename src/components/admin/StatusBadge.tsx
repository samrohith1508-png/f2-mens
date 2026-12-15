import type { ReactNode } from 'react'
import { STATUS_META } from '../../services/order.service'
import type { MessageLogStatus, OrderStatus } from '../../types'
import { cn } from '../../utils/format'

export function StatusBadge({ status, short = false }: { status: OrderStatus; short?: boolean }) {
  return <span className={cn('inline-block border px-2 py-0.5 text-[10px] font-bold tracking-wider whitespace-nowrap uppercase', STATUS_META[status].tone)}>{short ? STATUS_META[status].short : STATUS_META[status].label}</span>
}

const LOG_TONE: Record<MessageLogStatus, string> = {
  link_opened: 'bg-amber-50 text-amber-800 border-amber-200',
  queued: 'bg-slate-50 text-slate-700 border-slate-200',
  sent: 'bg-sky-50 text-sky-800 border-sky-200',
  delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  read: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  failed: 'bg-red-50 text-red-800 border-red-200',
}
const LOG_LABEL: Record<MessageLogStatus, string> = { link_opened: 'Link opened (manual)', queued: 'Queued', sent: 'Sent', delivered: 'Delivered', read: 'Read', failed: 'Failed' }

export function LogBadge({ status }: { status: MessageLogStatus }) {
  return <span className={cn('inline-block border px-2 py-0.5 text-[10px] font-bold tracking-wider whitespace-nowrap uppercase', LOG_TONE[status])}>{LOG_LABEL[status]}</span>
}

export function Panel({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('min-w-0 overflow-hidden rounded-xl border border-line bg-paper shadow-[0_1px_3px_rgba(0,0,0,0.05)]', className)}>
      {title && <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5"><h2 className="text-[15px] font-bold">{title}</h2>{action}</header>}
      {children}
    </section>
  )
}
