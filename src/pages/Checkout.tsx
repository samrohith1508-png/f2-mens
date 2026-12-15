import { ArrowLeft, Banknote, Check, CreditCard, Lock, MapPin, Plus, ShoppingBag, Smartphone, User } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { OrderSummary } from '../components/product/OrderSummary'
import { WhatsAppIcon } from '../components/ui/Icons'
import { DemoNotice, EmptyState, Field, Modal } from '../components/ui/Primitives'
import { ProductImage } from '../components/ui/ProductImage'
import { useToast } from '../context/ToastContext'
import { useCart, useCurrentUser, useStoreSettings, useWhatsAppSettings } from '../hooks/useStore'
import { UpiQrPanel } from '../components/product/UpiQrPanel'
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
  { id: 'upi', title: 'UPI', text: 'Scan a QR with GPay, PhonePe or Paytm and pay now.', Icon: Smartphone },
  { id: 'online', title: 'Online payment gateway', text: 'Cards / net banking via a secure payment link shared after confirmation.', Icon: CreditCard },
]

function StepCard({ n, current, title, activeTitle, summary, onEdit, children }: { n: Step; current: Step; title: string; activeTitle?: string; summary?: ReactNode; onEdit: () => void; children: ReactNode }) {
  const done = current > n
  const active = current === n
  return (
    <section className={cn('border-b border-line py-5 last:border-b-0', active && 'py-6')}>
      <header className="flex items-start gap-4">
        <span className={cn('w-6 shrink-0 text-lg font-bold', done ? 'text-success' : active ? 'text-gold-dark' : 'text-muted')}>{done ? <Check className="mt-1 size-5" /> : n}</span>
        <div className="min-w-0 flex-1 sm:flex sm:gap-6">
          <h2 className={cn('shrink-0 font-bold', active ? 'text-xl text-gold-dark' : 'text-lg sm:w-48', !active && !done && 'text-muted')}>{active ? activeTitle ?? title : title}</h2>
          {done && summary && <div className="mt-1 flex-1 text-sm leading-relaxed text-ink/85 sm:mt-0.5">{summary}</div>}
        </div>
        {done && <button onClick={onEdit} className="text-sm font-medium text-gold-dark hover:underline">Change</button>}
      </header>
      {active && <div className="mt-4 animate-fade-in sm:pl-10">{children}</div>}
    </section>
  )
}

const PIN_STATES: [RegExp, string][] = [
  [/^(60|61|62|63|64)/, 'Tamil Nadu'], [/^(67|68|69)/, 'Kerala'], [/^(56|57|58|59)/, 'Karnataka'],
  [/^(50)/, 'Telangana'], [/^(51|52|53)/, 'Andhra Pradesh'], [/^(40|41|42|43|44)/, 'Maharashtra'], [/^(11)/, 'Delhi'], [/^(605)/, 'Puducherry'],
]
const stateFromPin = (pin: string) => (pin.length >= 3 ? PIN_STATES.find(([re]) => re.test(pin))?.[1] : undefined)

