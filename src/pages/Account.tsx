import { Heart, LogOut, MapPin, Package, Settings, User, Trash2, Plus, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import { DemoNotice, EmptyState, Field, Modal } from '../components/ui/Primitives'
import { ProductImage } from '../components/ui/ProductImage'
import { useToast } from '../context/ToastContext'
import { useCurrentUser, useOrders, useWishlist } from '../hooks/useStore'
import { changePassword, deleteAccount, deleteAddress, logout, saveAddress, updateProfile } from '../services/auth.service'
import { STATUS_META } from '../services/order.service'
import type { Address, PublicUser } from '../types'
import { cn, formatDate, formatINR, formatMobile, initials } from '../utils/format'
import { hasErrors, INDIAN_STATES, isValidEmail, isValidMobile, validateAddress, type Errors } from '../utils/validation'

function Orders({ user }: { user: PublicUser }) {
  const orders = useOrders().filter((o) => o.userId === user.id || o.customer.mobile === user.mobile)
  if (!orders.length) return <EmptyState icon={<Package className="size-9" />} title="No orders yet" text="When you place an order it will appear here." action={<Link to="/shop/men" className="btn-primary">Start shopping</Link>} />
  return (
    <div className="space-y-4">
      {orders.map((o) => (
        <Link key={o.id} to={`/track/${o.id}`} className="block border border-line p-4 transition-colors hover:border-ink md:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><p className="font-mono text-sm font-bold">{o.id}</p><p className="text-xs text-muted">{formatDate(o.createdAt, true)}</p></div>
            <span className={cn('border px-2 py-1 text-[10px] font-bold tracking-wider uppercase', STATUS_META[o.status].tone)}>{STATUS_META[o.status].label}</span>
          </div>
          <div className="mt-4 flex items-center gap-2">
            {o.items.slice(0, 4).map((i) => <ProductImage key={i.productId + i.size} src={i.image} alt={i.name} width={120} className="aspect-[3/4] w-12" />)}
            {o.items.length > 4 && <span className="text-xs text-muted">+{o.items.length - 4}</span>}
            <div className="ml-auto text-right"><p className="text-sm font-bold">{formatINR(o.pricing.total)}</p><p className="flex items-center gap-1 text-xs font-semibold text-gold-dark">Track <ChevronRight className="size-3" /></p></div>
          </div>
        </Link>
      ))}
    </div>
  )
}

const EMPTY: Address = { line1: '', area: '', city: '', state: 'Tamil Nadu', pincode: '', label: 'Home' }

function Addresses({ user }: { user: PublicUser }) {
  const [edit, setEdit] = useState<Address | null>(null)
  const [errs, setErrs] = useState<Errors<Address>>({})
  const toast = useToast()
  const set = (k: keyof Address, v: string) => { setEdit((a) => ({ ...a!, [k]: v })); setErrs((e) => ({ ...e, [k]: undefined })) }
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        {user.addresses.map((a) => (
          <div key={a.id} className="border border-line p-4 text-sm">
            <p className="text-[10px] font-bold tracking-widest uppercase">{a.label ?? 'Address'}</p>
            <p className="mt-2 text-ink/80">{a.line1}, {a.area}<br />{a.city}, {a.state} – {a.pincode}</p>
            <div className="mt-3 flex gap-4 text-xs font-semibold">
              <button onClick={() => setEdit(a)} className="text-gold-dark hover:underline">Edit</button>
              <button onClick={() => { deleteAddress(user.id, a.id!); toast.show('Address removed') }} className="inline-flex items-center gap-1 text-danger hover:underline"><Trash2 className="size-3" /> Remove</button>
            </div>
          </div>
        ))}
        <button onClick={() => setEdit(EMPTY)} className="flex min-h-32 flex-col items-center justify-center gap-2 border border-dashed border-line text-sm font-semibold text-muted hover:border-ink hover:text-ink"><Plus className="size-5" /> Add new address</button>
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit address' : 'New address'}>
        {edit && (
          <form noValidate className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => {
            e.preventDefault()
            const er = validateAddress(edit)
            setErrs(er)
            if (hasErrors(er)) return
            saveAddress(user.id, edit)
            setEdit(null)
            toast.show('Address saved')
          }}>
            <Field label="Label"><select value={edit.label} onChange={(e) => set('label', e.target.value)} className="input"><option>Home</option><option>Work</option><option>Other</option></select></Field>
            <Field label="Pincode" error={errs.pincode}><input inputMode="numeric" maxLength={6} value={edit.pincode} onChange={(e) => set('pincode', e.target.value.replace(/\D/g, ''))} className={cn('input', errs.pincode && 'input-error')} /></Field>
            <Field label="House / Street" error={errs.line1} className="sm:col-span-2"><input value={edit.line1} onChange={(e) => set('line1', e.target.value)} className={cn('input', errs.line1 && 'input-error')} /></Field>
            <Field label="Area" error={errs.area}><input value={edit.area} onChange={(e) => set('area', e.target.value)} className={cn('input', errs.area && 'input-error')} /></Field>
            <Field label="City" error={errs.city}><input value={edit.city} onChange={(e) => set('city', e.target.value)} className={cn('input', errs.city && 'input-error')} /></Field>
            <Field label="State" error={errs.state} className="sm:col-span-2"><select value={edit.state} onChange={(e) => set('state', e.target.value)} className="input">{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</select></Field>
            <button className="btn-primary sm:col-span-2">Save address</button>
          </form>
        )}
      </Modal>
    </div>
  )
}

