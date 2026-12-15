import { BadgePercent, Banknote, Check, ChevronLeft, ChevronRight, MapPin, PackageX, Ruler, RotateCcw, ShoppingBag, Store, Truck, Zap } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ProductRail } from '../components/product/ProductCard'
import { SizeGuide } from '../components/product/SizeGuide'
import { WishlistButton } from '../components/product/WishlistButton'
import { WhatsAppIcon } from '../components/ui/Icons'
import { Breadcrumbs, EmptyState } from '../components/ui/Primitives'
import { ProductImage } from '../components/ui/ProductImage'
import { Stars } from '../components/ui/Stars'
import { useToast } from '../context/ToastContext'
import { categoryName } from '../data/categories'
import { useActiveProducts, useCoupons, useProduct, useStoreSettings, useWhatsAppSettings } from '../hooks/useStore'
import { isExpired } from '../services/coupon.service'
import { addToCart } from '../services/cart.service'
import { totalStock } from '../services/product.service'
import { waLink } from '../services/whatsapp.service'
import type { Size } from '../types'
import { cn, discountPercent, formatDate, formatINR } from '../utils/format'
import { isValidPincode } from '../utils/validation'

function Gallery({ images, name, index, onIndex }: { images: string[]; name: string; index: number; onIndex: (i: number) => void }) {
  const i = Math.min(index, images.length - 1)
  const setI = onIndex
  const [touchX, setTouchX] = useState<number | null>(null)
  const go = (d: number) => setI((i + d + images.length) % images.length)
  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      <div className="no-scrollbar hidden gap-2.5 md:flex md:w-16 md:flex-col">
        {images.map((src, idx) => (
          <button key={src} onClick={() => setI(idx)} aria-label={`Show image ${idx + 1}`} onMouseEnter={() => setI(idx)} className={cn('aspect-[3/4] w-16 overflow-hidden rounded-lg border transition-all', idx === i ? 'border-gold-dark ring-2 ring-gold/40' : 'border-line hover:border-muted')}>
            <ProductImage src={src} alt={`${name} thumbnail ${idx + 1}`} width={160} className="h-full w-full" />
          </button>
        ))}
      </div>
      <div
        className="group relative aspect-[3/4] flex-1 overflow-hidden bg-mist md:rounded-xl max-md:-mx-4"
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

function deliveryDay(days: number) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
}

/** Which gallery photo belongs to a colour: its assigned photo, else one per colour in order. */
function colourImageIndex(images: string[], c: { image?: string }, idx: number) {
  const assigned = c.image ? images.indexOf(c.image) : -1
  return assigned >= 0 ? assigned : idx % Math.max(1, images.length)
}

const LIGHT_HEX = ['#FFFFFF', '#F3EAD7', '#D8C8A8', '#A8BCD6', '#9CC3E6', '#EFE5D1']

