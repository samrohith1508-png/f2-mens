import { AlertTriangle, ArrowRight, CheckCircle2, Clock, IndianRupee, Package, ShoppingCart, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Panel, StatusBadge } from '../../components/admin/StatusBadge'
import { ProductImage } from '../../components/ui/ProductImage'
import { useOrders, useProducts } from '../../hooks/useStore'
import { AdminPageHeader } from '../../layouts/AdminLayout'
import { getCustomers } from '../../services/customer.service'
import { STATUS_FLOW, STATUS_META } from '../../services/order.service'
import { totalStock } from '../../services/product.service'
import { cn, formatDate, formatINR } from '../../utils/format'

export default function Dashboard() {
  const orders = useOrders()
  const products = useProducts()
  const customers = getCustomers()
  const valid = orders.filter((o) => o.status !== 'cancelled')
  const revenue = orders.filter((o) => o.status === 'delivered').reduce((s, o) => s + o.pricing.total, 0)
  const pipeline = valid.filter((o) => o.status !== 'delivered').reduce((s, o) => s + o.pricing.total, 0)
  const pending = orders.filter((o) => o.status === 'awaiting_confirmation')
  const completed = orders.filter((o) => o.status === 'delivered')
  const lowStock = products.filter((p) => p.sizes.some((s) => (p.stock[s] ?? 0) <= 3)).sort((a, b) => totalStock(a) - totalStock(b))

  const stats = [
    { label: 'Total revenue', value: formatINR(revenue), sub: `${formatINR(pipeline)} in open orders`, Icon: IndianRupee },
    { label: 'Total orders', value: orders.length, sub: `${valid.length} active / completed`, Icon: ShoppingCart },
    { label: 'Pending confirmation', value: pending.length, sub: 'Awaiting WhatsApp confirmation', Icon: Clock, alert: pending.length > 0, to: '/admin/orders?status=awaiting_confirmation' },
    { label: 'Completed orders', value: completed.length, sub: 'Delivered', Icon: CheckCircle2 },
    { label: 'Total products', value: products.length, sub: `${products.filter((p) => p.active).length} live in store`, Icon: Package },
    { label: 'Total customers', value: customers.length, sub: `${customers.filter((c) => c.registered).length} registered`, Icon: Users },
    { label: 'Low stock products', value: lowStock.length, sub: 'A size has 3 or fewer units', Icon: AlertTriangle, alert: lowStock.length > 0 },
  ]

  return (
    <>
      <AdminPageHeader title="Dashboard" subtitle={`Welcome back. Here’s what’s happening at F2 MENS today, ${formatDate(new Date().toISOString())}.`} actions={<Link to="/admin/products/new" className="btn-primary px-4 py-2.5 text-[11px]">+ Add product</Link>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {stats.map(({ label, value, sub, Icon, alert, to }) => {
          const body = (
            <>
              <div className="flex items-start justify-between"><p className="text-[13px] font-semibold text-muted">{label}</p><span className={cn('flex size-9 items-center justify-center rounded-full', alert ? 'bg-danger/10 text-danger' : 'bg-gold-soft text-gold-dark')}><Icon className="size-[18px]" /></span></div>
              <p className="mt-3 text-2xl font-bold md:text-3xl">{value}</p>
              <p className="mt-1 text-xs text-muted">{sub}</p>
            </>
          )
          return to ? <Link key={label} to={to} className="rounded-xl border border-line bg-paper p-4 shadow-[0_1px_3px_rgba(0,0,0,0.05)] transition-all hover:-translate-y-0.5 hover:shadow-md md:p-5">{body}</Link> : <div key={label} className="rounded-xl border border-line bg-paper p-4 shadow-[0_1px_3px_rgba(0,0,0,0.05)] md:p-5">{body}</div>
        })}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Panel title="Recent orders" action={<Link to="/admin/orders" className="flex items-center gap-1 text-xs font-semibold text-gold-dark">View all <ArrowRight className="size-3" /></Link>}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-mist text-left text-[10px] tracking-[0.14em] text-muted uppercase"><tr><th className="px-5 py-2.5">Order</th><th className="px-3">Customer</th><th className="px-3">Total</th><th className="px-3">Status</th></tr></thead>
              <tbody className="divide-y divide-line">
                {orders.slice(0, 7).map((o) => (
                  <tr key={o.id} className="hover:bg-mist/60">
                    <td className="px-5 py-3"><Link to={`/admin/orders/${o.id}`} className="font-mono text-xs font-bold whitespace-nowrap hover:text-gold-dark">{o.id}</Link><p className="text-[11px] whitespace-nowrap text-muted">{formatDate(o.createdAt, true)}</p></td>
                    <td className="px-3">{o.customer.name}<p className="text-[11px] text-muted">{o.address.city}</p></td>
                    <td className="px-3 font-semibold">{formatINR(o.pricing.total)}</td>
                    <td className="px-3"><StatusBadge status={o.status} short /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <div className="space-y-6">
          <Panel title="Orders by status">
            <ul className="divide-y divide-line">
              {[...STATUS_FLOW, 'cancelled' as const].map((s) => {
                const n = orders.filter((o) => o.status === s).length
                return (
                  <li key={s}><Link to={`/admin/orders?status=${s}`} className="flex items-center justify-between px-5 py-2.5 text-sm hover:bg-mist"><span>{STATUS_META[s].label}</span><span className="font-bold">{n}</span></Link></li>
                )
              })}
            </ul>
          </Panel>
          <Panel title="Low stock" action={<Link to="/admin/products?stock=low" className="text-xs font-semibold text-gold-dark">Manage</Link>}>
            <ul className="divide-y divide-line">
              {lowStock.slice(0, 6).map((p) => (
                <li key={p.id}>
                  <Link to={`/admin/products/${p.id}/edit`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-mist">
                    <ProductImage src={p.images[0]} alt={p.name} width={80} className="size-10 shrink-0" />
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm">{p.name}</span><span className="text-[11px] text-danger">{p.sizes.filter((s) => (p.stock[s] ?? 0) <= 3).map((s) => `${s}: ${p.stock[s] ?? 0}`).join(' · ')}</span></span>
                  </Link>
                </li>
              ))}
              {!lowStock.length && <li className="px-5 py-4 text-sm text-muted">All sizes well stocked.</li>}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  )
}
