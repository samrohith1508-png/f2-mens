import { ImagePlus, Link2, Trash2, X, ChevronUp } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Panel } from '../../components/admin/StatusBadge'
import { Field } from '../../components/ui/Primitives'
import { ProductImage } from '../../components/ui/ProductImage'
import { useToast } from '../../context/ToastContext'
import { CATEGORIES } from '../../data/categories'
import { useProduct } from '../../hooks/useStore'
import { getProduct, nextProductId, saveProduct } from '../../services/product.service'
import { StorageError } from '../../services/storage'
import { ALL_SIZES, type CategorySlug, type Product, type ProductTag, type Size } from '../../types'
import { cn, discountPercent } from '../../utils/format'

const TAGS: { id: ProductTag; label: string }[] = [{ id: 'new', label: 'New Arrival' }, { id: 'bestseller', label: 'Bestseller' }, { id: 'trending', label: 'Trending' }, { id: 'exclusive', label: 'Exclusive' }]

function blank(): Product {
  return {
    id: '', name: '', description: '', details: [], category: 'casual-shirts', images: [], mrp: 1999, price: 1299,
    sizes: [...ALL_SIZES], colours: [{ name: 'Black', hex: '#111111' }], stock: { S: 10, M: 10, L: 10, XL: 10, XXL: 10 },
    rating: 0, ratingCount: 0, reviews: [], tags: ['new'], fabric: '100% Cotton', fit: 'Regular fit',
    createdAt: new Date().toISOString(), popularity: 50, active: true,
  }
}

/** Downscale an uploaded photo so it fits comfortably in LocalStorage (demo). Production: upload to object storage/CDN. */
function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('Please choose an image file'))
    if (file.size > 8 * 1024 * 1024) return reject(new Error('Image must be under 8 MB'))
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the file'))
    reader.onload = () => {
      const im = new Image()
      im.onerror = () => reject(new Error('Unsupported image'))
      im.onload = () => {
        const scale = Math.min(1, 900 / im.width)
        const c = document.createElement('canvas')
        c.width = Math.round(im.width * scale)
        c.height = Math.round(im.height * scale)
        c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height)
        resolve(c.toDataURL('image/jpeg', 0.8))
      }
      im.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })
}

