import { ArrowLeft, Banknote, Check, CreditCard, Lock, MapPin, ShoppingBag, Smartphone, User, Pencil } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { OrderSummary } from '../components/product/OrderSummary'
import { WhatsAppIcon } from '../components/ui/Icons'
import { DemoNotice, EmptyState, Field } from '../components/ui/Primitives'
import { ProductImage } from '../components/ui/ProductImage'
import { useToast } from '../context/ToastContext'
import { useCart, useCurrentUser, useWhatsAppSettings } from '../hooks/useStore'
import { saveAddress } from '../services/auth.service'
import { clearCart } from '../services/cart.service'
import { createOrder, OrderValidationError, PAYMENT_LABELS } from '../services/order.service'
import { read, write } from '../services/storage'
import { logOrderRequest, orderWhatsAppLink } from '../services/whatsapp.service'
import type { Address, CustomerDetails, PaymentMethod } from '../types'
import { cn, formatINR, formatMobile } from '../utils/format'
import { hasErrors, INDIAN_STATES, validateAddress, validateCustomer, type Errors } from '../utils/validation'

const DRAFT_KEY = 'checkout-draft'
const EMPTY_ADDRESS: Address = { line1: '', area: '', city: '', state: 'Tamil Nadu', pincode: '', instructions: '' }

type Step = 1 | 2 | 3 | 4
const STEPS: { n: Step; label: string; Icon: typeof User }[] = [
  { n: 1, label: 'Details', Icon: User },
  { n: 2, label: 'Address', Icon: MapPin },
  { n: 3, label: 'Summary', Icon: ShoppingBag },
  { n: 4, label: 'Payment', Icon: CreditCard },
]

const PAYMENTS: { id: PaymentMethod; title: string; text: string; Icon: typeof Banknote }[] = [
  { id: 'cod', title: 'Cash on Delivery', text: 'Pay in cash or UPI when your order arrives.', Icon: Banknote },
  { id: 'upi', title: 'UPI', text: 'Our team shares a UPI payment request on WhatsApp after confirming stock.', Icon: Smartphone },
  { id: 'online', title: 'Online payment gateway', text: 'Cards / net banking via a secure payment link shared after confirmation.', Icon: CreditCard },
]

function StepCard({ n, current, title, summary, onEdit, children }: { n: Step; current: Step; title: string; summary?: ReactNode; onEdit: () => void; children: ReactNode }) {
  const done = current > n
  const active = current === n
  return (
    <section className={cn('border bg-paper transition-colors', active ? 'border-ink' : 'border-line')}>
      <header className="flex items-center gap-3 px-5 py-4">
        <span className={cn('flex size-7 shrink-0 items-center justify-center text-xs font-bold', done ? 'bg-success text-paper' : active ? 'bg-ink text-paper' : 'bg-mist text-muted')}>{done ? <Check className="size-4" /> : n}</span>
        <h2 className={cn('flex-1 text-sm font-bold tracking-[0.14em] uppercase', !active && !done && 'text-muted')}>{title}</h2>
        {done && <button onClick={onEdit} className="inline-flex items-center gap-1 text-xs font-semibold text-gold-dark hover:underline"><Pencil className="size-3" /> Edit</button>}
      </header>
      {done && summary && <div className="-mt-1 px-5 pb-4 pl-15 text-sm text-ink/80">{summary}</div>}
      {active && <div className="animate-fade-in border-t border-line p-5">{children}</div>}
    </section>
  )
}