function AddressForm({ address, errors, onChange, onSubmit, submitLabel, extra }: { address: Address; errors: Errors<Address>; onChange: (k: keyof Address, v: string) => void; onSubmit: () => void; submitLabel: string; extra?: ReactNode }) {
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); onSubmit() }} className="grid max-w-xl gap-4">
      <div className="flex items-center gap-3 rounded-lg border border-gold/40 bg-gold-soft/50 px-4 py-3 text-sm">
        <MapPin className="size-5 shrink-0 text-gold-dark" />
        <span><b>Save time.</b> Enter your pincode first and we’ll fill in the state for you.</span>
      </div>
      <Field label="Country/Region"><select className="input" disabled value="India"><option>India</option></select></Field>
      <Field label="Pincode *" error={errors.pincode} hint="6 digits [0-9] PIN code">
        <input inputMode="numeric" autoComplete="postal-code" maxLength={6} placeholder="6 digits [0-9] PIN code" value={address.pincode}
          onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 6); onChange('pincode', v); const st = stateFromPin(v); if (st) onChange('state', st) }}
          className={cn('input', errors.pincode && 'input-error')} />
      </Field>
      <Field label="Flat, House no., Building, Apartment *" error={errors.line1}><input autoComplete="address-line1" value={address.line1} onChange={(e) => onChange('line1', e.target.value)} className={cn('input', errors.line1 && 'input-error')} /></Field>
      <Field label="Area, Street, Sector, Village *" error={errors.area}><input autoComplete="address-line2" value={address.area} onChange={(e) => onChange('area', e.target.value)} className={cn('input', errors.area && 'input-error')} /></Field>
      <Field label="Landmark / delivery instructions (optional)"><input maxLength={200} value={address.instructions ?? ''} onChange={(e) => onChange('instructions', e.target.value)} placeholder="E.g. near bus stand, call before delivery" className="input" /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Town/City *" error={errors.city}><input autoComplete="address-level2" value={address.city} onChange={(e) => onChange('city', e.target.value)} className={cn('input', errors.city && 'input-error')} /></Field>
        <Field label="State *" error={errors.state}>
          <select value={address.state} onChange={(e) => onChange('state', e.target.value)} className={cn('input', errors.state && 'input-error')}>
            <option value="">Choose a state</option>
            {INDIAN_STATES.map((st) => <option key={st}>{st}</option>)}
          </select>
        </Field>
      </div>
      {extra}
      <button className="btn-gold justify-self-start px-8">{submitLabel}</button>
    </form>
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
  const [addrModal, setAddrModal] = useState(false)
  const [upiPaid, setUpiPaid] = useState(false)
  const [upiRef, setUpiRef] = useState('')
  const settings = useStoreSettings()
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
      const order = createOrder({ customer, address, cart: items, couponCode: coupon, paymentMethod: payment, whatsappConsent: consent, userId: user?.id, upiPaidClaim: upiPaid, upiReference: upiRef })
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

  const stepAction: Record<Step, { label: string; run: () => void }> = {
    1: { label: 'Use these details', run: next1 },
    2: { label: 'Deliver to this address', run: next2 },
    3: { label: 'Continue to payment', run: next3 },
    4: { label: 'Place order on WhatsApp', run: placeOrder },
  }

  return (
    <div className="bg-paper">
      <div className="border-b border-line bg-mist">
        <div className="container-x flex h-14 items-center justify-between">
          <Link to="/cart" className="inline-flex items-center gap-1.5 text-sm font-medium hover:text-gold-dark"><ArrowLeft className="size-4" /> Back to bag</Link>
          <h1 className="text-xl font-semibold md:text-2xl">Checkout <span className="font-normal text-muted">({breakdown.itemCount} {breakdown.itemCount === 1 ? 'item' : 'items'})</span></h1>
          <span className="hidden items-center gap-1.5 text-xs text-muted sm:flex"><Lock className="size-3.5" /> Secure ordering</span>
        </div>
      </div>
      <div className="container-x py-6 md:py-8">
        <ol className="mb-4 grid grid-cols-4 gap-1 lg:hidden" aria-label="Checkout progress">
          {STEPS.map(({ n, label }) => (
            <li key={n} className="flex flex-col gap-1">
              <span className={cn('h-1 w-full rounded-full transition-colors', step >= n ? 'bg-gold' : 'bg-line')} />
              <span className={cn('text-[11px] font-semibold', step >= n ? 'text-ink' : 'text-muted')}>{label}</span>
            </li>
          ))}
        </ol>

        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <div>
            {formError && <p className="mb-3 rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">{formError}</p>}

            <StepCard n={1} current={step} title="Contact details" activeTitle="Who is this order for?" onEdit={() => setStep(1)} summary={<>{customer.name} · {formatMobile(customer.mobile)}{customer.email && ` · ${customer.email}`}</>}>
              {!user && <p className="mb-4 text-sm text-muted">Have an account? <Link to="/login?next=/checkout" className="font-semibold text-ink underline">Log in</Link> for faster checkout. Or continue as a guest.</p>}
              <form noValidate onSubmit={(e) => { e.preventDefault(); next1() }} className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name *" error={cErr.name} className="sm:col-span-2"><input autoComplete="name" value={customer.name} onChange={(e) => setC('name', e.target.value)} className={cn('input', cErr.name && 'input-error')} /></Field>
                <Field label="Mobile number *" error={cErr.mobile} hint="Used for WhatsApp order updates">
                  <div className="flex"><span className="flex items-center rounded-l-lg border border-r-0 border-[#a6a6a6] bg-mist px-3 text-sm text-muted">+91</span><input inputMode="numeric" autoComplete="tel-national" maxLength={10} value={customer.mobile} onChange={(e) => setC('mobile', e.target.value.replace(/\D/g, '').slice(0, 10))} className={cn('input rounded-l-none', cErr.mobile && 'input-error')} /></div>
                </Field>
                <Field label="Email (optional)" error={cErr.email}><input type="email" autoComplete="email" value={customer.email ?? ''} onChange={(e) => setC('email', e.target.value)} className={cn('input', cErr.email && 'input-error')} /></Field>
                <button className="btn-gold px-8 sm:col-span-2 sm:justify-self-start">Use these details</button>
              </form>
            </StepCard>

            <StepCard n={2} current={step} title="Delivery address" activeTitle="Select a delivery address" onEdit={() => setStep(2)} summary={<><b>{customer.name}</b><br />{address.line1}, {address.area}<br />{address.city}, {address.state} {address.pincode}</>}>
              {user && user.addresses.length > 0 ? (
                <div className="rounded-xl border border-line">
                  <p className="border-b border-line px-4 py-3 text-base font-bold">Your addresses ({user.addresses.length})</p>
                  <div className="p-2" role="radiogroup" aria-label="Saved addresses">
                    {user.addresses.map((a) => (
                      <label key={a.id} className={cn('flex cursor-pointer gap-3 rounded-lg border p-3 text-sm', address.id === a.id ? 'border-gold bg-gold-soft/40' : 'border-transparent hover:bg-mist')}>
                        <input type="radio" name="saved-address" checked={address.id === a.id} onChange={() => { setAddress(a); setAErr({}) }} className="mt-1 size-4 accent-gold-dark" />
                        <span>
                          <b>{customer.name || user.name}</b> <span className="text-ink/85">{a.line1}, {a.area}, {a.city}, {a.state}, {a.pincode}, India</span>
                          <span className="block text-ink/85">Phone number: {formatMobile(customer.mobile || user.mobile)}</span>
                          <span className="mt-0.5 block text-[13px] text-gold-dark"><button type="button" className="hover:underline" onClick={() => { setAddress(a); setAddrModal(true) }}>Edit address</button> | <button type="button" className="hover:underline" onClick={() => { setAddress(a); setAddrModal(true) }}>Add delivery instructions</button></span>
                        </span>
                      </label>
                    ))}
                    <button type="button" onClick={() => { setAddress(EMPTY_ADDRESS); setAErr({}); setAddrModal(true) }} className="flex w-full items-center gap-2 rounded-lg p-3 text-left text-sm font-medium text-gold-dark hover:bg-mist"><Plus className="size-4" /> Add a new delivery address</button>
                  </div>
                  <div className="border-t border-line bg-mist/60 px-4 py-3">
                    <button onClick={next2} className="btn-gold px-8">Deliver to this address</button>
                  </div>
                </div>
              ) : (
                <AddressForm address={address} errors={aErr} onChange={setA} onSubmit={next2} submitLabel="Deliver to this address"
                  extra={user && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={saveAddr} onChange={(e) => setSaveAddr(e.target.checked)} className="size-4 accent-gold-dark" /> Save this address to my account</label>} />
              )}
              <Modal open={addrModal} onClose={() => setAddrModal(false)} title="Enter a delivery address">
                <AddressForm address={address} errors={aErr} onChange={setA} submitLabel="Use this address"
                  onSubmit={() => { const e = validateAddress(address); setAErr(e); if (hasErrors(e)) return; if (user && !address.id) { saveAddress(user.id, { ...address, label: 'Home' }) } setAddrModal(false); setStep(3) }} />
              </Modal>
            </StepCard>

            <StepCard n={3} current={step} title="Review items" activeTitle="Review items and delivery" onEdit={() => setStep(3)} summary={<>{breakdown.itemCount} items · {formatINR(breakdown.total)}</>}>
              <ul className="divide-y divide-line">
                {items.map((i) => (
                  <li key={i.key} className="flex gap-3 py-3 first:pt-0">
                    <ProductImage src={i.product.images[0]} alt={i.product.name} width={140} className="aspect-[3/4] w-16 shrink-0 rounded-md" />
                    <div className="flex-1 text-sm">
                      <p className="font-semibold">{i.product.name}</p>
                      <p className="text-xs font-semibold text-success">Arriving in 2–7 days · Cash on Delivery available</p>
                      <p className="text-xs text-muted">Size: <b className="text-ink">{i.size}</b> · Colour: <b className="text-ink">{i.colour}</b> · Qty: <b className="text-ink">{i.quantity}</b></p>
                      {i.available < i.quantity && <p className="text-xs text-danger">Only {i.available} in stock</p>}
                    </div>
                    <p className="text-sm font-semibold">{formatINR(i.product.price * i.quantity)}</p>
                  </li>
                ))}
              </ul>
              <OrderSummary b={breakdown} compact className="mt-3 border-t border-line pt-3 lg:hidden" />
              <div className="mt-4 flex flex-wrap gap-3">
                <button onClick={next3} className="btn-gold px-8">Continue to payment</button>
                <Link to="/cart" className="btn-outline">Edit bag</Link>
              </div>
            </StepCard>

            <StepCard n={4} current={step} title="Payment method" activeTitle="Select a payment method" onEdit={() => setStep(4)}>
              <div className="grid gap-3" role="radiogroup" aria-label="Payment method">
                {PAYMENTS.map(({ id, title, text, Icon }) => (
                  <label key={id} className={cn('flex cursor-pointer items-start gap-4 rounded-lg border p-4 transition-colors', payment === id ? 'border-gold bg-gold-soft/40' : 'border-line hover:bg-mist')}>
                    <input type="radio" name="payment" checked={payment === id} onChange={() => setPayment(id)} className="mt-1 size-4 accent-gold-dark" />
                    <Icon className="mt-0.5 size-5 shrink-0 text-gold-dark" />
                    <span><span className="block text-sm font-semibold">{title}</span><span className="text-xs text-muted">{text}</span></span>
                  </label>
                ))}
              </div>
              {payment === 'upi' && <UpiQrPanel amount={breakdown.total} upiId={settings.upiId} upiName={settings.upiName || settings.storeName} paid={upiPaid} onPaid={setUpiPaid} reference={upiRef} onReference={setUpiRef} />}
              <DemoNotice className="mt-4">No card details are requested and this website never takes money itself. UPI payments go straight from your UPI app to F2 MENS, and F2 MENS confirms them on WhatsApp. A payment gateway (e.g. Razorpay) can be connected later.</DemoNotice>

              <label className="mt-5 flex items-start gap-2.5 text-sm">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 accent-gold-dark" />
                <span>Send me order confirmation and delivery updates on WhatsApp at <b>{customer.mobile ? formatMobile(customer.mobile) : 'my mobile number'}</b>. <span className="text-muted">You can opt out anytime by replying STOP.</span></span>
              </label>

              <div className="mt-6 border-t border-line pt-6">
                <div className="mb-4 flex items-baseline justify-between"><span className="text-sm text-muted">Amount payable ({PAYMENT_LABELS[payment]})</span><span className="text-2xl font-bold">{formatINR(breakdown.total)}</span></div>
                <button onClick={placeOrder} disabled={submitting} className="btn-whatsapp w-full py-4 text-base shadow-lg shadow-whatsapp/20">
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
            <div className="sticky top-32 rounded-xl border border-line bg-paper p-5 shadow-[0_2px_10px_rgba(0,0,0,0.04)]">
              <button onClick={stepAction[step].run} disabled={submitting} aria-label={`${stepAction[step].label} (order panel)`} className={cn('w-full', step === 4 ? 'btn-whatsapp' : 'btn-gold')}>
                {step === 4 && <WhatsAppIcon className="size-4" />}{stepAction[step].label}
              </button>
              <p className="mt-2 border-b border-line pb-4 text-center text-xs text-muted">{step === 4 ? 'Your order is saved first, then WhatsApp opens with the details.' : 'You can review your order before it is placed.'}</p>
              <div className="mt-4"><OrderSummary b={breakdown} /></div>
              <p className="mt-4 flex items-center gap-2 text-xs text-muted"><Lock className="size-3.5" /> Your details are only shared with F2 MENS to fulfil this order.</p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