function ProductDetailView({ id }: { id?: string }) {
  const product = useProduct(id)
  const all = useActiveProducts()
  const coupons = useCoupons().filter((c) => c.active && !isExpired(c))
  const navigate = useNavigate()
  const toast = useToast()
  const settings = useStoreSettings()
  const wa = useWhatsAppSettings()
  const [size, setSize] = useState<Size | null>(null)
  const [colour, setColour] = useState<string | null>(() => (product && product.colours.length === 1 ? product.colours[0]!.name : null))
  const [imgIndex, setImgIndex] = useState(0)
  const [qty, setQty] = useState(1)
  const [errors, setErrors] = useState<{ size?: string; colour?: string }>({})
  const [guide, setGuide] = useState(false)
  const [pin, setPin] = useState('')
  const [pinOpen, setPinOpen] = useState(false)
  const [pinMsg, setPinMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const related = useMemo(() => (product ? all.filter((p) => p.id !== product.id && p.category === product.category).concat(all.filter((p) => p.id !== product.id && p.category !== product.category && p.tags.includes('bestseller'))).slice(0, 4) : []), [all, product])

  if (!product || !product.active) {
    return <EmptyState icon={<PackageX className="size-9" />} title="Product not found" text="This product may have been removed or the link is incorrect." action={<Link to="/shop/men" className="btn-primary">Continue shopping</Link>} />
  }

  const available = size ? (product.stock[size] ?? 0) : totalStock(product)
  const soldOut = totalStock(product) === 0
  const off = discountPercent(product.mrp, product.price)
  const freeDelivery = product.price * qty >= settings.freeDeliveryThreshold
  const maxQty = Math.max(1, Math.min(10, size ? available : 10))

  const validate = () => {
    const e: typeof errors = {}
    if (!colour) e.colour = 'Please select a colour'
    if (!size) e.size = 'Please select a size'
    else if ((product.stock[size] ?? 0) < qty) e.size = `Only ${product.stock[size] ?? 0} left in size ${size}`
    setErrors(e)
    if (e.size || e.colour) {
      document.getElementById(e.colour ? 'colour-picker' : 'selectors')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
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

  const stockLine = soldOut
    ? { text: 'Currently unavailable', cls: 'text-danger' }
    : size
      ? available === 0
        ? { text: `Size ${size} sold out`, cls: 'text-danger' }
        : available <= 5
          ? { text: `Only ${available} left in stock`, cls: 'text-danger' }
          : { text: 'In stock', cls: 'text-success' }
      : { text: 'In stock', cls: 'text-success' }

  const perks = [
    { Icon: RotateCcw, label: '7-day size exchange' },
    { Icon: Truck, label: `Free delivery above ${formatINR(settings.freeDeliveryThreshold)}` },
    { Icon: Banknote, label: 'Pay on delivery' },
    { Icon: WhatsAppIcon, label: 'Confirmed on WhatsApp' },
    { Icon: Store, label: 'Try at our Palladam store' },
  ]

  return (
    <div className="bg-paper">
      <div className="container-x py-3 md:py-5">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: categoryName(product.category), to: `/category/${product.category}` }, { label: product.name }]} />

        <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_300px] xl:gap-8">
          {/* Gallery */}
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Gallery images={product.images} name={product.name} index={imgIndex} onIndex={setImgIndex} />
          </div>

          {/* Info */}
          <div className="min-w-0">
            <Link to={`/category/${product.category}`} className="text-[13px] font-semibold text-gold-dark hover:underline">Visit the F2 MENS {categoryName(product.category)} store</Link>
            <div className="mt-1 flex items-start justify-between gap-3">
              <h1 className="text-[22px] leading-snug font-semibold text-ink md:text-[26px]">{product.name}</h1>
              <WishlistButton productId={product.id} name={product.name} className="mt-0.5 size-10 shrink-0 rounded-full border border-line hover:border-ink" />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="font-semibold">{product.rating.toFixed(1)}</span>
              <Stars value={product.rating} size="md" />
              <a href="#reviews" className="text-gold-dark hover:underline">{product.ratingCount.toLocaleString('en-IN')} ratings</a>
              {product.tags.includes('bestseller') && <span className="rounded-sm bg-ink px-2 py-0.5 text-[11px] font-semibold text-paper">#1 Bestseller <span className="font-normal text-gold">in {categoryName(product.category)}</span></span>}
              {product.tags.includes('new') && <span className="rounded-sm bg-gold-soft px-2 py-0.5 text-[11px] font-semibold text-gold-dark">New arrival</span>}
            </div>

            <div className="mt-4 border-t border-line pt-4">
              {off > 0 && <span className="mb-1 inline-block rounded-sm bg-danger px-2 py-1 text-[11px] font-bold text-paper">Limited time deal</span>}
              <div className="flex items-start gap-3">
                {off > 0 && <span className="text-[28px] leading-none font-light text-danger">-{off}%</span>}
                <span className="flex items-start leading-none"><span className="mt-1 text-sm">₹</span><span className="text-[30px] font-medium">{product.price.toLocaleString('en-IN')}</span></span>
              </div>
              {off > 0 && <p className="mt-1.5 text-[13px] text-muted">M.R.P.: <span className="line-through">{formatINR(product.mrp)}</span> <span className="text-success">· You save {formatINR(product.mrp - product.price)}</span></p>}
              <p className="mt-2 text-sm">Inclusive of all taxes</p>
              <p className="text-sm"><b>Cash on Delivery</b> available. Pay when your order arrives.</p>
            </div>

            {coupons.length > 0 && (
              <div className="mt-5">
                <p className="flex items-center gap-2 text-[15px] font-bold"><span className="flex size-7 items-center justify-center rounded-full border border-gold text-gold-dark"><BadgePercent className="size-4" /></span> Offers</p>
                <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pb-1">
                  {coupons.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => { navigator.clipboard?.writeText(c.code).catch(() => {}); toast.show(`Code ${c.code} copied. Apply it in your bag.`) }}
                      className="w-44 shrink-0 rounded-lg border border-line p-3 text-left shadow-[0_1px_3px_rgba(0,0,0,0.06)] transition-colors hover:border-gold"
                    >
                      <p className="text-sm font-bold">{c.percent}% off · {c.code}</p>
                      <p className="mt-1 line-clamp-2 text-[13px] text-ink/80">{c.description}</p>
                      <p className="mt-1.5 text-[13px] font-semibold text-gold-dark">Tap to copy code ›</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="no-scrollbar mt-4 grid grid-cols-5 gap-2 border-y border-line py-4">
              {perks.map(({ Icon, label }) => (
                <div key={label} className="flex flex-col items-center gap-2 text-center">
                  <span className="flex size-11 items-center justify-center rounded-full bg-mist"><Icon className="size-5 text-gold-dark" /></span>
                  <span className="text-[11.5px] leading-tight text-ink/80">{label}</span>
                </div>
              ))}
            </div>

            <div id="colour-picker" className="mt-5">
              <p className="text-sm">Colour: <b>{colour ?? 'Select'}</b></p>
              <div className="mt-2 flex flex-wrap gap-2.5">
                {product.colours.map((c, idx) => (
                  <button key={c.name} type="button" onClick={() => { setColour(c.name); setImgIndex(colourImageIndex(product.images, c, idx)); setErrors((e) => ({ ...e, colour: undefined })) }} aria-pressed={colour === c.name} aria-label={c.name} title={c.name}
                    className={cn('w-[84px] overflow-hidden rounded-lg border text-left transition-all', colour === c.name ? 'border-ink ring-1 ring-ink' : 'border-line hover:border-muted')}>
                    <span className="relative block aspect-square bg-mist">
                      <ProductImage src={product.images[colourImageIndex(product.images, c, idx)]} alt="" width={180} className="absolute inset-0" />
                      <span className="absolute right-1.5 bottom-1.5 flex size-5 items-center justify-center rounded-full border-2 border-paper shadow" style={{ background: c.hex }}>
                        {colour === c.name && <Check className={cn('size-3', LIGHT_HEX.includes(c.hex.toUpperCase()) ? 'text-ink' : 'text-paper')} />}
                      </span>
                    </span>
                    <span className="block px-1.5 pt-1 text-[11px] leading-tight font-medium">{c.name}</span>
                    <span className="block px-1.5 pb-1.5 text-[12px] font-semibold">{formatINR(product.price)}</span>
                  </button>
                ))}
              </div>
              {errors.colour && <p className="mt-2 text-xs text-danger" role="alert">{errors.colour}</p>}
            </div>

            <div id="selectors" className="mt-5">
              <div className="flex items-center justify-between">
                <p className="text-sm">Size: <b>{size ?? 'Select'}</b></p>
                <button type="button" onClick={() => setGuide(true)} className="inline-flex items-center gap-1 text-[13px] font-semibold text-gold-dark hover:underline"><Ruler className="size-3.5" /> Size guide</button>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.sizes.map((s) => {
                  const n = product.stock[s] ?? 0
                  return (
                    <button key={s} type="button" disabled={n === 0} onClick={() => { setSize(s); setQty(1); setErrors((e) => ({ ...e, size: undefined })) }} aria-pressed={size === s}
                      className={cn('relative h-11 min-w-14 rounded-lg border px-3 text-sm font-semibold transition-all', size === s ? 'border-ink bg-ink text-paper' : 'border-line hover:border-ink', n === 0 && 'cursor-not-allowed border-dashed text-muted/50 line-through hover:border-line')}>
                      {s}
                      {n > 0 && n <= 3 && <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-sm bg-danger px-1 text-[9px] whitespace-nowrap text-paper">{n} left</span>}
                    </button>
                  )
                })}
              </div>
              {errors.size && <p className="mt-2 text-xs text-danger" role="alert">{errors.size}</p>}
            </div>

            <div className="mt-6 border-t border-line pt-5">
              <h2 className="text-[17px] font-bold">About this item</h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink/85">
                <li>{product.description}</li>
                {product.details.map((d) => <li key={d}>{d}</li>)}
              </ul>
              <table className="mt-4 w-full text-sm">
                <tbody>
                  {[['Brand', 'F2 MENS'], ['Fabric', product.fabric], ['Fit', product.fit], ['Product code', product.id], ['Care', 'Machine wash cold, dry in shade'], ['Country of origin', 'India']].map(([k, v]) => (
                    <tr key={k}><th className="w-36 py-1.5 pr-4 text-left align-top font-semibold">{k}</th><td className="py-1.5 text-ink/85">{v}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Buy box */}
          <aside className="lg:col-span-2 xl:col-span-1 xl:sticky xl:top-28 xl:self-start" aria-label="Purchase options">
            <div className="rounded-xl border border-line p-5 shadow-[0_2px_10px_rgba(0,0,0,0.04)]">
              <p className="flex items-start leading-none"><span className="mt-1 text-sm">₹</span><span className="text-[28px] font-medium">{(product.price * qty).toLocaleString('en-IN')}</span></p>
              <p className="mt-3 text-sm">
                {freeDelivery ? <>FREE delivery <b>{deliveryDay(4)}</b>.</> : <>{formatINR(settings.deliveryCharge)} delivery <b>{deliveryDay(4)}</b>. Free above {formatINR(settings.freeDeliveryThreshold)}.</>}
              </p>
              <p className="mt-1.5 text-sm">Kongu region express: <b>{deliveryDay(2)}</b>.</p>

              <div className="mt-3 text-[13px]">
                {!pinOpen && !pinMsg ? (
                  <button type="button" onClick={() => setPinOpen(true)} className="flex items-center gap-1.5 text-gold-dark hover:underline"><MapPin className="size-4" /> Check delivery to your pincode</button>
                ) : (
                  <form className="flex gap-2" onSubmit={(e) => {
                    e.preventDefault()
                    if (!isValidPincode(pin)) return setPinMsg({ ok: false, text: 'Enter a valid 6-digit pincode' })
                    const local = pin.startsWith('641') || pin.startsWith('642') || pin.startsWith('638')
                    setPinMsg({ ok: true, text: local ? `Delivering to ${pin}: arrives by ${deliveryDay(2)}.` : `Delivering to ${pin}: arrives ${deliveryDay(4)} – ${deliveryDay(7)}.` })
                  }}>
                    <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" placeholder="Enter pincode" aria-label="Delivery pincode" className="input rounded-md py-2" />
                    <button className="btn-outline rounded-md px-3 py-2 text-[12px]">Check</button>
                  </form>
                )}
                {pinMsg && <p className={cn('mt-1.5 flex items-start gap-1.5', pinMsg.ok ? 'text-ink' : 'text-danger')}>{pinMsg.ok && <MapPin className="mt-0.5 size-3.5 shrink-0 text-gold-dark" />}{pinMsg.text}</p>}
              </div>

              <p className={cn('mt-4 text-lg font-medium', stockLine.cls)}>{stockLine.text}</p>

              <label className="mt-3 flex items-center gap-2 rounded-lg border border-line bg-mist px-3 py-2 text-sm shadow-sm">
                <span>Quantity:</span>
                <select value={qty} onChange={(e) => setQty(Number(e.target.value))} aria-label="Quantity" className="flex-1 bg-transparent font-semibold focus:outline-none">
                  {Array.from({ length: maxQty }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>

              <div className="mt-4 grid gap-2.5">
                <button onClick={() => add(false)} disabled={soldOut} className="flex h-11 items-center justify-center gap-2 rounded-full bg-gold text-sm font-semibold text-ink transition-colors hover:bg-gold-dark hover:text-paper disabled:opacity-50"><ShoppingBag className="size-4" /> Add to bag</button>
                <button onClick={() => add(true)} disabled={soldOut} className="flex h-11 items-center justify-center gap-2 rounded-full bg-ink text-sm font-semibold text-paper transition-colors hover:bg-ink/85 disabled:opacity-50"><Zap className="size-4" /> Buy now</button>
              </div>

              <dl className="mt-4 grid grid-cols-[88px_1fr] gap-x-3 gap-y-1.5 text-[13px]">
                <dt className="text-muted">Ships from</dt><dd>F2 MENS, {settings.city || 'Palladam'}</dd>
                <dt className="text-muted">Sold by</dt><dd className="text-gold-dark">F2 MENS</dd>
                <dt className="text-muted">Payment</dt><dd>Cash on Delivery / UPI on confirmation</dd>
                <dt className="text-muted">Returns</dt><dd>7-day size exchange</dd>
              </dl>

              <WishlistButton productId={product.id} name={product.name} withLabel className="mt-4 h-10 w-full rounded-lg border border-line text-sm font-medium hover:border-ink" />
              {wa.businessNumber && (
                <a href={waLink(wa.businessNumber, `Hello F2 MENS! I have a question about ${product.name} (${product.id}).`)} target="_blank" rel="noreferrer" className="mt-2 flex h-10 items-center justify-center gap-2 rounded-lg text-[13px] font-semibold text-whatsapp-dark hover:bg-mist">
                  <WhatsAppIcon className="size-4" /> Ask about this on WhatsApp
                </a>
              )}
            </div>
            <p className="mt-2 px-1 text-[11px] text-muted">Delivery dates are estimates in demo mode. Final dates are confirmed on WhatsApp.</p>
          </aside>
        </div>

        <section id="reviews" className="mt-12 scroll-mt-32 border-t border-line pt-10">
          <div className="grid gap-10 md:grid-cols-[300px_1fr]">
            <div>
              <h2 className="text-xl font-bold">Customer reviews</h2>
              <div className="mt-2 flex items-center gap-2"><Stars value={product.rating} size="md" /><span className="text-base font-medium">{product.rating.toFixed(1)} out of 5</span></div>
              <p className="mt-1 text-sm text-muted">{product.ratingCount.toLocaleString('en-IN')} global ratings</p>
              <div className="mt-4 space-y-2">
                {[5, 4, 3, 2, 1].map((st) => {
                  const pct = ratingShare(product.rating, st)
                  return (
                    <div key={st} className="flex items-center gap-3 text-sm">
                      <span className="w-12 text-gold-dark">{st} star</span>
                      <span className="h-4 flex-1 overflow-hidden rounded border border-line bg-mist"><span className="block h-full bg-gold" style={{ width: `${pct}%` }} /></span>
                      <span className="w-9 text-right text-muted">{pct}%</span>
                    </div>
                  )
                })}
              </div>
              <p className="mt-4 text-[11px] text-muted">Sample reviews for demonstration.</p>
            </div>
            <div className="divide-y divide-line">
              {product.reviews.map((r) => (
                <article key={r.id} className="py-5 first:pt-0">
                  <p className="flex items-center gap-2 text-sm"><span className="flex size-7 items-center justify-center rounded-full bg-mist text-xs font-bold">{r.author.charAt(0)}</span>{r.author}</p>
                  <div className="mt-1.5 flex items-center gap-2"><Stars value={r.rating} /><h3 className="text-sm font-bold">{r.title}</h3></div>
                  <p className="mt-1 text-xs text-muted">Reviewed in {r.location} on {formatDate(r.date)}</p>
                  {r.verified && <p className="mt-0.5 text-xs font-semibold text-gold-dark">Verified purchase</p>}
                  <p className="mt-2 text-sm text-ink/85">{r.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {related.length > 0 && (
          <section className="mt-12 border-t border-line pt-10">
            <h2 className="mb-6 text-xl font-bold">You may also like</h2>
            <ProductRail products={related} />
          </section>
        )}
      </div>

      {/* Mobile sticky add-to-cart */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-line bg-paper p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
        <button onClick={() => add(false)} disabled={soldOut} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-gold text-sm font-semibold text-ink disabled:opacity-50"><ShoppingBag className="size-4" /> Add to bag</button>
        <button onClick={() => add(true)} disabled={soldOut} className="flex h-12 flex-1 items-center justify-center rounded-full bg-ink text-sm font-semibold text-paper disabled:opacity-50">Buy now</button>
      </div>
      <div className="h-20 md:hidden" />

      <SizeGuide open={guide} onClose={() => setGuide(false)} category={product.category} />
    </div>
  )
}

/** Approximate star distribution for the demo rating bars (derived from the average). */
function ratingShare(avg: number, star: number) {
  const weights = [1, 2, 3, 4, 5].map((s) => Math.exp(-Math.abs(s - avg) * 1.6))
  const sum = weights.reduce((a, b) => a + b, 0)
  return Math.round((weights[star - 1]! / sum) * 100)
}
