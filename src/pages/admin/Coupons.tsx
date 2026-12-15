import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Panel } from '../../components/admin/StatusBadge'
import { Field, Modal } from '../../components/ui/Primitives'
import { useToast } from '../../context/ToastContext'
import { useCoupons, useOrders } from '../../hooks/useStore'
import { AdminPageHeader } from '../../layouts/AdminLayout'
import { deleteCoupon, isExpired, saveCoupon } from '../../services/coupon.service'
import type { Coupon } from '../../types'
import { cn, formatDate, formatINR } from '../../utils/format'

const toLocalDate = (iso: string) => iso.slice(0, 10)

export default function Coupons() {
  const coupons = useCoupons()
  const orders = useOrders()
  const toast = useToast()
  const [edit, setEdit] = useState<{ c: Coupon; original?: string } | null>(null)
  const [del, setDel] = useState<Coupon | null>(null)
  const [err, setErr] = useState('')
  const uses = (code: string) => orders.filter((o) => o.pricing.couponCode === code).length

  const blank: Coupon = { code: '', description: '', percent: 10, minPurchase: 999, maxDiscount: 500, expiresAt: new Date(Date.now() + 30 * 86_400_000).toISOString(), active: true }
  const set = <K extends keyof Coupon>(k: K, v: Coupon[K]) => { setEdit((e) => e && { ...e, c: { ...e.c, [k]: v } }); setErr('') }

  return (
    <>
      <AdminPageHeader title="Coupons" subtitle="Discount codes customers can apply in the bag" actions={<button onClick={() => setEdit({ c: blank })} className="btn-primary px-4 py-2.5 text-[11px]"><Plus className="size-4" /> Create coupon</button>} />
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-mist text-left text-[10px] tracking-[0.14em] text-muted uppercase"><tr><th className="px-4 py-3">Code</th><th className="px-3">Discount</th><th className="px-3">Min. purchase</th><th className="px-3">Expires</th><th className="px-3">Used</th><th className="px-3">Status</th><th className="px-4" /></tr></thead>
            <tbody className="divide-y divide-line">
              {coupons.map((c) => {
                const expired = isExpired(c)
                return (
                  <tr key={c.code} className="hover:bg-mist/50">
                    <td className="px-4 py-3"><span className="border border-dashed border-gold px-2 py-1 font-mono text-xs font-bold">{c.code}</span><p className="mt-1.5 text-[11px] text-muted">{c.description}</p></td>
                    <td className="px-3 font-semibold">{c.percent}%{c.maxDiscount ? <span className="block text-[11px] font-normal text-muted">up to {formatINR(c.maxDiscount)}</span> : null}</td>
                    <td className="px-3">{formatINR(c.minPurchase)}</td>
                    <td className={cn('px-3 text-xs', expired && 'text-danger')}>{formatDate(c.expiresAt)}</td>
                    <td className="px-3">{uses(c.code)}</td>
                    <td className="px-3"><span className={cn('border px-2 py-0.5 text-[10px] font-bold uppercase', expired ? 'border-red-200 bg-red-50 text-red-700' : c.active ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-line text-muted')}>{expired ? 'Expired' : c.active ? 'Active' : 'Paused'}</span></td>
                    <td className="px-4 text-right"><div className="inline-flex gap-1">
                      <button onClick={() => setEdit({ c, original: c.code })} className="p-2 hover:text-gold-dark" aria-label={`Edit ${c.code}`}><Pencil className="size-4" /></button>
                      <button onClick={() => setDel(c)} className="p-2 hover:text-danger" aria-label={`Delete ${c.code}`}><Trash2 className="size-4" /></button>
                    </div></td>
                  </tr>
                )
              })}
              {!coupons.length && <tr><td colSpan={7} className="px-4 py-10 text-center text-muted">No coupons yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.original ? `Edit ${edit.original}` : 'Create coupon'}>
        {edit && (
          <form noValidate className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => {
            e.preventDefault()
            const c = edit.c
            if (!/^[A-Z0-9]{3,20}$/.test(c.code.trim().toUpperCase())) return setErr('Code must be 3–20 letters/numbers')
            if (!(c.percent > 0 && c.percent <= 90)) return setErr('Discount must be between 1% and 90%')
            if (c.minPurchase < 0) return setErr('Minimum purchase cannot be negative')
            try { saveCoupon(c, edit.original); toast.show('Coupon saved'); setEdit(null) } catch (ex) { setErr((ex as Error).message) }
          }}>
            <Field label="Code" className="sm:col-span-2"><input value={edit.c.code} onChange={(e) => set('code', e.target.value.toUpperCase().replace(/\s/g, ''))} className="input font-mono uppercase" placeholder="e.g. DIWALI20" /></Field>
            <Field label="Description" className="sm:col-span-2"><input value={edit.c.description} onChange={(e) => set('description', e.target.value)} className="input" placeholder="Shown to customers" /></Field>
            <Field label="Discount %"><input type="number" min={1} max={90} value={edit.c.percent} onChange={(e) => set('percent', Number(e.target.value))} className="input" /></Field>
            <Field label="Max discount (₹, optional)"><input type="number" min={0} value={edit.c.maxDiscount ?? ''} onChange={(e) => set('maxDiscount', e.target.value ? Number(e.target.value) : undefined)} className="input" /></Field>
            <Field label="Minimum purchase (₹)"><input type="number" min={0} value={edit.c.minPurchase} onChange={(e) => set('minPurchase', Number(e.target.value))} className="input" /></Field>
            <Field label="Expiry date"><input type="date" value={toLocalDate(edit.c.expiresAt)} onChange={(e) => set('expiresAt', new Date(`${e.target.value}T23:59:59+05:30`).toISOString())} className="input" /></Field>
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={edit.c.active} onChange={(e) => set('active', e.target.checked)} className="size-4 accent-ink" /> Active</label>
            {err && <p className="text-sm text-danger sm:col-span-2">{err}</p>}
            <button className="btn-primary sm:col-span-2">Save coupon</button>
          </form>
        )}
      </Modal>
      <Modal open={!!del} onClose={() => setDel(null)} title="Delete coupon?">
        <p className="text-sm text-muted">Customers will no longer be able to use <b className="font-mono">{del?.code}</b>.</p>
        <div className="mt-6 flex gap-3"><button onClick={() => setDel(null)} className="btn-outline flex-1">Cancel</button><button onClick={() => { deleteCoupon(del!.code); toast.show('Coupon deleted'); setDel(null) }} className="btn flex-1 bg-danger text-paper">Delete</button></div>
      </Modal>
    </>
  )
}