export default function ProductForm() {
  const { id } = useParams()
  const existing = useProduct(id)
  const isEdit = !!id
  const [p, setP] = useState<Product>(() => (id && getProduct(id)) || blank())
  const [detailsText, setDetailsText] = useState(p.details.join('\n'))
  const [url, setUrl] = useState('')
  const [errs, setErrs] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const toast = useToast()

  if (isEdit && !existing) return <div className="p-10 text-center"><p>Product not found.</p><Link to="/admin/products" className="btn-primary mt-4">Back to products</Link></div>

  const set = <K extends keyof Product>(k: K, v: Product[K]) => { setP((x) => ({ ...x, [k]: v })); setErrs((e) => ({ ...e, [k]: '' })) }
  const toggleSize = (s: Size) => set('sizes', p.sizes.includes(s) ? p.sizes.filter((x) => x !== s) : ALL_SIZES.filter((x) => x === s || p.sizes.includes(x)))

  const submit = () => {
    const e: Record<string, string> = {}
    if (p.name.trim().length < 3) e.name = 'Name is required'
    if (p.description.trim().length < 10) e.description = 'Add a short description (10+ characters)'
    if (!p.images.length) e.images = 'Add at least one image'
    if (!(p.mrp > 0)) e.mrp = 'MRP must be greater than 0'
    if (!(p.price > 0)) e.price = 'Selling price must be greater than 0'
    else if (p.price > p.mrp) e.price = 'Selling price cannot exceed MRP'
    if (!p.sizes.length) e.sizes = 'Select at least one size'
    if (!p.colours.length || p.colours.some((c) => !c.name.trim())) e.colours = 'Add at least one named colour'
    setErrs(e)
    if (Object.keys(e).length) { toast.show('Please fix the highlighted fields', 'error'); window.scrollTo({ top: 0, behavior: 'smooth' }); return }
    setBusy(true)
    try {
      const final: Product = { ...p, id: p.id || nextProductId(p.category), name: p.name.trim(), details: detailsText.split('\n').map((s) => s.trim()).filter(Boolean), stock: Object.fromEntries(p.sizes.map((s) => [s, Math.max(0, Math.floor(p.stock[s] ?? 0))])) }
      saveProduct(final)
      toast.show(isEdit ? 'Product updated' : 'Product added')
      navigate('/admin/products')
    } catch (ex) {
      toast.show(ex instanceof StorageError ? ex.message : 'Could not save product', 'error')
      setBusy(false)
    }
  }

  return (
    <div className="max-w-5xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold md:text-[28px]">{isEdit ? `Edit: ${existing!.name}` : 'Add product'}</h1>
        <div className="flex gap-2"><Link to="/admin/products" className="btn-outline px-4 py-2.5 text-[11px]">Cancel</Link><button onClick={submit} disabled={busy} className="btn-primary px-4 py-2.5 text-[11px]">{isEdit ? 'Save changes' : 'Add product'}</button></div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Panel title="Basic information"><div className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="Product name *" error={errs.name} className="sm:col-span-2"><input value={p.name} onChange={(e) => set('name', e.target.value)} className={cn('input', errs.name && 'input-error')} /></Field>
            <Field label="Category *"><select value={p.category} onChange={(e) => set('category', e.target.value as CategorySlug)} className="input">{CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></Field>
            <Field label="Product ID" hint={isEdit ? undefined : 'Generated automatically'}><input value={p.id || '(auto)'} disabled className="input bg-mist font-mono" /></Field>
            <Field label="Description *" error={errs.description} className="sm:col-span-2"><textarea rows={3} value={p.description} onChange={(e) => set('description', e.target.value)} className={cn('input', errs.description && 'input-error')} /></Field>
            <Field label="Highlights (one per line)" className="sm:col-span-2"><textarea rows={3} value={detailsText} onChange={(e) => setDetailsText(e.target.value)} className="input" /></Field>
            <Field label="Fabric"><input value={p.fabric} onChange={(e) => set('fabric', e.target.value)} className="input" /></Field>
            <Field label="Fit"><input value={p.fit} onChange={(e) => set('fit', e.target.value)} className="input" /></Field>
          </div></Panel>

          <Panel title="Images"><div className="p-5">
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {p.images.map((src, i) => (
                <div key={src.slice(0, 80) + i} className="group relative">
                  <ProductImage src={src} alt={`Image ${i + 1}`} width={200} className="aspect-[3/4]" />
                  {i === 0 && <span className="absolute top-1 left-1 bg-ink px-1.5 py-0.5 text-[9px] font-bold text-paper uppercase">Main</span>}
                  <div className="absolute top-1 right-1 flex gap-1">
                    {i > 0 && <button type="button" onClick={() => set('images', [src, ...p.images.filter((_, j) => j !== i)])} title="Make main image" className="bg-paper p-1"><ChevronUp className="size-3.5" /></button>}
                    <button type="button" onClick={() => set('images', p.images.filter((_, j) => j !== i))} aria-label="Remove image" className="bg-paper p-1 hover:text-danger"><X className="size-3.5" /></button>
                  </div>
                </div>
              ))}
              <button type="button" onClick={() => fileRef.current?.click()} className="flex aspect-[3/4] flex-col items-center justify-center gap-1 border border-dashed border-line text-xs text-muted hover:border-ink hover:text-ink"><ImagePlus className="size-6" /> Upload</button>
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={async (e) => {
              const files = [...(e.target.files ?? [])]
              e.target.value = ''
              for (const f of files) {
                try { const data = await readImage(f); setP((x) => ({ ...x, images: [...x.images, data] })); setErrs((er) => ({ ...er, images: '' })) } catch (ex) { toast.show((ex as Error).message, 'error') }
              }
            }} />
            <div className="mt-4 flex gap-2">
              <label className="relative flex-1"><Link2 className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" /><input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Or paste an image URL (https://…)" className="input pl-9" /></label>
              <button type="button" onClick={() => { if (!/^https:\/\//.test(url.trim())) return toast.show('Enter an https:// image URL', 'error'); set('images', [...p.images, url.trim()]); setUrl('') }} className="btn-outline px-4">Add</button>
            </div>
            {errs.images && <p className="mt-2 text-xs text-danger">{errs.images}</p>}
            <p className="mt-2 text-[11px] text-muted">Demo: uploads are resized and stored in this browser. Production: upload to cloud storage (e.g. S3 / Cloudinary) via the backend.</p>
          </div></Panel>

          <Panel title="Colours"><div className="space-y-2 p-5">
            {p.colours.map((c, i) => (
              <div key={i} className="flex items-center gap-2">
                <input type="color" value={c.hex} onChange={(e) => set('colours', p.colours.map((x, j) => (j === i ? { ...x, hex: e.target.value } : x)))} className="h-11 w-12 cursor-pointer border border-line bg-paper p-1" aria-label="Colour swatch" />
                <input value={c.name} onChange={(e) => set('colours', p.colours.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} placeholder="Colour name" className="input" />
                <select value={c.image ?? ''} onChange={(e) => set('colours', p.colours.map((x, j) => (j === i ? { ...x, image: e.target.value || undefined } : x)))} className="input w-32 shrink-0" aria-label={`Photo for ${c.name || 'colour'}`}>
                  <option value="">Auto photo</option>
                  {p.images.filter(Boolean).map((im, k) => <option key={im + k} value={im}>Photo {k + 1}</option>)}
                </select>
                <button type="button" onClick={() => set('colours', p.colours.filter((_, j) => j !== i))} className="p-2 text-muted hover:text-danger" aria-label="Remove colour"><Trash2 className="size-4" /></button>
              </div>
            ))}
            <button type="button" onClick={() => set('colours', [...p.colours, { name: '', hex: '#C6A15B' }])} className="text-xs font-semibold text-gold-dark hover:underline">+ Add colour</button>
            {errs.colours && <p className="text-xs text-danger">{errs.colours}</p>}
          </div></Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Pricing"><div className="grid grid-cols-2 gap-4 p-5">
            <Field label="MRP (₹) *" error={errs.mrp}><input type="number" min={0} value={p.mrp || ''} onChange={(e) => set('mrp', Number(e.target.value))} className={cn('input', errs.mrp && 'input-error')} /></Field>
            <Field label="Selling price (₹) *" error={errs.price}><input type="number" min={0} value={p.price || ''} onChange={(e) => set('price', Number(e.target.value))} className={cn('input', errs.price && 'input-error')} /></Field>
            <div className="col-span-2">
              <Field label="Discount %" hint="Adjusts the selling price from MRP"><input type="number" min={0} max={90} value={discountPercent(p.mrp, p.price)} onChange={(e) => set('price', Math.round(p.mrp * (1 - Math.min(90, Math.max(0, Number(e.target.value))) / 100)))} className="input" /></Field>
            </div>
          </div></Panel>

          <Panel title="Sizes & inventory"><div className="p-5">
            <div className="space-y-2">
              {ALL_SIZES.map((s) => (
                <div key={s} className="flex items-center gap-3">
                  <label className="flex w-20 items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={p.sizes.includes(s)} onChange={() => toggleSize(s)} className="size-4 accent-ink" />{s}</label>
                  <input type="number" min={0} disabled={!p.sizes.includes(s)} value={p.stock[s] ?? 0} onChange={(e) => set('stock', { ...p.stock, [s]: Math.max(0, Number(e.target.value)) })} aria-label={`Stock for ${s}`} className="input py-2 disabled:bg-mist disabled:text-muted" />
                  <span className="w-12 text-xs text-muted">units</span>
                </div>
              ))}
            </div>
            {errs.sizes && <p className="mt-2 text-xs text-danger">{errs.sizes}</p>}
            <p className="mt-3 text-xs text-muted">Total: <b className="text-ink">{p.sizes.reduce((a, s) => a + (p.stock[s] ?? 0), 0)}</b> units</p>
          </div></Panel>

          <Panel title="Tags & visibility"><div className="space-y-3 p-5">
            {TAGS.map((t) => <label key={t.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.tags.includes(t.id)} onChange={() => set('tags', p.tags.includes(t.id) ? p.tags.filter((x) => x !== t.id) : [...p.tags, t.id])} className="size-4 accent-ink" />{t.label}</label>)}
            <label className="flex items-center gap-2 border-t border-line pt-3 text-sm font-semibold"><input type="checkbox" checked={p.active} onChange={(e) => set('active', e.target.checked)} className="size-4 accent-ink" /> Live in store</label>
          </div></Panel>
          <button onClick={submit} disabled={busy} className="btn-primary w-full py-4">{isEdit ? 'Save changes' : 'Add product'}</button>
        </div>
      </div>
    </div>
  )
}
