import { PAYMENT_STATUS_LABELS, paymentStatusClass } from '../../services/payment'
import { Search, Download } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Panel, StatusBadge } from '../../components/admin/StatusBadge'
import { useOrders } from '../../hooks/useStore'
import { AdminPageHeader } from '../../layouts/AdminLayout'
import { PAYMENT_LABELS, STATUS_FLOW, STATUS_META } from '../../services/order.service'
import type { Order, OrderStatus, PaymentMethod } from '../../types'
import { cn, formatDate, formatINR, formatMobile } from '../../utils/format'

function exportCsv(orders: Order[]) {
  const rows = [['Order ID', 'Date', 'Customer', 'Mobile', 'City', 'Pincode', 'Items', 'Total', 'Payment', 'Payment status', 'Status']]
  orders.forEach((o) => rows.push([o.id, o.createdAt, o.customer.name, o.customer.mobile, o.address.city, o.address.pincode, o.items.map((i) => `${i.name} (${i.size}/${i.colour}) x${i.quantity}`).join('; '), String(o.pricing.total), PAYMENT_LABELS[o.paymentMethod], o.paymentStatus, STATUS_META[o.status].label]))
  const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  a.download = `f2mens-orders-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}

export default function Orders() {
  const orders = useOrders()
  const [sp, setSp] = useSearchParams()
  const [q, setQ] = useState('')
  const status = (sp.get('status') ?? '') as OrderStatus | ''
  const pay = (sp.get('pay') ?? '') as PaymentMethod | ''
  const range = sp.get('range') ?? ''
  const setParam = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); setSp(n, { replace: true }) }

  const list = useMemo(() => {
    const term = q.trim().toLowerCase()
    const since = range ? Date.now() - Number(range) * 86_400_000 : 0
    return orders.filter((o) =>
      (!status || o.status === status) && (!pay || o.paymentMethod === pay) && (!since || new Date(o.createdAt).getTime() >= since) &&
      (!term || o.id.toLowerCase().includes(term) || o.customer.name.toLowerCase().includes(term) || o.customer.mobile.includes(term.replace(/\D/g, '') || '§') || o.address.city.toLowerCase().includes(term)))
  }, [orders, q, status, pay, range])

  const tabs: (OrderStatus | '')[] = ['', ...STATUS_FLOW, 'cancelled']
  return (
    <>
      <AdminPageHeader title="Orders" subtitle={`${orders.length} total orders`} actions={<button onClick={() => exportCsv(list)} className="btn-outline px-4 py-2.5 text-[11px]"><Download className="size-4" /> Export CSV</button>} />
      <div className="no-scrollbar -mx-4 mb-4 flex gap-1 overflow-x-auto px-4 md:mx-0 md:px-0">
        {tabs.map((t) => {
          const n = t ? orders.filter((o) => o.status === t).length : orders.length
          return <button key={t || 'all'} onClick={() => setParam('status', t)} className={cn('shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap', status === t ? 'border-ink bg-ink text-paper' : 'border-line bg-paper hover:border-ink')}>{t ? STATUS_META[t].short : 'All'} <span className="opacity-60">({n})</span></button>
        })}
      </div>
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_180px_160px]">
        <label className="relative"><Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order ID, name, mobile, city…" className="input pl-9" aria-label="Search orders" /></label>
        <select value={pay} onChange={(e) => setParam('pay', e.target.value)} className="input" aria-label="Payment method"><option value="">All payments</option>{Object.entries(PAYMENT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select value={range} onChange={(e) => setParam('range', e.target.value)} className="input" aria-label="Date range"><option value="">All time</option><option value="1">Last 24 hours</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select>
      </div>
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-mist text-left text-[10px] tracking-[0.14em] text-muted uppercase"><tr><th className="px-4 py-3">Order</th><th className="px-3">Customer</th><th className="px-3">Items</th><th className="px-3">Total</th><th className="px-3">Payment</th><th className="px-3">Status</th><th className="px-4" /></tr></thead>
            <tbody className="divide-y divide-line">
              {list.map((o) => (
                <tr key={o.id} className="hover:bg-mist/50">
                  <td className="px-4 py-3"><Link to={`/admin/orders/${o.id}`} className="font-mono text-xs font-bold whitespace-nowrap hover:text-gold-dark">{o.id}</Link><p className="text-[11px] whitespace-nowrap text-muted">{formatDate(o.createdAt, true)}</p>{o.isDemo && <span className="text-[9px] font-bold tracking-wider text-gold-dark uppercase">Sample</span>}</td>
                  <td className="px-3">{o.customer.name}<p className="text-[11px] text-muted">{formatMobile(o.customer.mobile)} · {o.address.city}</p></td>
                  <td className="px-3 text-xs">{o.pricing.itemCount} item{o.pricing.itemCount > 1 && 's'}<p className="max-w-48 truncate text-[11px] text-muted">{o.items.map((i) => i.name).join(', ')}</p></td>
                  <td className="px-3 font-semibold">{formatINR(o.pricing.total)}</td>
                  <td className="px-3 text-xs">{PAYMENT_LABELS[o.paymentMethod]}<p className={cn('text-[10px] font-bold uppercase', paymentStatusClass(o.paymentStatus))}>{PAYMENT_STATUS_LABELS[o.paymentStatus]}</p></td>
                  <td className="px-3"><StatusBadge status={o.status} short /></td>
                  <td className="px-4 text-right"><Link to={`/admin/orders/${o.id}`} className="text-xs font-semibold text-gold-dark hover:underline">Manage</Link></td>
                </tr>
              ))}
              {!list.length && <tr><td colSpan={7} className="px-4 py-10 text-center text-muted">No orders match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  )
}
