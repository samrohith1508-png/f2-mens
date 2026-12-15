import { PAYMENT_STATUS_LABELS, paymentStatusClass } from '../services/payment'
import { PackageSearch, Search, MapPin, CreditCard } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { OrderTimeline } from '../components/product/OrderTimeline'
import { WhatsAppIcon } from '../components/ui/Icons'
import { Breadcrumbs, DemoNotice } from '../components/ui/Primitives'
import { ProductImage } from '../components/ui/ProductImage'
import { useOrders, useWhatsAppSettings } from '../hooks/useStore'
import { PAYMENT_LABELS, STATUS_META } from '../services/order.service'
import { waLink } from '../services/whatsapp.service'
import { cn, formatDate, formatINR, formatMobile } from '../utils/format'
import { normaliseMobile } from '../utils/validation'

export default function TrackOrder() {
  const { id } = useParams()
  const orders = useOrders()
  const wa = useWhatsAppSettings()
  const navigate = useNavigate()
  const [q, setQ] = useState(id ?? '')
  const [mobile, setMobile] = useState('')
  const [err, setErr] = useState('')
  const order = id ? orders.find((o) => o.id.toUpperCase() === id.toUpperCase()) : undefined

  const lookup = (e: FormEvent) => {
    e.preventDefault()
    const found = orders.find((o) => o.id.toUpperCase() === q.trim().toUpperCase())
    if (!found) return setErr('We couldn’t find an order with that ID. Check the ID in your WhatsApp message.')
    if (mobile && normaliseMobile(mobile) !== found.customer.mobile) return setErr('That mobile number doesn’t match this order.')
    setErr('')
    navigate(`/track/${found.id}`)
  }

  return (
    <div className="container-x max-w-5xl py-6 md:py-10">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Track order' }]} />
      <h1 className="h-display mt-4 text-4xl md:text-5xl">Track your order</h1>

      <form onSubmit={lookup} className="mt-6 grid gap-3 border border-line bg-mist p-4 sm:grid-cols-[1fr_220px_auto] md:p-5">
        <input value={q} onChange={(e) => setQ(e.target.value.toUpperCase())} placeholder="Order ID, e.g. F2-261215-AB12" aria-label="Order ID" className="input font-mono" />
        <input value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))} inputMode="numeric" placeholder="Mobile (optional)" aria-label="Mobile number" className="input" />
        <button className="btn-primary"><Search className="size-4" /> Track</button>
        {err && <p className="text-sm text-danger sm:col-span-3" role="alert">{err}</p>}
      </form>

      {id && !order && (
        <div className="py-16 text-center">
          <PackageSearch className="mx-auto size-12 text-gold" />
          <p className="mt-4 font-semibold">No order found for “{id}”</p>
          <p className="mt-1 text-sm text-muted">Order data in this demo is stored in the browser where the order was placed.</p>
        </div>
      )}

      {order && (
        <div className="mt-8 animate-fade-up space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
            <div>
              <p className="text-xs text-muted">Order ID</p>
              <p className="font-mono text-xl font-bold">{order.id}</p>
              <p className="mt-1 text-xs text-muted">Placed on {formatDate(order.createdAt, true)}</p>
            </div>
            <span className={cn('border px-3 py-1.5 text-xs font-bold tracking-wider uppercase', STATUS_META[order.status].tone)}>{STATUS_META[order.status].label}</span>
          </div>

          <div className="border border-line p-5 md:p-8">
            <OrderTimeline order={order} horizontal />
            <div className="md:hidden"><OrderTimeline order={order} /></div>
            {order.status === 'awaiting_confirmation' && (
              <p className="mt-6 border-t border-line pt-4 text-sm text-muted">Waiting for F2 MENS to confirm on WhatsApp. Didn’t send the message yet? <Link to={`/order/${order.id}/placed`} className="font-semibold text-ink underline">Open it again</Link>.</p>
            )}
          </div>

          <div className="grid gap-6 md:grid-cols-[1.4fr_1fr]">
            <div className="border border-line">
              <h2 className="border-b border-line px-5 py-3 text-xs font-bold tracking-[0.2em] uppercase">Items ({order.pricing.itemCount})</h2>
              <ul className="divide-y divide-line">
                {order.items.map((i) => (
                  <li key={`${i.productId}${i.size}${i.colour}`} className="flex gap-3 p-4">
                    <ProductImage src={i.image} alt={i.name} width={140} className="aspect-[3/4] w-16 shrink-0" />
                    <div className="flex-1 text-sm">
                      <Link to={`/product/${i.productId}`} className="font-semibold hover:text-gold-dark">{i.name}</Link>
                      <p className="text-xs text-muted">Size {i.size} · {i.colour} · Qty {i.quantity}</p>
                    </div>
                    <p className="text-sm font-semibold">{formatINR(i.unitPrice * i.quantity)}</p>
                  </li>
                ))}
              </ul>
              <div className="space-y-1 border-t border-line p-5 text-sm">
                <div className="flex justify-between"><span className="text-muted">Subtotal</span>{formatINR(order.pricing.subtotal)}</div>
                <div className="flex justify-between"><span className="text-muted">Discount</span>−{formatINR(order.pricing.couponDiscount)}</div>
                <div className="flex justify-between"><span className="text-muted">Delivery</span>{order.pricing.delivery ? formatINR(order.pricing.delivery) : 'FREE'}</div>
                <div className="flex justify-between border-t border-line pt-2 font-bold"><span>Total</span>{formatINR(order.pricing.total)}</div>
              </div>
            </div>
            <div className="space-y-4">
              <div className="border border-line p-5 text-sm">
                <p className="label flex items-center gap-2"><MapPin className="size-4" /> Delivery address</p>
                <p className="font-semibold">{order.customer.name}</p>
                <p className="text-ink/80">{order.address.line1}, {order.address.area}<br />{order.address.city}, {order.address.state} – {order.address.pincode}</p>
                <p className="mt-1 text-muted">{formatMobile(order.customer.mobile)}</p>
              </div>
              <div className="border border-line p-5 text-sm">
                <p className="label flex items-center gap-2"><CreditCard className="size-4" /> Payment</p>
                <p>{PAYMENT_LABELS[order.paymentMethod]}</p>
                <p className={cn('mt-1 text-xs font-bold tracking-wider uppercase', paymentStatusClass(order.paymentStatus))}>{order.paymentStatus === 'verification_pending' ? 'Paid · pending verification' : PAYMENT_STATUS_LABELS[order.paymentStatus]}</p>
              </div>
              {wa.businessNumber && (
                <a href={waLink(wa.businessNumber, `Hello F2 MENS! I have a question about my order ${order.id}.`)} target="_blank" rel="noreferrer" className="btn-whatsapp w-full"><WhatsAppIcon className="size-4" /> Need help? Chat with us</a>
              )}
            </div>
          </div>
          <DemoNotice>Tracking updates are simulated: they change when the store updates the order status in the admin dashboard. Live courier tracking can be integrated with a shipping partner API.</DemoNotice>
        </div>
      )}
    </div>
  )
}
