import { isValidUpiId } from '../../services/payment'
import { useState } from 'react'
import { Panel } from '../../components/admin/StatusBadge'
import { DemoNotice, Field, Modal } from '../../components/ui/Primitives'
import { useToast } from '../../context/ToastContext'
import { useStoreSettings } from '../../hooks/useStore'
import { AdminPageHeader } from '../../layouts/AdminLayout'
import { saveStoreSettings } from '../../services/settings.service'
import { resetAllDemoData } from '../../services/storage'
import type { StoreSettings as S } from '../../types'
import { isValidEmail, isValidPincode } from '../../utils/validation'

export default function StoreSettings() {
  const current = useStoreSettings()
  const [s, setS] = useState<S>(current)
  const [err, setErr] = useState('')
  const [reset, setReset] = useState(false)
  const toast = useToast()
  const set = <K extends keyof S>(k: K, v: S[K]) => { setS((x) => ({ ...x, [k]: v })); setErr('') }
  const url = (v: string) => !v || /^https:\/\//.test(v)

  return (
    <div className="max-w-4xl">
      <AdminPageHeader title="Store settings" subtitle="Business details shown across the website" />
      <DemoNotice className="mb-6">Only the WhatsApp number was provided so far. Fill in the store’s real phone, email, street address and social links here. Empty fields show “to be added by store” on the website.</DemoNotice>
      <form noValidate className="space-y-6" onSubmit={(e) => {
        e.preventDefault()
        if (s.email && !isValidEmail(s.email)) return setErr('Enter a valid email')
        if (s.pincode && !isValidPincode(s.pincode)) return setErr('Enter a valid 6-digit pincode')
        if (![s.mapsUrl, s.instagramUrl, s.facebookUrl, s.youtubeUrl].every(url)) return setErr('Links must start with https://')
        if (s.freeDeliveryThreshold < 0 || s.deliveryCharge < 0) return setErr('Delivery values cannot be negative')
        saveStoreSettings(s)
        toast.show('Settings saved')
      }}>
        <Panel title="Business information"><div className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="Store name"><input value={s.storeName} onChange={(e) => set('storeName', e.target.value)} className="input" /></Field>
          <Field label="Tagline"><input value={s.tagline} onChange={(e) => set('tagline', e.target.value)} className="input" /></Field>
          <Field label="Phone (calls)"><input value={s.phone} onChange={(e) => set('phone', e.target.value)} placeholder="To be added" className="input" /></Field>
          <Field label="Email"><input type="email" value={s.email} onChange={(e) => set('email', e.target.value)} placeholder="To be added" className="input" /></Field>
          <Field label="Street address" className="sm:col-span-2"><input value={s.addressLine} onChange={(e) => set('addressLine', e.target.value)} placeholder="Door no., street, landmark" className="input" /></Field>
          <Field label="City"><input value={s.city} onChange={(e) => set('city', e.target.value)} className="input" /></Field>
          <Field label="State"><input value={s.state} onChange={(e) => set('state', e.target.value)} className="input" /></Field>
          <Field label="Pincode"><input value={s.pincode} onChange={(e) => set('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))} className="input" /></Field>
          <Field label="Store hours"><input value={s.hours} onChange={(e) => set('hours', e.target.value)} className="input" /></Field>
          <Field label="Google Maps link" className="sm:col-span-2"><input value={s.mapsUrl} onChange={(e) => set('mapsUrl', e.target.value)} placeholder="https://maps.app.goo.gl/…" className="input" /></Field>
        </div></Panel>
        <Panel title="Payments (UPI QR)"><div className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="Store UPI ID" hint={s.upiId && !isValidUpiId(s.upiId) ? 'This doesn’t look like a UPI ID (name@bank).' : 'Shown as a QR at checkout. Leave empty to show a demo QR.'}><input value={s.upiId} onChange={(e) => set('upiId', e.target.value.trim())} placeholder="yourname@okaxis" className="input" /></Field>
          <Field label="Name shown in UPI app"><input value={s.upiName} onChange={(e) => set('upiName', e.target.value)} className="input" /></Field>
          <p className="text-xs text-muted sm:col-span-2">Customers scan the QR, pay in their UPI app and tick “I have paid”. The order then shows “Paid · verify” in Orders. Check your UPI app and mark it paid. Nothing is verified automatically.</p>
        </div></Panel>
        <Panel title="Social media"><div className="grid gap-4 p-5 sm:grid-cols-3">
          <Field label="Instagram"><input value={s.instagramUrl} onChange={(e) => set('instagramUrl', e.target.value)} placeholder="https://instagram.com/…" className="input" /></Field>
          <Field label="Facebook"><input value={s.facebookUrl} onChange={(e) => set('facebookUrl', e.target.value)} placeholder="https://facebook.com/…" className="input" /></Field>
          <Field label="YouTube"><input value={s.youtubeUrl} onChange={(e) => set('youtubeUrl', e.target.value)} placeholder="https://youtube.com/…" className="input" /></Field>
        </div></Panel>
        <Panel title="Delivery & announcement"><div className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="Free delivery above (₹)"><input type="number" min={0} value={s.freeDeliveryThreshold} onChange={(e) => set('freeDeliveryThreshold', Number(e.target.value))} className="input" /></Field>
          <Field label="Delivery charge below that (₹)"><input type="number" min={0} value={s.deliveryCharge} onChange={(e) => set('deliveryCharge', Number(e.target.value))} className="input" /></Field>
          <Field label="Announcement bar (separate messages with ·)" className="sm:col-span-2"><textarea rows={2} value={s.announcement} onChange={(e) => set('announcement', e.target.value)} className="input" /></Field>
        </div></Panel>
        {err && <p className="text-sm text-danger" role="alert">{err}</p>}
        <button className="btn-primary">Save settings</button>
      </form>

      <Panel title="Demo data" className="mt-10">
        <div className="p-5 text-sm">
          <p className="text-muted">Restore the original 47 sample products, sample orders and coupons, and clear all accounts, carts and settings stored in this browser.</p>
          <button onClick={() => setReset(true)} className="btn mt-4 border border-danger text-danger hover:bg-danger hover:text-paper">Reset all demo data</button>
        </div>
      </Panel>
      <Modal open={reset} onClose={() => setReset(false)} title="Reset demo data?">
        <p className="text-sm text-muted">Everything stored in this browser for F2 MENS will be cleared, including orders you created and admin settings. You’ll need to sign in to admin again.</p>
        <div className="mt-6 flex gap-3"><button onClick={() => setReset(false)} className="btn-outline flex-1">Cancel</button><button onClick={() => { resetAllDemoData(); window.location.href = import.meta.env.BASE_URL }} className="btn flex-1 bg-danger text-paper">Reset</button></div>
      </Modal>
    </div>
  )
}
