import { Check, ChevronLeft, ChevronRight, Ruler, RotateCcw, ShieldCheck, ShoppingBag, Truck, Zap, PackageX } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ProductRail } from '../components/product/ProductCard'
import { SizeGuide } from '../components/product/SizeGuide'
import { WishlistButton } from '../components/product/WishlistButton'
import { WhatsAppIcon } from '../components/ui/Icons'
import { Price } from '../components/ui/Price'
import { Badge, Breadcrumbs, EmptyState, QuantityStepper } from '../components/ui/Primitives'
import { ProductImage } from '../components/ui/ProductImage'
import { RatingPill, Stars } from '../components/ui/Stars'
import { useToast } from '../context/ToastContext'
import { categoryName } from '../data/categories'
import { useActiveProducts, useProduct, useStoreSettings, useWhatsAppSettings } from '../hooks/useStore'
import { addToCart } from '../services/cart.service'
import { totalStock } from '../services/product.service'
import { waLink } from '../services/whatsapp.service'
import type { Size } from '../types'
import { cn, formatDate, formatINR } from '../utils/format'
import { isValidPincode } from '../utils/validation'

function Gallery({ images, name }: { images: string[]; name: string }) {
  const [i, setI] = useState(0)
  const [touchX, setTouchX] = useState<number | null>(null)
  const go = (d: number) => setI((x) => (x + d + images.length) % images.length)
  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      <div className="no-scrollbar hidden gap-3 md:flex md:w-20 md:flex-col">
        {images.map((src, idx) => (
          <button key={src} onClick={() => setI(idx)} aria-label={`Show image ${idx + 1}`} className={cn('aspect-[3/4] w-20 overflow-hidden border-2 transition-colors', idx === i ? 'border-ink' : 'border-transparent opacity-70 hover:opacity-100')}>
            <ProductImage src={src} alt={`${name} thumbnail ${idx + 1}`} width={160} className="h-full w-full" />
          </button>
        ))}
      </div>
      <div
        className="group relative aspect-[3/4] flex-1 overflow-hidden bg-mist max-md:-mx-4"
        onTouchStart={(e) => setTouchX(e.touches[0]!.clientX)}
        onTouchEnd={(e) => {
          if (touchX == null) return
          const dx = e.changedTouches[0]!.clientX - touchX
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
          setTouchX(null)
        }}
      >
        {images.map((src, idx) => (
          <ProductImage key={src} src={src} alt={`${name}, image ${idx + 1}`} width={1000} eager={idx === 0} className={cn('absolute inset-0 transition-opacity duration-500', idx === i ? 'opacity-100' : 'opacity-0')} />
        ))}
        {images.length > 1 && (
          <>
            <button onClick={() => go(-1)} aria-label="Previous image" className="absolute top-1/2 left-3 hidden size-10 -translate-y-1/2 items-center justify-center bg-paper/90 opacity-0 transition-opacity group-hover:opacity-100 md:flex"><ChevronLeft className="size-5" /></button>
            <button onClick={() => go(1)} aria-label="Next image" className="absolute top-1/2 right-3 hidden size-10 -translate-y-1/2 items-center justify-center bg-paper/90 opacity-0 transition-opacity group-hover:opacity-100 md:flex"><ChevronRight className="size-5" /></button>
            <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5 md:hidden">
              {images.map((_, idx) => <span key={idx} className={cn('h-1 rounded-full transition-all', idx === i ? 'w-6 bg-ink' : 'w-1.5 bg-ink/30')} />)}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default function ProductDetail() {
  const { id } = useParams()
  return <ProductDetailView key={id} id={id} />
}

function ProductDetailView({ id }: { id?: string }) {
  const product = useProduct(id)
  const all = useActiveProducts()
  const navigate = useNavigate()
  const toast = useToast()
  const settings = useStoreSettings()
  const wa = useWhatsAppSettings()
  const [size, setSize] = useState<Size | null>(null)
  const [colour, setColour] = useState<string | null>(() => (product && product.colours.length === 1 ? product.colours[0]!.name : null))
  const [qty, setQty] = useState(1)
  const [errors, setErrors] = useState<{ size?: string; colour?: string }>({})
  const [guide, setGuide] = useState(false)
  const [pin, setPin] = useState('')
  const [pinMsg, setPinMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const related = useMemo(() => (product ? all.filter((p) => p.id !== product.id && p.category === product.category).concat(all.filter((p) => p.id !== product.id && p.category !== product.category && p.tags.includes('bestseller'))).slice(0, 4) : []), [all, product])

  if (!product || !product.active) {
    return <EmptyState icon={<PackageX className="size-9" />} title="Product not found" text="This product may have been removed or the link is incorrect." action={<Link to="/shop/men" className="btn-primary">Continue shopping</Link>} />
  }

  const available = size ? (product.stock[size] ?? 0) : totalStock(product)
  const soldOut = totalStock(product) === 0

  const validate = () => {
    const e: typeof errors = {}
    if (!size) e.size = 'Please select a size'
    else if ((product.stock[size] ?? 0) < qty) e.size = `Only ${product.stock[size] ?? 0} left in size ${size}`
    if (!colour) e.colour = 'Please select a colour'
    setErrors(e)
    if (e.size || e.colour) {
      document.getElementById('selectors')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return false
    }
    return true
  }

  const add = (buyNow = false) => {
    if (!validate()) return
    const r = addToCart(product, size!, colour!, qty)
    if (!r.ok) return toast.show(r.message, 'error')
    if (buyNow) navigate('/checkout')
    else toast.show(r.message, 'success', { label: 'View bag', to: '/cart' })
  }

  const eta = new Date()
  eta.setDate(eta.getDate() + 4)
  const etaLate = new Date()
  etaLate.setDate(etaLate.getDate() + 7)

  return (
    <div className="container-x py-4 md:py-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: categoryName(product.category), to: `/category/${product.category}` }, { label: product.name }]} />

      <div className="mt-4 grid gap-8 md:mt-6 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
        <Gallery images={product.images} name={product.name} />

        <div className="lg:sticky lg:top-32 lg:self-start">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="eyebrow mb-2">{categoryName(product.category)}</p>
              <h1 className="h-display text-3xl leading-tight md:text-[42px]">{product.name}</h1>
            </div>
            <WishlistButton productId={product.id} name={product.name} className="mt-1 size-11 shrink-0 rounded-full border border-line hover:border-ink" />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <RatingPill value={product.rating} count={product.ratingCount} />
            <a href="#reviews" className="text-xs text-muted underline-offset-2 hover:underline">{product.reviews.length} reviews</a>
            {product.tags.includes('new') && <Badge tone="gold">New arrival</Badge>}
            {product.tags.includes('bestseller') && <Badge>Bestseller</Badge>}
          </div>

          <div className="mt-6 border-y border-line py-5">
            <Price price={product.price} mrp={product.mrp} size="lg" />
            <p className="mt-1 text-xs text-muted">Inclusive of all taxes{product.mrp > product.price && ` · You save ${formatINR(product.mrp - product.price)}`}</p>
          </div>

          <div id="selectors" className="space-y-6 py-6">
            <div>
              <p className="label">Colour{colour && <span className="ml-2 font-normal tracking-normal text-muted normal-case">{colour}</span>}</p>
              <div className="flex flex-wrap gap-3">
                {product.colours.map((c) => (
                  <button key={c.name} type="button" onClick={() => { setColour(c.name); setErrors((e) => ({ ...e, colour: undefined })) }} aria-pressed={colour === c.name} aria-label={c.name} title={c.name}
                    className={cn('relative flex size-10 items-center justify-center rounded-full border-2 transition-all', colour === c.name ? 'border-ink' : 'border-transparent hover:border-line')}>
                    <span className="size-8 rounded-full border border-line" style={{ background: c.hex }} />
                    {colour === c.name && <Check className={cn('absolute size-4', ['#FFFFFF', '#F3EAD7', '#D8C8A8', '#A8BCD6', '#9CC3E6', '#EFE5D1'].includes(c.hex.toUpperCase()) ? 'text-ink' : 'text-paper')} />}
                  </button>
                ))}
              </div>
              {errors.colour && <p className="mt-2 text-xs text-danger" role="alert">{errors.colour}</p>}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <p className="label mb-0">Size</p>
                <button type="button" onClick={() => setGuide(true)} className="inline-flex items-center gap-1 text-xs font-semibold text-gold-dark hover:underline"><Ruler className="size-3.5" /> Size guide</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => {
                  const n = product.stock[s] ?? 0
                  return (
                    <button key={s} type="button" disabled={n === 0} onClick={() => { setSize(s); setQty(1); setErrors((e) => ({ ...e, size: undefined })) }} aria-pressed={size === s}
                      className={cn('relative h-12 min-w-14 border px-3 text-sm font-semibold transition-all', size === s ? 'border-ink bg-ink text-paper' : 'border-line hover:border-ink', n === 0 && 'cursor-not-allowed text-muted/50 line-through hover:border-line')}>
                      {s}
                      {n > 0 && n <= 3 && <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-danger px-1 text-[9px] whitespace-nowrap text-paper">{n} left</span>}
                    </button>
                  )
                })}
              </div>
              {errors.size && <p className="mt-2 text-xs text-danger" role="alert">{errors.size}</p>}
            </div>

            <div className="flex items-center gap-5">
              <div>
                <p className="label">Quantity</p>
                <QuantityStepper value={qty} onChange={setQty} max={Math.max(1, Math.min(10, size ? available : 10))} />
              </div>
              <p className={cn('mt-6 text-sm font-semibold', soldOut ? 'text-danger' : available <= 5 ? 'text-orange-700' : 'text-success')}>
                {soldOut ? 'Out of stock' : size ? (available === 0 ? `Size ${size} sold out` : available <= 5 ? `Hurry, only ${available} left in ${size}` : `In stock (${size})`) : 'In stock'}
              </p>
            </div>
          </div>

          <div className="hidden gap-3 md:flex">
            <button onClick={() => add(false)} disabled={soldOut} className="btn-outline flex-1 py-4"><ShoppingBag className="size-4" /> Add to bag</button>
            <button onClick={() => add(true)} disabled={soldOut} className="btn-primary flex-1 py-4"><Zap className="size-4" /> Buy now</button>
          </div>
          {wa.businessNumber && (
            <a href={waLink(wa.businessNumber, `Hello F2 MENS! I have a question about ${product.name} (${product.id}).`)} target="_blank" rel="noreferrer" className="mt-3 flex items-center justify-center gap-2 py-2 text-xs font-semibold text-whatsapp-dark hover:underline">
              <WhatsAppIcon className="size-4" /> Ask about this product on WhatsApp
            </a>
          )}

          <div className="mt-6 border border-line p-5">
            <p className="label flex items-center gap-2"><Truck className="size-4" /> Delivery</p>
            <form className="mt-2 flex gap-2" onSubmit={(e) => {
              e.preventDefault()
              if (!isValidPincode(pin)) return setPinMsg({ ok: false, text: 'Enter a valid 6-digit pincode' })
              const local = pin.startsWith('641') || pin.startsWith('642') || pin.startsWith('638')
              setPinMsg({ ok: true, text: local ? `Delivery to ${pin} in 1–3 days (Kongu region express).` : `Delivery to ${pin} by ${formatDate(eta.toISOString())} – ${formatDate(etaLate.toISOString())}.` })
            }}>
              <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" placeholder="Enter pincode" aria-label="Delivery pincode" className="input py-2.5" />
              <button className="btn-outline px-4 py-2.5">Check</button>
            </form>
            {pinMsg && <p className={cn('mt-2 text-xs', pinMsg.ok ? 'text-success' : 'text-danger')}>{pinMsg.text}</p>}
            <p className="mt-2 text-[11px] text-muted">Estimated in demo mode. Final dates are confirmed on WhatsApp.</p>
            <ul className="mt-4 space-y-2.5 text-sm text-ink/80">
              <li className="flex gap-2.5"><Truck className="size-4 shrink-0 text-gold" /> Free delivery above {formatINR(settings.freeDeliveryThreshold)}, otherwise {formatINR(settings.deliveryCharge)}</li>
              <li className="flex gap-2.5"><ShieldCheck className="size-4 shrink-0 text-gold" /> Cash on Delivery available</li>
              <li className="flex gap-2.5"><RotateCcw className="size-4 shrink-0 text-gold" /> Easy 7-day size exchange</li>
            </ul>
          </div>

          <div className="mt-8">
            <h2 className="mb-3 text-xs font-bold tracking-[0.2em] uppercase">Product details</h2>
            <p className="text-sm leading-relaxed text-ink/80">{product.description}</p>
            <ul className="mt-4 grid gap-1.5 text-sm text-ink/80">
              {product.details.map((d) => <li key={d} className="flex gap-2"><span className="text-gold">—</span>{d}</li>)}
            </ul>
            <dl className="mt-5 grid grid-cols-2 gap-px border border-line bg-line text-sm">
              {[['Fabric', product.fabric], ['Fit', product.fit], ['Product code', product.id], ['Care', 'Machine wash cold, dry in shade']].map(([k, v]) => (
                <div key={k} className="bg-paper p-3"><dt className="text-[10px] font-bold tracking-[0.16em] text-muted uppercase">{k}</dt><dd className="mt-0.5">{v}</dd></div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      <section id="reviews" className="mt-16 scroll-mt-32 border-t border-line pt-12">
        <div className="grid gap-10 md:grid-cols-[280px_1fr]">
          <div>
            <h2 className="h-display text-3xl">Customer reviews</h2>
            <div className="mt-4 flex items-end gap-3"><span className="font-display text-6xl font-semibold">{product.rating.toFixed(1)}</span><div className="pb-2"><Stars value={product.rating} size="md" /><p className="mt-1 text-xs text-muted">{product.ratingCount.toLocaleString('en-IN')} ratings</p></div></div>
            <p className="mt-4 text-[11px] text-muted">Sample reviews for demonstration.</p>
          </div>
          <div className="divide-y divide-line">
            {product.reviews.map((r) => (
              <article key={r.id} className="py-5 first:pt-0">
                <div className="flex items-center gap-3"><Stars value={r.rating} /><h3 className="text-sm font-semibold">{r.title}</h3></div>
                <p className="mt-2 text-sm text-ink/80">{r.body}</p>
                <p className="mt-2 text-xs text-muted">{r.author}, {r.location} · {formatDate(r.date)}{r.verified && <span className="ml-2 text-success">✓ Verified buyer</span>}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-16 border-t border-line pt-12">
          <h2 className="h-display mb-8 text-3xl md:text-4xl">You may also like</h2>
          <ProductRail products={related} />
        </section>
      )}

      {/* Mobile sticky add-to-cart */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-line bg-paper p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
        <WishlistButton productId={product.id} name={product.name} className="size-12 shrink-0 border border-line" />
        <button onClick={() => add(false)} disabled={soldOut} className="btn-outline flex-1 px-2"><ShoppingBag className="size-4" /> Add</button>
        <button onClick={() => add(true)} disabled={soldOut} className="btn-primary flex-1 px-2">Buy now</button>
      </div>
      <div className="h-20 md:hidden" />

      <SizeGuide open={guide} onClose={() => setGuide(false)} category={product.category} />
    </div>
  )
}