function Profile({ user }: { user: PublicUser }) {
  const [f, setF] = useState({ name: user.name, email: user.email, mobile: user.mobile, marketingOptIn: user.marketingOptIn })
  const [err, setErr] = useState('')
  const toast = useToast()
  return (
    <form noValidate className="grid max-w-xl gap-4 sm:grid-cols-2" onSubmit={(e) => {
      e.preventDefault()
      if (f.name.trim().length < 2) return setErr('Enter your name')
      if (!isValidEmail(f.email)) return setErr('Enter a valid email')
      if (!isValidMobile(f.mobile)) return setErr('Enter a valid mobile')
      try { updateProfile(user.id, f); setErr(''); toast.show('Profile updated') } catch (ex) { setErr((ex as Error).message) }
    }}>
      <Field label="Full name" className="sm:col-span-2"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="input" /></Field>
      <Field label="Email"><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className="input" /></Field>
      <Field label="Mobile"><input inputMode="numeric" maxLength={10} value={f.mobile} onChange={(e) => setF({ ...f, mobile: e.target.value.replace(/\D/g, '') })} className="input" /></Field>
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={f.marketingOptIn} onChange={(e) => setF({ ...f, marketingOptIn: e.target.checked })} className="size-4 accent-ink" /> Receive offers and new arrival updates</label>
      {err && <p className="text-sm text-danger sm:col-span-2">{err}</p>}
      <button className="btn-primary sm:col-span-2 sm:justify-self-start">Save changes</button>
    </form>
  )
}

function SettingsTab({ user }: { user: PublicUser }) {
  const [cur, setCur] = useState('')
  const [next, setNext] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const [confirm, setConfirm] = useState(false)
  const navigate = useNavigate()
  const toast = useToast()
  return (
    <div className="max-w-xl space-y-10">
      <form noValidate className="space-y-4" onSubmit={async (e) => {
        e.preventDefault()
        if (next.length < 8 || !/\d/.test(next)) return setMsg({ ok: false, t: 'New password needs 8+ characters including a number' })
        try { await changePassword(user.id, cur, next); setCur(''); setNext(''); setMsg({ ok: true, t: 'Password changed' }) } catch (ex) { setMsg({ ok: false, t: (ex as Error).message }) }
      }}>
        <h3 className="text-xs font-bold tracking-[0.2em] uppercase">Change password</h3>
        <Field label="Current password"><input type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} className="input" /></Field>
        <Field label="New password"><input type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} className="input" /></Field>
        {msg && <p className={cn('text-sm', msg.ok ? 'text-success' : 'text-danger')}>{msg.t}</p>}
        <button className="btn-primary">Update password</button>
      </form>
      <div className="border-t border-line pt-8">
        <h3 className="text-xs font-bold tracking-[0.2em] text-danger uppercase">Delete account</h3>
        <p className="mt-2 text-sm text-muted">Removes your account, saved addresses and preferences from this device. Past orders remain with the store for records.</p>
        <button onClick={() => setConfirm(true)} className="btn mt-4 border border-danger text-danger hover:bg-danger hover:text-paper">Delete my account</button>
      </div>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Delete account?">
        <p className="text-sm text-muted">This cannot be undone.</p>
        <div className="mt-6 flex gap-3"><button onClick={() => setConfirm(false)} className="btn-outline flex-1">Cancel</button><button onClick={() => { deleteAccount(user.id); toast.show('Account deleted'); navigate('/') }} className="btn flex-1 bg-danger text-paper">Delete</button></div>
      </Modal>
    </div>
  )
}

export default function Account() {
  const user = useCurrentUser()
  const wish = useWishlist()
  const navigate = useNavigate()
  if (!user) return <Navigate to="/login?next=/account" replace />
  const tabs = [
    { to: '/account', label: 'Orders', Icon: Package, end: true },
    { to: '/account/profile', label: 'Profile', Icon: User },
    { to: '/account/addresses', label: 'Addresses', Icon: MapPin },
    { to: '/account/settings', label: 'Settings', Icon: Settings },
  ]
  return (
    <div className="container-x py-6 md:py-10">
      <div className="mb-8 flex items-center gap-4">
        <span className="flex size-14 items-center justify-center rounded-full bg-ink font-display text-2xl text-gold">{initials(user.name)}</span>
        <div className="flex-1"><h1 className="h-display text-3xl md:text-4xl">Hello, {user.name.split(' ')[0]}</h1><p className="text-sm text-muted">{user.email} · {formatMobile(user.mobile)}</p></div>
      </div>
      <DemoNotice className="mb-6">Demo account stored in this browser. Production accounts would be secured server-side with OTP verification.</DemoNotice>
      <div className="grid gap-8 md:grid-cols-[220px_1fr]">
        <nav className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 md:mx-0 md:flex-col md:px-0">
          {tabs.map(({ to, label, Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => cn('flex shrink-0 items-center gap-3 px-4 py-3 text-sm font-semibold whitespace-nowrap transition-colors', isActive ? 'bg-ink text-paper' : 'hover:bg-mist')}><Icon className="size-4" />{label}</NavLink>
          ))}
          <Link to="/wishlist" className="flex shrink-0 items-center gap-3 px-4 py-3 text-sm font-semibold whitespace-nowrap hover:bg-mist"><Heart className="size-4" />Wishlist ({wish.length})</Link>
          <button onClick={() => { logout(); navigate('/') }} className="flex shrink-0 items-center gap-3 px-4 py-3 text-sm font-semibold whitespace-nowrap text-danger hover:bg-mist"><LogOut className="size-4" />Log out</button>
        </nav>
        <div>
          <Routes>
            <Route index element={<Orders user={user} />} />
            <Route path="profile" element={<Profile user={user} />} />
            <Route path="addresses" element={<Addresses user={user} />} />
            <Route path="settings" element={<SettingsTab user={user} />} />
            <Route path="*" element={<Navigate to="/account" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  )
}
