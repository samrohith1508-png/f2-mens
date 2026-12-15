import type { PaymentStatus } from '../types'

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'Pending',
  verification_pending: 'Paid · verify',
  paid: 'Paid',
  refunded: 'Refunded',
}

export const paymentStatusClass = (s: PaymentStatus) =>
  s === 'paid' ? 'text-success' : s === 'refunded' ? 'text-sky-700' : s === 'verification_pending' ? 'text-gold-dark' : 'text-orange-700'

/** Standard UPI deep link (NPCI "upi://pay"). Works in GPay, PhonePe, Paytm, BHIM. */
export function upiLink({ vpa, name, amount, note }: { vpa: string; name: string; amount: number; note: string }) {
  const p = new URLSearchParams({ pa: vpa.trim(), pn: name, am: amount.toFixed(2), cu: 'INR', tn: note })
  return `upi://pay?${p.toString().replace(/\+/g, '%20')}`
}

export const isValidUpiId = (v: string) => /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(v.trim())
