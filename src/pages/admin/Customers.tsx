import { ArrowLeft, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Panel, StatusBadge } from '../../components/admin/StatusBadge'
import { WhatsAppIcon } from '../../components/ui/Icons'
import { useCurrentUser, useOrders } from '../../hooks/useStore'
import { AdminPageHeader } from '../../layouts/AdminLayout'
import { getCustomers } from '../../services/customer.service'
import { cn, formatDate, formatINR, formatMobile, initials } from '../../utils/format'

function useCustomerList() {
  const orders = useOrders()
  useCurrentUser() // re-render when accounts change
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => getCustomers(), [orders])
}

export default function Customers() {
  const customers = useCustomerList()
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const list = customers.filter((c) => (!type || (type === 'registered') === c.registered) && (!q || c.name.toLowerCase().includes(q.toLowerCase()) || c.mobile.includes(q) || c.email?.toLowerCase().includes(q.toLowerCase())))
  return (
    <>
      <AdminPageHeader title="Customers" subtitle={`${customers.length} customers · ${customers.filter((c) => c.registered).length} registered accounts`} />
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_200px]">
        <label className="relative"><Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, mobile, email…" className="input pl-9" /></label>
        <select value={type} onChange={(e) => setType(e.target.value)} className="input"><option value="">All customers</option><option value="registered">Registered</option><option value="guest">Guest checkout</option></select>
      </div>
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-sm">
            <thead className="bg-mist text-left text-[10px] tracking-[0.14em] text-muted uppercase"><tr><th className="px-4 py-3">Customer</th><th className="px-3">Mobile</th><th className="px-3">Orders</th><th className="px-3">Total spent</th><th className="px-3">Last order</th><th className="px-3">Type</th></tr></thead>
            <tbody className="divide-y divide-line">
              {list.map((c) => (
                <tr key={c.key} className="hover:bg-mist/50">
                  <td className="px-4 py-3"><Link to={`/admin/customers/${c.mobile}`} className="flex items-center gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-gold">{initials(c.name)}</span><span><span className="font-semibold hover:text-gold-dark">{c.name}</span>{c.city && <span className="block text-[11px] text-muted">{c.city}</span>}</span></Link></td>
                  <td className="px-3 text-xs">{formatMobile(c.mobile)}</td>
                  <td className="px-3">{c.orders.length}</td>
                  <td className="px-3 font-semibold">{formatINR(c.totalSpent)}</td>
                  <td className="px-3 text-xs">{c.lastOrderAt ? formatDate(c.lastOrderAt) : '—'}</td>
                  <td className="px-3"><span className={cn('border px-2 py-0.5 text-[10px] font-bold uppercase', c.registered ? 'border-gold/40 bg-gold-soft/60' : 'border-line text-muted')}>{c.registered ? 'Registered' : 'Guest'}</span></td>
                </tr>
              ))}
              {!list.length && <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">No customers found.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  )
}

export function CustomerDetail() {
  const { mobile } = useParams()
  const c = useCustomerList().find((x) => x.mobile === mobile)
  if (!c) return <div className="p-10 text-center"><p>Customer not found.</p><Link to="/admin/customers" className="btn-primary mt-4">Back</Link></div>
  const avg = c.orders.length ? c.totalSpent / Math.max(1, c.orders.filter((o) => o.status !== 'cancelled').length) : 0
  return (
    <div className="max-w-5xl">
      <Link to="/admin/customers" className="mb-4 inline-flex items-center gap-2 text-xs font-bold tracking-[0.16em] uppercase hover:text-gold-dark"><ArrowLeft className="size-4" /> Customers</Link>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <span className="flex size-16 items-center justify-center rounded-full bg-ink font-display text-2xl text-gold">{initials(c.name)}</span>
        <div className="flex-1"><h1 className="h-display text-3xl">{c.name}</h1><p className="text-sm text-muted">{formatMobile(c.mobile)}{c.email && ` · ${c.email}`} · {c.registered ? 'Registered account' : 'Guest checkout'}</p></div>
        <a href={`https://wa.me/91${c.mobile}`} target="_blank" rel="noreferrer" className="btn-whatsapp px-4 py-2.5 text-[11px]"><WhatsAppIcon className="size-4" /> WhatsApp</a>
      </div>
      <div className="mb-6 grid grid-cols-3 gap-3">
        {[['Orders', c.orders.length], ['Total spent', formatINR(c.totalSpent)], ['Avg. order', formatINR(avg)]].map(([k, v]) => <div key={k} className="border border-line bg-paper p-4"><p className="text-[10px] font-bold tracking-[0.16em] text-muted uppercase">{k}</p><p className="mt-2 text-xl font-bold">{v}</p></div>)}
      </div>
      <Panel title="Order history">
        <ul className="divide-y divide-line">
          {c.orders.map((o) => (
            <li key={o.id}><Link to={`/admin/orders/${o.id}`} className="flex flex-wrap items-center gap-3 px-5 py-3 hover:bg-mist">
              <span className="font-mono text-xs font-bold">{o.id}</span><span className="text-xs text-muted">{formatDate(o.createdAt)}</span><span className="text-xs text-muted">{o.items.length} items</span>
              <span className="ml-auto font-semibold">{formatINR(o.pricing.total)}</span><StatusBadge status={o.status} short />
            </Link></li>
          ))}
          {!c.orders.length && <li className="px-5 py-6 text-sm text-muted">No orders yet.</li>}
        </ul>
      </Panel>
    </div>
  )
}
