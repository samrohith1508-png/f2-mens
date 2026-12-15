import { Link } from 'react-router-dom'
import { categoryName } from '../../data/categories'
import { totalStock } from '../../services/product.service'
import type { Product } from '../../types'
import { cn, discountPercent } from '../../utils/format'
import { Price } from '../ui/Price'
import { Badge } from '../ui/Primitives'
import { ProductImage } from '../ui/ProductImage'
import { Stars } from '../ui/Stars'
import { WishlistButton } from './WishlistButton'

export function ProductCard({ product, className, priority = false }: { product: Product; className?: string; priority?: boolean }) {
  const stock = totalStock(product)
  const tag = product.tags.includes('new') ? 'New' : product.tags.includes('bestseller') ? 'Bestseller' : product.tags.includes('exclusive') ? 'Exclusive' : product.tags.includes('trending') ? 'Trending' : null
  return (
    <Link to={`/product/${product.id}`} className={cn('group block', className)}>
      <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-mist">
        <ProductImage src={product.images[0]} alt={product.name} width={520} eager={priority} className="absolute inset-0" imgClassName="transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]" />
        {product.images[1] && (
          <ProductImage src={product.images[1]} alt={product.name} width={520} className="absolute inset-0 opacity-0 transition-opacity duration-700 group-hover:opacity-100 max-md:hidden" />
        )}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {tag && <Badge tone={tag === 'New' ? 'gold' : 'dark'} className="rounded-sm">{tag}</Badge>}
          {stock === 0 ? <Badge tone="light">Sold out</Badge> : stock <= 5 ? <Badge tone="red">Only {stock} left</Badge> : null}
        </div>
        <WishlistButton productId={product.id} name={product.name} className="absolute top-2.5 right-2.5 size-9 rounded-full bg-paper/90 shadow-sm backdrop-blur hover:bg-paper" />
        {product.mrp > product.price && discountPercent(product.mrp, product.price) >= 30 && (
          <span className="absolute bottom-2.5 left-2.5 rounded-sm bg-danger px-1.5 py-0.5 text-[11px] font-bold text-paper">Limited time deal</span>
        )}
      </div>
      <div className="pt-2.5">
        <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">F2 MENS · {categoryName(product.category)}</p>
        <h3 className="mt-0.5 line-clamp-2 text-[14px] leading-snug font-medium text-ink group-hover:text-gold-dark">{product.name}</h3>
        <Price price={product.price} mrp={product.mrp} className="mt-1" />
        <div className="mt-1 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 text-xs"><Stars value={product.rating} /><span className="text-gold-dark">{product.ratingCount.toLocaleString('en-IN')}</span></span>
          <span className="flex gap-1">
            {product.colours.slice(0, 4).map((c) => (
              <span key={c.name} title={c.name} className="size-3 rounded-full border border-line" style={{ background: c.hex }} />
            ))}
          </span>
        </div>
      </div>
    </Link>
  )
}

export function ProductRail({ products }: { products: Product[] }) {
  return (
    <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:px-0">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-auto" />
      ))}
    </div>
  )
}
