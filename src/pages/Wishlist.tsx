import { Heart, ShoppingBag, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Price } from '../components/ui/Price'
import { EmptyState, Modal } from '../components/ui/Primitives'
import { ProductImage } from '../components/ui/ProductImage'
import { useToast } from '../context/ToastContext'
import { useActiveProducts, useWishlist } from '../hooks/useStore'
import { addToCart } from '../services/cart.service'
import { totalStock } from '../services/product.service'
import { removeFromWishlist } from '../services/wishlist.service'
import type { Product, Size } from '../types'
import { cn } from '../utils/format'

function MoveToCart({ product, onClose }: { product: Product; onClose: () => void }) {
  const [size, setSize] = useState<Size | null>(null)
  const [colour, setColour] = useState(product.colours.length === 1 ? product.colours[0]!.name : '')
  const [err, setErr] = useState('')
  const toast = useToast()
  return (
    <Modal open onClose={onClose} title="Select size & colour">
      <div className="flex gap-4">
        <ProductImage src={product.images[0]} alt={product.name} width={200} className="aspect-[3/4] w-24 shrink-0" />
        <div><p className="font-semibold">{product.name}</p><Price price={product.price} mrp={product.mrp} className="mt-1" /></div>
      </div>
      <p className="label mt-6">Colour</p>
      <div className="flex flex-wrap gap-2">
        {product.colours.map((c) => <button key={c.name} onClick={() => setColour(c.name)} className={cn('chip', colour === c.name && 'chip-active')}><span className="size-3 rounded-full border border-line" style={{ background: c.hex }} />{c.name}</button>)}
      </div>
      <p className="label mt-5">Size</p>
      <div className="flex flex-wrap gap-2">
        {product.sizes.map((s) => <button key={s} disabled={(product.stock[s] ?? 0) === 0} onClick={() => setSize(s)} className={cn('chip min-w-12 justify-center py-2.5', size === s && 'chip-active', (product.stock[s] ?? 0) === 0 && 'opacity-40 line-through')}>{s}</button>)}
      </div>
      {err && <p className="mt-3 text-xs text-danger" role="alert">{err}</p>}
      <button
        className="btn-primary mt-6 w-full"
        onClick={() => {
          if (!colour) return setErr('Please select a colour')
          if (!size) return setErr('Please select a size')
          const r = addToCart(product, size, colour, 1)
          if (!r.ok) return setErr(r.message)
          removeFromWishlist(product.id)
          toast.show('Moved to bag', 'success', { label: 'View bag', to: '/cart' })
          onClose()
        }}
      >Move to bag</button>
    </Modal>
  )
}

export default function Wishlist() {
  const ids = useWishlist()
  const products = useActiveProducts()
  const items = ids.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => !!p)
  const [moving, setMoving] = useState<Product | null>(null)
  const toast = useToast()

  if (!items.length) {
    return <EmptyState icon={<Heart className="size-9" />} title="Your wishlist is empty" text="Tap the heart on any product to save it here for later." action={<Link to="/shop/men" className="btn-primary">Discover styles</Link>} />
  }

  return (
    <div className="container-x py-6 md:py-10">
      <h1 className="h-display mb-8 text-4xl md:text-5xl">Wishlist <span className="text-2xl text-muted">({items.length})</span></h1>
      <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 md:grid-cols-3 lg:grid-cols-5">
        {items.map((p) => (
          <div key={p.id} className="group">
            <div className="relative">
              <Link to={`/product/${p.id}`}><ProductImage src={p.images[0]} alt={p.name} width={420} className="aspect-[3/4]" /></Link>
              <button onClick={() => { removeFromWishlist(p.id); toast.show('Removed from wishlist') }} aria-label={`Remove ${p.name}`} className="absolute top-2 right-2 flex size-8 items-center justify-center rounded-full bg-paper/90 hover:text-danger"><X className="size-4" /></button>
            </div>
            <Link to={`/product/${p.id}`} className="mt-3 line-clamp-1 block text-sm font-semibold">{p.name}</Link>
            <Price price={p.price} mrp={p.mrp} className="mt-1" />
            <button disabled={totalStock(p) === 0} onClick={() => setMoving(p)} className="btn-outline mt-3 w-full px-2 py-2.5 text-[11px]">
              <ShoppingBag className="size-3.5" /> {totalStock(p) === 0 ? 'Sold out' : 'Move to bag'}
            </button>
          </div>
        ))}
      </div>
      {moving && <MoveToCart product={moving} onClose={() => setMoving(null)} />}
    </div>
  )
}
