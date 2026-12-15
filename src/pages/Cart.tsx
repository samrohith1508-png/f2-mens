import { ArrowLeft, ArrowRight, Heart, ShoppingBag, Tag, Trash2, X, Truck } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { OrderSummary } from '../components/product/OrderSummary'
import { Price } from '../components/ui/Price'
import { EmptyState, QuantityStepper } from '../components/ui/Primitives'
import { ProductImage } from '../components/ui/ProductImage'
import { useToast } from '../context/ToastContext'
import { useCart, useCoupons, useStoreSettings } from '../hooks/useStore'
import { applyCoupon, changeSize, removeFromCart, setQuantity } from '../services/cart.service'
import { evaluateCoupon, isExpired } from '../services/coupon.service'
import { toggleWishlist, isWishlisted } from '../services/wishlist.service'
import type { Size } from '../types'
import { cn, formatINR } from '../utils/format'

export default function Cart() {
  const { items, breakdown, coupon } = useCart()
  const coupons = useCoupons()
  const settings = useStoreSettings()
  const toast = useToast()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState('')

  if (!items.length) {
    return <EmptyState icon={<ShoppingBag className="size-9" />} title="Your bag is empty" text="Looks like you haven’t added anything yet. Explore our latest arrivals." action={<div className="flex gap-3"><Link to="/shop/new-arrivals" className="btn-primary">Shop new arrivals</Link><Link to="/wishlist" className="btn-outline">Wishlist</Link></div>} />
  }

  const problems = items.filter((i) => i.available < i.quantity || !i.product.active)
  const toFree = settings.freeDeliveryThreshold - breakdown.subtotal
  const apply = (c = code) => {
    const r = evaluateCoupon(c, breakdown.subtotal)
    if (!r.ok) return setCodeError(r.error)
    applyCoupon(r.coupon.code)
    setCode('')
    setCodeError('')
    toast.show(`${r.coupon.code} applied. You saved ${formatINR(r.discount)}`)
  }
  const available = coupons.filter((c) => c.active && !isExpired(c))

  return (
    <div className="container-x py-6 md:py-10">
      <div className="mb-6 flex items-end justify-between">
        <h1 className="h-display text-4xl md:text-5xl">Shopping bag <span className="text-2xl text-muted">({breakdown.itemCount})</span></h1>
        <Link to="/shop/men" className="hidden items-center gap-2 text-xs font-bold tracking-[0.16em] uppercase hover:text-gold-dark md:flex"><ArrowLeft className="size-4" /> Continue shopping</Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div>
          {toFree > 0 ? (
            <div className="mb-4 border border-line bg-mist p-4">
              <p className="flex items-center gap-2 text-sm"><Truck className="size-4 text-gold" /> Add <strong>{formatINR(toFree)}</strong> more for <strong>FREE delivery</strong></p>
              <div className="mt-2 h-1 bg-line"><div className="h-full bg-gold transition-all duration-500" style={{ width: `${Math.min(100, (breakdown.subtotal / settings.freeDeliveryThreshold) * 100)}%` }} /></div>
            </div>
          ) : (
            <p className="mb-4 flex items-center gap-2 border border-success/30 bg-success/5 p-3 text-sm text-success"><Truck className="size-4" /> Yay! Your order qualifies for FREE delivery.</p>
          )}

          {problems.length > 0 && <p className="mb-4 border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">Some items in your bag have limited stock. Please update them before checkout.</p>}

          <ul className="divide-y divide-line border-y border-line">
            {items.map((i) => (
              <li key={i.key} className="flex gap-4 py-5">
                <Link to={`/product/${i.product.id}`} className="w-24 shrink-0 md:w-32"><ProductImage src={i.product.images[0]} alt={i.product.name} width={260} className="aspect-[3/4]" /></Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <Link to={`/product/${i.product.id}`} className="line-clamp-2 text-sm font-semibold hover:text-gold-dark md:text-base">{i.product.name}</Link>
                    <button onClick={() => { removeFromCart(i.key); toast.show('Removed from bag') }} aria-label={`Remove ${i.product.name}`} className="p-1 text-muted hover:text-danger"><X className="size-5" /></button>
                  </div>
                  <p className="mt-1 text-xs text-muted">Colour: <span className="text-ink">{i.colour}</span></p>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-1.5 text-xs">
                      <span className="text-muted">Size</span>
                      <select value={i.size} onChange={(e) => changeSize(i.key, e.target.value as Size)} className="border border-line bg-paper px-2 py-1.5 text-xs font-semibold">
                        {i.product.sizes.map((s) => <option key={s} value={s} disabled={(i.product.stock[s] ?? 0) === 0}>{s}{(i.product.stock[s] ?? 0) === 0 ? ' (sold out)' : ''}</option>)}
                      </select>
                    </label>
                    <QuantityStepper size="sm" value={i.quantity} max={Math.max(1, Math.min(10, i.available))} onChange={(q) => setQuantity(i.key, q)} />
                  </div>
                  {i.available < i.quantity && <p className="mt-1.5 text-xs text-danger">{i.available === 0 ? `Size ${i.size} is now sold out. Choose another size or remove.` : `Only ${i.available} left. Please reduce the quantity.`}</p>}
                  <div className="mt-auto flex items-end justify-between pt-3">
                    <Price price={i.product.price * i.quantity} mrp={i.product.mrp * i.quantity} />
                    <button
                      onClick={() => {
                        if (!isWishlisted(i.product.id)) toggleWishlist(i.product.id)
                        removeFromCart(i.key)
                        toast.show('Moved to wishlist')
                      }}
                      className="hidden items-center gap-1 text-xs font-semibold text-muted hover:text-ink sm:flex"
                    ><Heart className="size-3.5" /> Move to wishlist</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <Link to="/shop/men" className="mt-6 inline-flex items-center gap-2 text-xs font-bold tracking-[0.16em] uppercase hover:text-gold-dark md:hidden"><ArrowLeft className="size-4" /> Continue shopping</Link>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-32 lg:self-start">
          <div className="border border-line p-5">
            <p className="label flex items-center gap-2"><Tag className="size-4" /> Apply coupon</p>
            {breakdown.couponCode ? (
              <div className="flex items-center justify-between border border-dashed border-success bg-success/5 px-3 py-2.5">
                <span className="text-sm"><strong className="font-mono">{breakdown.couponCode}</strong> applied</span>
                <button onClick={() => applyCoupon(null)} className="inline-flex items-center gap-1 text-xs font-semibold text-danger"><Trash2 className="size-3.5" /> Remove</button>
              </div>
            ) : (
              <>
                {coupon && breakdown.couponError && <p className="mb-2 text-xs text-danger">{coupon}: {breakdown.couponError}</p>}
                <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); apply() }}>
                  <input value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setCodeError('') }} placeholder="Enter coupon code" aria-label="Coupon code" className={cn('input py-2.5 font-mono uppercase', codeError && 'input-error')} />
                  <button className="btn-primary px-4 py-2.5" disabled={!code.trim()}>Apply</button>
                </form>
                {codeError && <p className="mt-2 text-xs text-danger" role="alert">{codeError}</p>}
                {available.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {available.map((c) => (
                      <button key={c.code} onClick={() => apply(c.code)} className="flex w-full items-center justify-between border border-dashed border-line px-3 py-2 text-left hover:border-gold">
                        <span><span className="font-mono text-xs font-bold">{c.code}</span><span className="block text-[11px] text-muted">{c.description}</span></span>
                        <span className="text-[11px] font-bold text-gold-dark uppercase">Apply</span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
          <div className="border border-line p-5">
            <OrderSummary b={breakdown} />
            <button onClick={() => navigate('/checkout')} disabled={problems.length > 0} className="btn-primary mt-5 w-full py-4">Proceed to checkout <ArrowRight className="size-4" /></button>
            <Link to="/shop/men" className="mt-3 block text-center text-xs font-semibold text-muted hover:text-ink">Continue shopping</Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
