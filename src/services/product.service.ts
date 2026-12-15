import { NAV_COLLECTIONS } from '../data/categories'
import { DEMO_PRODUCTS } from '../data/products'
import type { CategorySlug, Product, Size } from '../types'
import { discountPercent } from '../utils/format'
import { read, write } from './storage'

export const PRODUCTS_KEY = 'products'

export function getProducts(): Product[] {
  return read<Product[]>(PRODUCTS_KEY, DEMO_PRODUCTS)
}

export function getActiveProducts(): Product[] {
  return getProducts().filter((p) => p.active)
}

export function getProduct(id: string): Product | undefined {
  return getProducts().find((p) => p.id === id)
}

export function saveProduct(product: Product) {
  const list = getProducts()
  const i = list.findIndex((p) => p.id === product.id)
  const next = i >= 0 ? list.map((p) => (p.id === product.id ? product : p)) : [product, ...list]
  write(PRODUCTS_KEY, next)
}

export function deleteProduct(id: string) {
  write(PRODUCTS_KEY, getProducts().filter((p) => p.id !== id))
}

export function nextProductId(category: CategorySlug): string {
  const prefix: Record<CategorySlug, string> = {
    'casual-shirts': 'CS', 'formal-shirts': 'FS', 'oversized-tshirts': 'OT', 'polo-tshirts': 'PO', jeans: 'JN',
    'formal-trousers': 'FT', 'casual-trousers': 'CT', hoodies: 'HD', jackets: 'JK', 'traditional-wear': 'TW',
  }
  const ids = new Set(getProducts().map((p) => p.id))
  let n = 1000 + getProducts().length
  while (ids.has(`F2-${prefix[category]}-${n}`)) n++
  return `F2-${prefix[category]}-${n}`
}

/** Apply a stock delta for one size (negative to reserve, positive to restore). */
export function adjustStock(changes: { productId: string; size: Size; delta: number }[]) {
  const list = getProducts().map((p) => {
    const mine = changes.filter((c) => c.productId === p.id)
    if (!mine.length) return p
    const stock = { ...p.stock }
    mine.forEach((c) => (stock[c.size] = Math.max(0, (stock[c.size] ?? 0) + c.delta)))
    return { ...p, stock }
  })
  write(PRODUCTS_KEY, list)
}

export const totalStock = (p: Product) => p.sizes.reduce((s, size) => s + (p.stock[size] ?? 0), 0)
export const isNew = (p: Product) => p.tags.includes('new')
export const productDiscount = (p: Product) => discountPercent(p.mrp, p.price)

// ---------- Search / filter / sort (pure) ----------
export type SortKey = 'popular' | 'newest' | 'price-asc' | 'price-desc' | 'discount' | 'rating'

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'popular', label: 'Popularity' },
  { value: 'newest', label: 'Newest arrivals' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'discount', label: 'Better discount' },
  { value: 'rating', label: 'Customer rating' },
]

export interface CatalogFilters {
  q: string
  categories: CategorySlug[]
  sizes: Size[]
  colours: string[]
  minPrice: number | null
  maxPrice: number | null
  minDiscount: number
  minRating: number
  inStockOnly: boolean
  sort: SortKey
}

export const EMPTY_FILTERS: CatalogFilters = {
  q: '', categories: [], sizes: [], colours: [], minPrice: null, maxPrice: null,
  minDiscount: 0, minRating: 0, inStockOnly: false, sort: 'popular',
}

const norm = (s: string) => s.toLowerCase().replace(/[-_]/g, ' ').replace(/t shirt/g, 'tshirt')

export function matchesQuery(p: Product, q: string): boolean {
  const terms = norm(q).split(/\s+/).filter(Boolean)
  if (!terms.length) return true
  const hay = norm([p.name, p.category, p.fabric, p.fit, p.description, p.colours.map((c) => c.name).join(' '), p.id].join(' '))
  return terms.every((t) => hay.includes(t.replace(/s$/, '')))
}

export function collectionProducts(products: Product[], collectionSlug?: string): Product[] {
  const col = NAV_COLLECTIONS.find((c) => c.slug === collectionSlug)
  if (!col || col.slug === 'men') return products
  if (col.rule === 'new') return products.filter(isNew)
  if (col.rule === 'offers') return products.filter((p) => productDiscount(p) >= 40)
  return products.filter((p) => col.categories!.includes(p.category))
}

export function applyFilters(products: Product[], f: CatalogFilters): Product[] {
  const out = products.filter((p) => {
    if (!matchesQuery(p, f.q)) return false
    if (f.categories.length && !f.categories.includes(p.category)) return false
    if (f.sizes.length && !f.sizes.some((s) => p.sizes.includes(s) && (p.stock[s] ?? 0) > 0)) return false
    if (f.colours.length && !p.colours.some((c) => f.colours.includes(c.name))) return false
    if (f.minPrice != null && p.price < f.minPrice) return false
    if (f.maxPrice != null && p.price > f.maxPrice) return false
    if (f.minDiscount && productDiscount(p) < f.minDiscount) return false
    if (f.minRating && p.rating < f.minRating) return false
    if (f.inStockOnly && totalStock(p) === 0) return false
    return true
  })
  const sorters: Record<SortKey, (a: Product, b: Product) => number> = {
    popular: (a, b) => b.popularity - a.popularity,
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    discount: (a, b) => productDiscount(b) - productDiscount(a),
    rating: (a, b) => b.rating - a.rating || b.ratingCount - a.ratingCount,
  }
  return [...out].sort(sorters[f.sort])
}

export function searchSuggestions(products: Product[], q: string, limit = 6): Product[] {
  if (q.trim().length < 2) return []
  return applyFilters(products, { ...EMPTY_FILTERS, q }).slice(0, limit)
}
