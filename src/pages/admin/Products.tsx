import { Pencil, Plus, Search, Trash2, Eye, EyeOff } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Panel } from '../../components/admin/StatusBadge'
import { Modal } from '../../components/ui/Primitives'
import { ProductImage } from '../../components/ui/ProductImage'
import { useToast } from '../../context/ToastContext'
import { CATEGORIES, categoryName } from '../../data/categories'
import { useProducts } from '../../hooks/useStore'
import { AdminPageHeader } from '../../layouts/AdminLayout'
import { deleteProduct, matchesQuery, productDiscount, saveProduct, totalStock } from '../../services/product.service'
import type { Product } from '../../types'
import { cn, formatINR } from '../../utils/format'

export default function Products() {
  const products = useProducts()
  const [sp, setSp] = useSearchParams()
  const [q, setQ] = useState('')
  const [del, setDel] = useState<Product | null>(null)
  const toast = useToast()
  const cat = sp.get('cat') ?? ''
  const stock = sp.get('stock') ?? ''
  const list = useMemo(() => products.filter((p) => (!q || matchesQuery(p, q)) && (!cat || p.category === cat) && (stock !== 'low' || p.sizes.some((s) => (p.stock[s] ?? 0) <= 3)) && (stock !== 'out' || totalStock(p) === 0)), [products, q, cat, stock])
  const setParam = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); setSp(n, { replace: true }) }

  return (
    <>
      <AdminPageHeader title="Products" subtitle={`${products.length} products · ${products.filter((p) => p.active).length} live`} actions={<Link to="/admin/products/new" className="btn-primary px-4 py-2.5 text-[11px]"><Plus className="size-4" /> Add product</Link>} />
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_200px_180px]">
        <label className="relative"><Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, ID, colour…" className="input pl-9" aria-label="Search products" /></label>
        <select value={cat} onChange={(e) => setParam('cat', e.target.value)} className="input" aria-label="Category"><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
        <select value={stock} onChange={(e) => setParam('stock', e.target.value)} className="input" aria-label="Stock"><option value="">All stock levels</option><option value="low">Low stock (≤3 in a size)</option><option value="out">Out of stock</option></select>
      </div>
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-mist text-left text-[10px] tracking-[0.14em] text-muted uppercase"><tr><th className="px-4 py-3">Product</th><th className="px-3">Category</th><th className="px-3">Price</th><th className="px-3">Stock by size</th><th className="px-3">Status</th><th className="px-4 text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-line">
              {list.map((p) => (
                <tr key={p.id} className={cn('hover:bg-mist/50', !p.active && 'opacity-60')}>
                  <td className="px-4 py-3"><div className="flex items-center gap-3"><ProductImage src={p.images[0]} alt={p.name} width={90} className="aspect-[3/4] w-11 shrink-0" /><div><Link to={`/admin/products/${p.id}/edit`} className="font-semibold hover:text-gold-dark">{p.name}</Link><p className="font-mono text-[11px] text-muted">{p.id}</p></div></div></td>
                  <td className="px-3 text-xs">{categoryName(p.category)}</td>
                  <td className="px-3"><span className="font-semibold">{formatINR(p.price)}</span><p className="text-[11px] text-muted"><s>{formatINR(p.mrp)}</s> · {productDiscount(p)}% off</p></td>
                  <td className="px-3"><div className="flex gap-1">{p.sizes.map((s) => { const n = p.stock[s] ?? 0; return <span key={s} title={`${s}: ${n}`} className={cn('min-w-9 border px-1 py-0.5 text-center text-[10px]', n === 0 ? 'border-red-200 bg-red-50 text-red-700' : n <= 3 ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-line')}><b>{s}</b> {n}</span> })}</div></td>
                  <td className="px-3">
                    <button onClick={() => { saveProduct({ ...p, active: !p.active }); toast.show(p.active ? 'Hidden from store' : 'Now live in store') }} className={cn('inline-flex items-center gap-1 border px-2 py-0.5 text-[10px] font-bold uppercase', p.active ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-line text-muted')}>
                      {p.active ? <Eye className="size-3" /> : <EyeOff className="size-3" />}{p.active ? 'Live' : 'Hidden'}
                    </button>
                  </td>
                  <td className="px-4 text-right"><div className="inline-flex gap-1">
                    <Link to={`/admin/products/${p.id}/edit`} className="p-2 hover:text-gold-dark" aria-label={`Edit ${p.name}`}><Pencil className="size-4" /></Link>
                    <button onClick={() => setDel(p)} className="p-2 hover:text-danger" aria-label={`Delete ${p.name}`}><Trash2 className="size-4" /></button>
                  </div></td>
                </tr>
              ))}
              {!list.length && <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">No products match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
      <Modal open={!!del} onClose={() => setDel(null)} title="Delete product?">
        <p className="text-sm text-muted">“{del?.name}” will be removed from the catalogue. Existing orders keep their item details. Tip: use <b>Hidden</b> instead if you may sell it again.</p>
        <div className="mt-6 flex gap-3"><button onClick={() => setDel(null)} className="btn-outline flex-1">Cancel</button><button onClick={() => { deleteProduct(del!.id); toast.show('Product deleted'); setDel(null) }} className="btn flex-1 bg-danger text-paper">Delete</button></div>
      </Modal>
    </>
  )
}