export default function Checkout() {
  const { items, breakdown, coupon } = useCart()
  const user = useCurrentUser()
  const wa = useWhatsAppSettings()
  const navigate = useNavigate()
  const toast = useToast()
  const draft = read<{ customer?: CustomerDetails; address?: Address; payment?: PaymentMethod; consent?: boolean }>(DRAFT_KEY, {})

  const [step, setStep] = useState<Step>(1)
  const [customer, setCustomer] = useState<CustomerDetails>(draft.customer ?? { name: user?.name ?? '', mobile: user?.mobile ?? '', email: user?.email ?? '' })
  const [address, setAddress] = useState<Address>(draft.address ?? user?.addresses[0] ?? EMPTY_ADDRESS)
  const [payment, setPayment] = useState<PaymentMethod>(draft.payment ?? 'cod')
  const [consent, setConsent] = useState(draft.consent ?? true)
  const [saveAddr, setSaveAddr] = useState(!!user && !user.addresses.length)
  const [cErr, setCErr] = useState<Errors<CustomerDetails>>({})
  const [aErr, setAErr] = useState<Errors<Address>>({})
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    write(DRAFT_KEY, { customer, address, payment, consent })
  }, [customer, address, payment, consent])

  if (!items.length && !submitting) {
    return <EmptyState icon={<ShoppingBag className="size-9" />} title="Nothing to check out" text="Your bag is empty. Add a few styles first." action={<Link to="/shop/men" className="btn-primary">Shop now</Link>} />
  }

  const stockProblem = items.find((i) => i.available < i.quantity)
  const setC = (k: keyof CustomerDetails, v: string) => { setCustomer((c) => ({ ...c, [k]: v })); setCErr((e) => ({ ...e, [k]: undefined })) }
  const setA = (k: keyof Address, v: string) => { setAddress((a) => ({ ...a, [k]: v })); setAErr((e) => ({ ...e, [k]: undefined })) }

  const next1 = () => { const e = validateCustomer(customer); setCErr(e); if (!hasErrors(e)) setStep(2) }
  const next2 = () => { const e = validateAddress(address); setAErr(e); if (!hasErrors(e)) setStep(3) }
  const next3 = () => {
    if (stockProblem) return setFormError(`Only ${stockProblem.available} of ${stockProblem.product.name} (${stockProblem.size}) left. Update your bag to continue.`)
    setFormError('')
    setStep(4)
  }

  const placeOrder = () => {
    setFormError('')
    // 1–4: validate customer, address, cart items, sizes & colours (createOrder re-validates against live stock).
    const ce = validateCustomer(customer)
    if (hasErrors(ce)) { setCErr(ce); setStep(1); return }
    const ae = validateAddress(address)
    if (hasErrors(ae)) { setAErr(ae); setStep(2); return }
    setSubmitting(true)
    try {
      // 5–8: calculate total, generate ID, save order, status = Awaiting WhatsApp Confirmation.
      const order = createOrder({ customer, address, cart: items, couponCode: coupon, paymentMethod: payment, whatsappConsent: consent, userId: user?.id })
      logOrderRequest(order)
      if (user && saveAddr) saveAddress(user.id, { ...address, label: 'Home' })
      // 9–10: build the message and open WhatsApp synchronously (inside the click) so pop-up blockers allow it.
      const url = orderWhatsAppLink(order)
      const win = window.open(url, '_blank')
      if (win) win.opener = null
      // Order is safely saved, so the cart can be cleared now.
      clearCart()
      write(DRAFT_KEY, {})
      navigate(`/order/${order.id}/placed`, { replace: true, state: { popupBlocked: !win } })
    } catch (e) {
      setSubmitting(false)
      if (e instanceof OrderValidationError) {
        setStep(e.step)
        setFormError(e.message)
      } else {
        setFormError(e instanceof Error ? e.message : 'Something went wrong while saving your order. Please try again.')
      }
      toast.show('Order not placed. Please review the highlighted step.', 'error')
    }
  }

  return (
    <div className="bg-mist">
      <div className="container-x py-6 md:py-10">
        <Link to="/cart" className="mb-4 inline-flex items-center gap-2 text-xs font-bold tracking-[0.16em] uppercase hover:text-gold-dark"><ArrowLeft className="size-4" /> Back to bag</Link>
        <h1 className="h-display text-4xl md:text-5xl">Checkout</h1>

        <ol className="my-6 grid grid-cols-4 gap-1" aria-label="Checkout progress">
          {STEPS.map(({ n, label, Icon }) => (
            <li key={n} className="flex flex-col items-center gap-1.5">
              <span className={cn('h-1 w-full transition-colors', step >= n ? 'bg-gold' : 'bg-line')} />
              <span className={cn('flex items-center gap-1.5 text-[10px] font-bold tracking-[0.14em] uppercase sm:text-[11px]', step >= n ? 'text-ink' : 'text-muted')}><Icon className="hidden size-3.5 sm:block" />{label}</span>
            </li>
          ))}
        </ol>

        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="space-y-3">
            {formError && <p className="border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">{formError}</p>}

            <StepCard n={1} current={step} title="Customer details" onEdit={() => setStep(1)} summary={<>{customer.name} · {formatMobile(customer.mobile)}{customer.email && ` · ${customer.email}`}</>}>
              {!user && <p className="mb-4 text-sm text-muted">Have an account? <Link to="/login?next=/checkout" className="font-semibold text-ink underline">Log in</Link> for faster checkout. Or continue as a guest.</p>}
              <form noValidate onSubmit={(e) => { e.preventDefault(); next1() }} className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name *" error={cErr.name} className="sm:col-span-2"><input autoComplete="name" value={customer.name} onChange={(e) => setC('name', e.target.value)} className={cn('input', cErr.name && 'input-error')} /></Field>
                <Field label="Mobile number *" error={cErr.mobile} hint="Used for WhatsApp order updates">
                  <div className="flex"><span className="flex items-center border border-r-0 border-line bg-mist px-3 text-sm text-muted">+91</span><input inputMode="numeric" autoComplete="tel-national" maxLength={10} value={customer.mobile} onChange={(e) => setC('mobile', e.target.value.replace(/\D/g, '').slice(0, 10))} className={cn('input', cErr.mobile && 'input-error')} /></div>
                </Field>
                <Field label="Email (optional)" error={cErr.email}><input type="email" autoComplete="email" value={customer.email ?? ''} onChange={(e) => setC('email', e.target.value)} className={cn('input', cErr.email && 'input-error')} /></Field>
                <button className="btn-primary sm:col-span-2 sm:justify-self-start">Continue to address</button>
              </form>
            </StepCard>

            <StepCard n={2} current={step} title="Delivery address" onEdit={() => setStep(2)} summary={<>{address.line1}, {address.area}, {address.city}, {address.state} – {address.pincode}</>}>
              {user && user.addresses.length > 0 && (
                <div className="mb-5 grid gap-2 sm:grid-cols-2">
                  {user.addresses.map((a) => (
                    <button key={a.id} type="button" onClick={() => { setAddress(a); setAErr({}) }} className={cn('border p-3 text-left text-sm', address.id === a.id ? 'border-ink bg-mist' : 'border-line hover:border-ink')}>
                      <span className="text-[10px] font-bold tracking-widest uppercase">{a.label ?? 'Saved'}</span>
                      <span className="mt-1 block text-ink/80">{a.line1}, {a.area}, {a.city} – {a.pincode}</span>
                    </button>
                  ))}
                  <button type="button" onClick={() => setAddress(EMPTY_ADDRESS)} className="border border-dashed border-line p-3 text-sm font-semibold text-muted hover:border-ink">+ New address</button>
                </div>
              )}
              <form noValidate onSubmit={(e) => { e.preventDefault(); next2() }} className="grid gap-4 sm:grid-cols-2">
                <Field label="House no. / Street *" error={aErr.line1} className="sm:col-span-2"><input autoComplete="address-line1" value={address.line1} onChange={(e) => setA('line1', e.target.value)} className={cn('input', aErr.line1 && 'input-error')} /></Field>
                <Field label="Area / Locality *" error={aErr.area}><input autoComplete="address-line2" value={address.area} onChange={(e) => setA('area', e.target.value)} className={cn('input', aErr.area && 'input-error')} /></Field>
                <Field label="City *" error={aErr.city}><input autoComplete="address-level2" value={address.city} onChange={(e) => setA('city', e.target.value)} className={cn('input', aErr.city && 'input-error')} /></Field>
                <Field label="State *" error={aErr.state}>
                  <select value={address.state} onChange={(e) => setA('state', e.target.value)} className={cn('input', aErr.state && 'input-error')}>
                    <option value="">Select state</option>
                    {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </Field>
                <Field label="Pincode *" error={aErr.pincode}><input inputMode="numeric" autoComplete="postal-code" maxLength={6} value={address.pincode} onChange={(e) => setA('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))} className={cn('input', aErr.pincode && 'input-error')} /></Field>
                <Field label="Delivery instructions (optional)" className="sm:col-span-2"><textarea rows={2} maxLength={200} value={address.instructions ?? ''} onChange={(e) => setA('instructions', e.target.value)} placeholder="Landmark, preferred time, etc." className="input" /></Field>
                {user && <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={saveAddr} onChange={(e) => setSaveAddr(e.target.checked)} className="size-4 accent-ink" /> Save this address to my account</label>}
                <button className="btn-primary sm:col-span-2 sm:justify-self-start">Continue to summary</button>
              </form>
            </StepCard>

            <StepCard n={3} current={step} title="Order summary" onEdit={() => setStep(3)} summary={<>{breakdown.itemCount} items · {formatINR(breakdown.total)}</>}>
              <ul className="divide-y divide-line">
                {items.map((i) => (
                  <li key={i.key} className="flex gap-3 py-3 first:pt-0">
                    <ProductImage src={i.product.images[0]} alt={i.product.name} width={140} className="aspect-[3/4] w-16 shrink-0" />
                    <div className="flex-1 text-sm">
                      <p className="font-semibold">{i.product.name}</p>
                      <p className="text-xs text-muted">Size: <b className="text-ink">{i.size}</b> · Colour: <b className="text-ink">{i.colour}</b> · Qty: <b className="text-ink">{i.quantity}</b></p>
                      {i.available < i.quantity && <p className="text-xs text-danger">Only {i.available} in stock</p>}
                    </div>
                    <p className="text-sm font-semibold">{formatINR(i.product.price * i.quantity)}</p>
                  </li>
                ))}
              </ul>
              <OrderSummary b={breakdown} compact className="mt-3 border-t border-line pt-3 lg:hidden" />
              <div className="mt-4 flex flex-wrap gap-3">
                <button onClick={next3} className="btn-primary">Continue to payment</button>
                <Link to="/cart" className="btn-outline">Edit bag</Link>
              </div>
            </StepCard>

            <StepCard n={4} current={step} title="Payment method" onEdit={() => setStep(4)}>
              <div className="grid gap-3" role="radiogroup" aria-label="Payment method">
                {PAYMENTS.map(({ id, title, text, Icon }) => (
                  <label key={id} className={cn('flex cursor-pointer items-start gap-4 border p-4 transition-colors', payment === id ? 'border-ink bg-mist' : 'border-line hover:border-ink')}>
                    <input type="radio" name="payment" checked={payment === id} onChange={() => setPayment(id)} className="mt-1 size-4 accent-ink" />
                    <Icon className="mt-0.5 size-5 shrink-0 text-gold-dark" />
                    <span><span className="block text-sm font-semibold">{title}</span><span className="text-xs text-muted">{text}</span></span>
                  </label>
                ))}
              </div>
              <DemoNotice className="mt-4">No payment is collected on this website and no card details are requested. Payment is arranged with F2 MENS after they confirm your order on WhatsApp. A live payment gateway (e.g. Razorpay) can be connected later.</DemoNotice>

              <label className="mt-5 flex items-start gap-2.5 text-sm">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 accent-ink" />
                <span>Send me order confirmation and delivery updates on WhatsApp at <b>{customer.mobile ? formatMobile(customer.mobile) : 'my mobile number'}</b>. <span className="text-muted">You can opt out anytime by replying STOP.</span></span>
              </label>

              <div className="mt-6 border-t border-line pt-6">
                <div className="mb-4 flex items-baseline justify-between"><span className="text-sm text-muted">Amount payable ({PAYMENT_LABELS[payment]})</span><span className="text-2xl font-bold">{formatINR(breakdown.total)}</span></div>
                <button onClick={placeOrder} disabled={submitting} className="btn-whatsapp w-full py-5 text-sm tracking-[0.12em] shadow-lg shadow-whatsapp/20">
                  <WhatsAppIcon className="size-5" /> {submitting ? 'Saving your order…' : 'Confirm order on WhatsApp'}
                </button>
                <p className="mt-3 text-center text-xs leading-relaxed text-muted">
                  We’ll save your order and open WhatsApp with your order details pre-filled{wa.businessNumber ? <> for <b className="text-ink">F2 MENS ({formatMobile(wa.businessNumber)})</b></> : ''}. Review the message and tap <b>Send</b>. Your order is confirmed once F2 MENS replies.
                </p>
                {!wa.businessNumber && <p className="mt-2 text-center text-xs text-orange-700">The store’s WhatsApp number isn’t set yet, so WhatsApp will ask you to choose a chat.</p>}
              </div>
            </StepCard>
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-32 border border-line bg-paper p-5">
              <OrderSummary b={breakdown} />
              <p className="mt-4 flex items-center gap-2 text-xs text-muted"><Lock className="size-3.5" /> Your details are only shared with F2 MENS to fulfil this order.</p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
