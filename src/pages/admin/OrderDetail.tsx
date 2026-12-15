import { Printer, RotateCw, Send } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { LogBadge, Panel, StatusBadge } from '../../components/admin/StatusBadge'
import { OrderTimeline } from '../../components/product/OrderTimeline'
import { WhatsAppIcon } from '../../components/ui/Icons'
import { DemoNotice } from '../../components/ui/Primitives'
import { ProductImage } from '../../components/ui/ProductImage'
import { useToast } from '../../context/ToastContext'
import { NOTIFICATION_LABELS } from '../../data/whatsappTemplates'
import { useMessageLogs, useOrders, useWhatsAppSettings } from '../../hooks/useStore'
import { PAYMENT_LABELS, setPaymentStatus, STATUS_FLOW, STATUS_META, updateOrderStatus } from '../../services/order.service'
import { buildOrderMessage, notifyCustomer, renderTemplate, STATUS_TO_NOTIFICATION } from '../../services/whatsapp.service'
import type { NotificationType, Order, OrderStatus } from '../../types'
import { cn, formatDate, formatINR, formatMobile } from '../../utils/format'

export default function OrderDetail() {
  const { id } = useParams()
  const order = useOrders().find((o) => o.id === id)
  const logs = useMessageLogs().filter((l) => l.orderId === id)
  const wa = useWhatsAppSettings()
  const toast = useToast()
  const [next, setNext] = useState<OrderStatus | ''>('')
  const [note, setNote] = useState('')
  const [notifyType, setNotifyType] = useState<NotificationType>('order_confirmed')
  const [sending, setSending] = useState(false)
  const [showRequest, setShowRequest] = useState(false)

  if (!order) return <div className="p-10 text-center"><p>Order not found.</p><Link to="/admin/orders" className="btn-primary mt-4">Back to orders</Link></div>

  const send = async (o: Order, type: NotificationType, logId?: string) => {
    // Open a placeholder window synchronously so demo-mode links aren't blocked by pop-up blockers.
    const win = wa.demoMode ? window.open('about:blank', '_blank') : null
    setSending(true)
    const r = await notifyCustomer(o, type, logId)
    setSending(false)
    if (r.ok && r.mode === 'demo_link') {
      if (win) { win.opener = null; win.location.href = r.url } else window.location.href = r.url
      toast.show('WhatsApp opened with the message. Press Send in WhatsApp to deliver it.', 'info')
    } else if (r.ok) toast.show(`${NOTIFICATION_LABELS[type]} sent via WhatsApp Cloud API`)
    else { win?.close(); toast.show(`Not sent: ${r.error}`, 'error') }
  }

  const applyStatus = async (notify: boolean) => {
    if (!next) return
    const updated = updateOrderStatus(order.id, next, note.trim() || undefined)
    setNote('')
    setNext('')
    toast.show(`Status updated to ${STATUS_META[next].label}`)
    const type = STATUS_TO_NOTIFICATION[next]
    if (notify && updated && type) await send(updated, type)
  }

  const options: OrderStatus[] = [...STATUS_FLOW.filter((s) => s !== order.status), ...(order.status !== 'cancelled' ? ['cancelled' as const] : [])]
  const a = order.address

  return (
    <div className="max-w-6xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-mono text-2xl font-bold md:text-3xl">{order.id}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">{formatDate(order.createdAt, true)} · <StatusBadge status={order.status} />{order.isDemo && <span className="text-[10px] font-bold tracking-wider text-gold-dark uppercase">Sample order</span>}</p>
        </div>
        <div className="flex gap-2 print:hidden">
          <Link to={`/track/${order.id}`} target="_blank" className="btn-outline px-4 py-2.5 text-[11px]">Customer view</Link>
          <button onClick={() => window.print()} className="btn-outline px-4 py-2.5 text-[11px]"><Printer className="size-4" /> Print</button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <Panel title={`Items (${order.pricing.itemCount})`}>
            <ul className="divide-y divide-line">
              {order.items.map((i) => (
                <li key={i.productId + i.size + i.colour} className="flex gap-4 p-4">
                  <ProductImage src={i.image} alt={i.name} width={120} className="aspect-[3/4] w-14 shrink-0" />
                  <div className="flex-1 text-sm">
                    <Link to={`/admin/products/${i.productId}/edit`} className="font-semibold hover:text-gold-dark">{i.name}</Link>
                    <p className="font-mono text-[11px] text-muted">{i.productId}</p>
                    <p className="mt-1 text-xs">Size <b>{i.size}</b> · Colour <b>{i.colour}</b> · Qty <b>{i.quantity}</b> × {formatINR(i.unitPrice)}</p>
                  </div>
                  <p className="text-sm font-semibold">{formatINR(i.unitPrice * i.quantity)}</p>
                </li>
              ))}
            </ul>
            <div className="space-y-1 border-t border-line p-5 text-sm">
              <div className="flex justify-between"><span className="text-muted">Subtotal</span>{formatINR(order.pricing.subtotal)}</div>
              <div className="flex justify-between"><span className="text-muted">Coupon {order.pricing.couponCode && `(${order.pricing.couponCode})`}</span>−{formatINR(order.pricing.couponDiscount)}</div>
              <div className="flex justify-between"><span className="text-muted">Delivery</span>{order.pricing.delivery ? formatINR(order.pricing.delivery) : 'FREE'}</div>
              <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><span>Total</span>{formatINR(order.pricing.total)}</div>
            </div>
          </Panel>

          <Panel title="Update order status" className="print:hidden">
            <div className="space-y-4 p-5">
              <div className="flex flex-wrap gap-2">
                {options.map((s) => <button key={s} onClick={() => setNext(s)} className={cn('border px-3 py-2 text-xs font-semibold', next === s ? 'border-ink bg-ink text-paper' : s === 'cancelled' ? 'border-red-200 text-danger hover:border-danger' : 'border-line hover:border-ink')}>{STATUS_META[s].label}</button>)}
              </div>
              {next && (
                <div className="animate-fade-in space-y-3">
                  <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Internal note (optional), e.g. courier & tracking no." className="input" />
                  <div className="flex flex-wrap gap-2">
                    {STATUS_TO_NOTIFICATION[next] && <button onClick={() => applyStatus(true)} disabled={sending} className="btn-whatsapp px-4 py-2.5 text-[11px]"><WhatsAppIcon className="size-4" /> Update & notify customer</button>}
                    <button onClick={() => applyStatus(false)} className="btn-primary px-4 py-2.5 text-[11px]">Update only</button>
                  </div>
                  {next === 'cancelled' && <p className="text-xs text-muted">Cancelling restores the reserved stock.</p>}
                </div>
              )}
              <p className="text-xs text-muted">The customer’s tracking page updates immediately. {wa.demoMode ? 'Demo WhatsApp mode: “notify” opens a pre-filled chat for you to send.' : 'Cloud API mode: “notify” sends an approved template automatically.'}</p>
            </div>
          </Panel>

          <Panel title="WhatsApp notifications" className="print:hidden">
            <div className="space-y-4 p-5">
              {!order.whatsappConsent && <p className="border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">Customer did not opt in to WhatsApp updates. Automatic Cloud API messages are blocked; you may still contact them manually.</p>}
              <div className="flex flex-wrap gap-2">
                <select value={notifyType} onChange={(e) => setNotifyType(e.target.value as NotificationType)} className="input w-auto flex-1">
                  {Object.entries(NOTIFICATION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <button onClick={() => send(order, notifyType)} disabled={sending} className="btn-whatsapp px-4 text-[11px]"><Send className="size-4" /> {sending ? 'Sending…' : wa.demoMode ? 'Open WhatsApp' : 'Send now'}</button>
              </div>
              <pre className="bg-[#e7ffdb] p-3 font-sans text-xs whitespace-pre-wrap">{renderTemplate(wa.templates[notifyType], order)}</pre>
              {logs.length > 0 && (
                <ul className="divide-y divide-line border border-line">
                  {logs.map((l) => (
                    <li key={l.id} className="flex flex-wrap items-center gap-2 px-3 py-2 text-xs">
                      <span className="font-semibold">{l.type === 'order_request' ? 'Customer order message' : NOTIFICATION_LABELS[l.type]}</span>
                      <LogBadge status={l.status} />
                      <span className="text-muted">{formatDate(l.updatedAt, true)} · {l.mode === 'demo_link' ? 'manual link' : 'Cloud API'}{l.attempts > 1 && ` · ${l.attempts} attempts`}</span>
                      {l.error && <span className="w-full text-danger">{l.error}</span>}
                      {l.status === 'failed' && l.type !== 'order_request' && <button onClick={() => send(order, l.type as NotificationType, l.id)} className="ml-auto inline-flex items-center gap-1 font-semibold text-gold-dark"><RotateCw className="size-3" /> Retry</button>}
                    </li>
                  ))}
                </ul>
              )}
              <button onClick={() => setShowRequest((s) => !s)} className="text-xs font-semibold text-gold-dark hover:underline">{showRequest ? 'Hide' : 'View'} customer’s original WhatsApp order message</button>
              {showRequest && <pre className="max-h-80 overflow-auto bg-mist p-3 font-sans text-xs whitespace-pre-wrap">{buildOrderMessage(order)}</pre>}
            </div>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Customer">
            <div className="space-y-1 p-5 text-sm">
              <p className="font-semibold">{order.customer.name}</p>
              <p>{formatMobile(order.customer.mobile)}</p>
              {order.customer.email && <p className="text-muted">{order.customer.email}</p>}
              <div className="flex gap-3 pt-2 print:hidden">
                <a href={`https://wa.me/91${order.customer.mobile}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-whatsapp-dark"><WhatsAppIcon className="size-3.5" /> Chat</a>
                <a href={`tel:+91${order.customer.mobile}`} className="text-xs font-semibold text-gold-dark">Call</a>
                <Link to={`/admin/customers/${order.customer.mobile}`} className="text-xs font-semibold text-gold-dark">Customer profile</Link>
              </div>
            </div>
          </Panel>
          <Panel title="Delivery address">
            <p className="p-5 text-sm leading-relaxed">{a.line1}<br />{a.area}<br />{a.city}, {a.state} – <b>{a.pincode}</b>{a.instructions && <span className="mt-2 block bg-mist p-2 text-xs"><b>Instructions:</b> {a.instructions}</span>}</p>
          </Panel>
          <Panel title="Payment">
            <div className="space-y-3 p-5 text-sm">
              <p>{PAYMENT_LABELS[order.paymentMethod]}</p>
              <select value={order.paymentStatus} onChange={(e) => { setPaymentStatus(order.id, e.target.value as Order['paymentStatus']); toast.show('Payment status updated') }} className="input py-2 print:hidden" aria-label="Payment status">
                <option value="pending">Pending</option><option value="verification_pending">Customer paid by UPI · verify</option><option value="paid">Paid</option><option value="refunded">Refunded</option>
              </select>
              {order.paymentStatus === 'verification_pending' && (
                <div className="rounded-lg border border-gold/50 bg-gold-soft/50 p-3 text-xs">
                  <p className="font-semibold">Customer says they paid {formatINR(order.pricing.total)} by UPI QR.</p>
                  {order.upiReference && <p className="mt-1">UPI ref: <span className="font-mono font-bold">{order.upiReference}</span></p>}
                  <p className="mt-1 text-muted">Check your UPI app for this amount, then mark it paid.</p>
                  <button onClick={() => { setPaymentStatus(order.id, 'paid'); toast.show('Payment marked as paid') }} className="btn-gold mt-2 px-4 py-2 text-xs">Mark as paid</button>
                </div>
              )}
              <DemoNotice>Mark as paid only after you’ve received the money (cash / UPI / gateway).</DemoNotice>
            </div>
          </Panel>
          <Panel title="Order history">
            <div className="p-5"><OrderTimeline order={order} /></div>
            <ul className="space-y-2 border-t border-line p-5 text-xs">
              {[...order.history].reverse().map((h, i) => <li key={i}><b>{STATUS_META[h.status].label}</b> <span className="text-muted">· {formatDate(h.at, true)}</span>{h.note && <p className="text-muted">{h.note}</p>}</li>)}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  )
}
