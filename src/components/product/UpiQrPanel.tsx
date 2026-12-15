import QRCode from 'qrcode'
import { QrCode, Smartphone } from 'lucide-react'
import { useEffect, useState } from 'react'
import { isValidUpiId, upiLink } from '../../services/payment'
import { cn, formatINR } from '../../utils/format'

/**
 * Pay-by-UPI QR shown at checkout. With the store's UPI ID it encodes a real
 * upi://pay link for the exact amount. Without one it shows a DEMO QR that
 * only contains text, so nobody can accidentally pay a made-up account.
 * Payment is never verified automatically: the store checks its UPI app.
 */
export function UpiQrPanel({ amount, upiId, upiName, paid, onPaid, reference, onReference }: {
  amount: number; upiId: string; upiName: string
  paid: boolean; onPaid: (v: boolean) => void
  reference: string; onReference: (v: string) => void
}) {
  const live = isValidUpiId(upiId)
  const link = live ? upiLink({ vpa: upiId, name: upiName || 'F2 MENS', amount, note: 'F2 MENS order' }) : ''
  const payload = live ? link : `DEMO QR - F2 MENS - ${formatINR(amount)} - no payment will be made`
  const [src, setSrc] = useState('')
  useEffect(() => {
    let alive = true
    QRCode.toDataURL(payload, { margin: 1, width: 360, color: { dark: '#111111', light: '#ffffff' } }).then((u) => { if (alive) setSrc(u) }).catch(() => setSrc(''))
    return () => { alive = false }
  }, [payload])

  return (
    <div className="mt-4 rounded-xl border border-line bg-paper p-5">
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
        <div className="relative shrink-0">
          <div className={cn('rounded-xl border-2 p-2', live ? 'border-gold' : 'border-dashed border-muted/50')}>
            {src ? <img src={src} alt={live ? `UPI QR code to pay ${formatINR(amount)} to ${upiName}` : 'Demo QR code (not payable)'} className={cn('size-44', !live && 'opacity-40')} /> : <div className="flex size-44 items-center justify-center bg-mist"><QrCode className="size-10 text-muted" /></div>}
          </div>
          {!live && <span className="absolute inset-0 flex items-center justify-center"><span className="-rotate-12 rounded bg-danger px-3 py-1 text-sm font-bold tracking-widest text-paper shadow">DEMO QR</span></span>}
        </div>
        <div className="flex-1 text-sm">
          <p className="text-base font-bold">Scan & pay {formatINR(amount)}</p>
          <p className="mt-1 text-muted">Open GPay, PhonePe, Paytm or any UPI app and scan this code.</p>
          {live ? (
            <>
              <p className="mt-3">Paying to <b>{upiName}</b> <span className="font-mono text-xs text-muted">({upiId})</span></p>
              <a href={link} className="btn-gold mt-3 px-5 py-2.5 sm:hidden"><Smartphone className="size-4" /> Open UPI app</a>
            </>
          ) : (
            <p className="mt-3 rounded-lg border border-gold/40 bg-gold-soft/50 p-3 text-xs text-ink/80">
              <b>Demo:</b> this QR is not linked to any account, so no money will move. The store owner adds their UPI ID in <b>Admin → Settings → Payments</b> to show a real QR here.
            </p>
          )}
          <label className="mt-4 flex items-start gap-2.5">
            <input type="checkbox" checked={paid} onChange={(e) => onPaid(e.target.checked)} className="mt-0.5 size-4 accent-gold-dark" />
            <span>I have paid {formatINR(amount)} by UPI</span>
          </label>
          {paid && (
            <label className="mt-3 block">
              <span className="label">UPI transaction ID / UTR (optional)</span>
              <input value={reference} onChange={(e) => onReference(e.target.value.replace(/[^\w-]/g, '').slice(0, 30))} placeholder="12-digit reference from your UPI app" className="input" />
            </label>
          )}
          <p className="mt-3 text-xs text-muted">F2 MENS checks the payment in its UPI app and confirms on WhatsApp. Your order shows “payment pending verification” until then.</p>
        </div>
      </div>
    </div>
  )
}
