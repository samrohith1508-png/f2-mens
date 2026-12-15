import { CheckCircle2, Copy, ExternalLink, PackageSearch, AlertTriangle } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { WhatsAppIcon } from '../components/ui/Icons'
import { EmptyState } from '../components/ui/Primitives'
import { useToast } from '../context/ToastContext'
import { useOrders, useWhatsAppSettings } from '../hooks/useStore'
import { PAYMENT_LABELS, STATUS_META } from '../services/order.service'
import { buildOrderMessage, orderWhatsAppLink } from '../services/whatsapp.service'
import { formatDate, formatINR, formatMobile } from '../utils/format'

export default function OrderPlaced() {
  const { id } = useParams()
  const order = useOrders().find((o) => o.id === id)
  const wa = useWhatsAppSettings()
  const { state } = useLocation() as { state: { popupBlocked?: boolean } | null }
  const toast = useToast()
  const [showMsg, setShowMsg] = useState(!!state?.popupBlocked)

  if (!order) return <EmptyState icon={<PackageSearch className="size-9" />} title="Order not found" action={<Link to="/track" className="btn-primary">Track an order</Link>} />
  const message = buildOrderMessage(order)

  return (
    <div className="container-x max-w-3xl py-10 md:py-16">
      <div className="text-center animate-fade-up">
        <CheckCircle2 className="mx-auto size-16 text-success" strokeWidth={1.5} />
        <p className="eyebrow mt-5">Order saved</p>
        <h1 className="h-display mt-2 text-4xl md:text-5xl">Almost done! Send it on WhatsApp.</h1>
        <p className="mx-auto mt-4 max-w-lg text-sm text-muted">
          Your order <b className="font-mono text-ink">{order.id}</b> has been saved with status <b className="text-ink">{STATUS_META[order.status].label}</b>.
          Please press <b className="text-ink">Send</b> in WhatsApp so F2 MENS receives it. It will be confirmed once the store replies.
        </p>
      </div>

      {state?.popupBlocked && (
        <p className="mt-6 flex items-start gap-2 border border-orange-300 bg-orange-50 p-3 text-sm text-orange-900"><AlertTriangle className="mt-0.5 size-4 shrink-0" /> Your browser blocked WhatsApp from opening automatically. Tap the button below to open it.</p>
      )}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <a href={orderWhatsAppLink(order)} target="_blank" rel="noreferrer" className="btn-whatsapp py-4"><WhatsAppIcon className="size-5" /> Open WhatsApp {state?.popupBlocked ? '' : 'again'}</a>
        <Link to={`/track/${order.id}`} className="btn-outline py-4">Track this order</Link>
      </div>

      <div className="mt-10 border border-line">
        <div className="grid gap-px bg-line text-sm sm:grid-cols-3">
          <div className="bg-paper p-4"><p className="text-[10px] font-bold tracking-[0.16em] text-muted uppercase">Order date</p><p className="mt-1">{formatDate(order.createdAt, true)}</p></div>
          <div className="bg-paper p-4"><p className="text-[10px] font-bold tracking-[0.16em] text-muted uppercase">Total</p><p className="mt-1 font-bold">{formatINR(order.pricing.total)}</p></div>
          <div className="bg-paper p-4"><p className="text-[10px] font-bold tracking-[0.16em] text-muted uppercase">Payment</p><p className="mt-1">{PAYMENT_LABELS[order.paymentMethod]} (pending)</p></div>
        </div>
        <div className="border-t border-line p-4 text-sm">
          <p className="text-[10px] font-bold tracking-[0.16em] text-muted uppercase">Sent to</p>
          <p className="mt-1">{wa.businessNumber ? `F2 MENS WhatsApp · ${formatMobile(wa.businessNumber)}` : 'WhatsApp chat of your choice (store number not configured)'}</p>
        </div>
      </div>

      <div className="mt-6">
        <button onClick={() => setShowMsg((s) => !s)} className="text-xs font-bold tracking-[0.16em] text-gold-dark uppercase hover:underline">{showMsg ? 'Hide' : 'Show'} WhatsApp message</button>
        {showMsg && (
          <div className="mt-3 animate-fade-in">
            <pre className="max-h-96 overflow-auto bg-[#e7ffdb] p-4 font-sans text-[13px] leading-relaxed whitespace-pre-wrap text-ink">{message}</pre>
            <div className="mt-2 flex gap-3">
              <button onClick={() => navigator.clipboard.writeText(message).then(() => toast.show('Message copied'), () => toast.show('Could not copy', 'error'))} className="btn-outline px-4 py-2.5 text-[11px]"><Copy className="size-3.5" /> Copy message</button>
              <a href={orderWhatsAppLink(order)} target="_blank" rel="noreferrer" className="btn-ghost text-[11px]"><ExternalLink className="size-3.5" /> Open link</a>
            </div>
          </div>
        )}
      </div>
      <p className="mt-10 text-center text-sm"><Link to="/shop/men" className="link-underline font-semibold">Continue shopping</Link></p>
    </div>
  )
}
