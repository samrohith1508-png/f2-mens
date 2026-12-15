import { SlidersHorizontal, X, SearchX } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ProductCard } from '../components/product/ProductCard'
import { ProductImage } from '../components/ui/ProductImage'
import { Breadcrumbs, Drawer, EmptyState } from '../components/ui/Primitives'
import { CATEGORIES, NAV_COLLECTIONS, categoryName } from '../data/categories'
import { useActiveProducts } from '../hooks/useStore'
import { applyFilters, collectionProducts, SORT_OPTIONS, type CatalogFilters, type SortKey } from '../services/product.service'
import { ALL_SIZES, type CategorySlug, type Size } from '../types'
import { cn, formatINR } from '../utils/format'

const PRICE_BANDS: { label: string; min: number | null; max: number | null }[] = [
  { label: 'Under ₹999', min: null, max: 999 },
  { label: '₹1,000 – ₹1,499', min: 1000, max: 1499 },
  { label: '₹1,500 – ₹1,999', min: 1500, max: 1999 },
  { label: '₹2,000 – ₹2,999', min: 2000, max: 2999 },
  { label: '₹3,000 & above', min: 3000, max: null },
]
const DISCOUNTS = [10, 20, 30, 40]
const RATINGS = [4.5, 4, 3.5]

function parse(sp: URLSearchParams): CatalogFilters {
  const list = (k: string) => sp.get(k)?.split(',').filter(Boolean) ?? []
  const num = (k: string) => (sp.get(k) ? Number(sp.get(k)) : null)
  return {
    q: sp.get('q') ?? '',
    categories: list('cat') as CategorySlug[],
    sizes: list('size') as Size[],
    colours: list('colour'),
    minPrice: num('min'),
    maxPrice: num('max'),
    minDiscount: Number(sp.get('disc') ?? 0),
    minRating: Number(sp.get('rating') ?? 0),
    inStockOnly: sp.get('stock') === '1',
    sort: (sp.get('sort') as SortKey) || 'popular',
  }
}

function serialise(f: CatalogFilters): Record<string, string> {
  const o: Record<string, string> = {}
  if (f.q) o.q = f.q
  if (f.categories.length) o.cat = f.categories.join(',')
  if (f.sizes.length) o.size = f.sizes.join(',')
  if (f.colours.length) o.colour = f.colours.join(',')
  if (f.minPrice != null) o.min = String(f.minPrice)
  if (f.maxPrice != null) o.max = String(f.maxPrice)
  if (f.minDiscount) o.disc = String(f.minDiscount)
  if (f.minRating) o.rating = String(f.minRating)
  if (f.inStockOnly) o.stock = '1'
  if (f.sort !== 'popular') o.sort = f.sort
  return o
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-b border-line py-5">
      <legend className="mb-3 text-[11px] font-bold tracking-[0.2em] uppercase">{title}</legend>
      {children}
    </fieldset>
  )
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 py-1 text-sm text-ink/80 hover:text-ink">
      <input type="checkbox" checked={checked} onChange={onChange} className="size-4 accent-ink" />
      {children}
    </label>
  )
}

export default function Catalog({ mode }: { mode: 'collection' | 'category' | 'search' }) {
  const { slug } = useParams()
  const [sp, setSp] = useSearchParams()
  const [drawer, setDrawer] = useState(false)
  const all = useActiveProducts()
  const f = useMemo(() => parse(sp), [sp])

  const collection = mode === 'collection' ? NAV_COLLECTIONS.find((c) => c.slug === slug) : undefined
  const category = mode === 'category' ? CATEGORIES.find((c) => c.slug === slug) : undefined

  const base = useMemo(() => {
    if (mode === 'category') return all.filter((p) => p.category === slug)
    if (mode === 'collection') return collectionProducts(all, slug)
    return all
  }, [all, mode, slug])

  const results = useMemo(() => applyFilters(base, f), [base, f])

  const facetCategories = useMemo(() => [...new Set(base.map((p) => p.category))], [base])
  const facetColours = useMemo(() => {
    const m = new Map<string, string>()
    base.forEach((p) => p.colours.forEach((c) => m.set(c.name, c.hex)))
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [base])

  const update = (patch: Partial<CatalogFilters>) => setSp(serialise({ ...f, ...patch }), { replace: true })
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
  const reset = () => setSp(f.q && mode === 'search' ? { q: f.q } : {}, { replace: true })

  const title = mode === 'search' ? (f.q ? `Results for “${f.q}”` : 'Search') : category?.name ?? collection?.title ?? 'Shop'
  const description = mode === 'search' ? '' : category ? `${category.tagline}. Premium ${category.name.toLowerCase()} from F2 MENS.` : collection?.description

  const activeChips: { label: string; clear: () => void }[] = [
    ...f.categories.map((c) => ({ label: categoryName(c), clear: () => update({ categories: f.categories.filter((x) => x !== c) }) })),
    ...f.sizes.map((s) => ({ label: `Size ${s}`, clear: () => update({ sizes: f.sizes.filter((x) => x !== s) }) })),
    ...f.colours.map((c) => ({ label: c, clear: () => update({ colours: f.colours.filter((x) => x !== c) }) })),
    ...(f.minPrice != null || f.maxPrice != null ? [{ label: `${f.minPrice != null ? formatINR(f.minPrice) : '₹0'} – ${f.maxPrice != null ? formatINR(f.maxPrice) : 'Any'}`, clear: () => update({ minPrice: null, maxPrice: null }) }] : []),
    ...(f.minDiscount ? [{ label: `${f.minDiscount}%+ off`, clear: () => update({ minDiscount: 0 }) }] : []),
    ...(f.minRating ? [{ label: `${f.minRating}★ & up`, clear: () => update({ minRating: 0 }) }] : []),
    ...(f.inStockOnly ? [{ label: 'In stock', clear: () => update({ inStockOnly: false }) }] : []),
  ]

  const filters = (
    <div>
      {mode === 'search' && (
        <Group title="Search">
          <input className="input" defaultValue={f.q} key={f.q} placeholder="Search…" onKeyDown={(e) => e.key === 'Enter' && update({ q: (e.target as HTMLInputElement).value })} />
        </Group>
      )}
      {facetCategories.length > 1 && (
        <Group title="Category">
          {facetCategories.map((c) => <Check key={c} checked={f.categories.includes(c)} onChange={() => update({ categories: toggle(f.categories, c) })}>{categoryName(c)}</Check>)}
        </Group>
      )}
      <Group title="Price">
        {PRICE_BANDS.map((b) => {
          const on = f.minPrice === b.min && f.maxPrice === b.max
          return (
            <label key={b.label} className="flex cursor-pointer items-center gap-2.5 py-1 text-sm text-ink/80">
              <input type="radio" name="price" checked={on} onChange={() => update({ minPrice: b.min, maxPrice: b.max })} className="size-4 accent-ink" />{b.label}
            </label>
          )
        })}
        <div className="mt-3 flex items-center gap-2">
          <input type="number" min={0} inputMode="numeric" placeholder="Min ₹" aria-label="Minimum price" defaultValue={f.minPrice ?? ''} key={`min${f.minPrice}`} onBlur={(e) => update({ minPrice: e.target.value ? Number(e.target.value) : null })} className="input px-2 py-2" />
          <span className="text-muted">–</span>
          <input type="number" min={0} inputMode="numeric" placeholder="Max ₹" aria-label="Maximum price" defaultValue={f.maxPrice ?? ''} key={`max${f.maxPrice}`} onBlur={(e) => update({ maxPrice: e.target.value ? Number(e.target.value) : null })} className="input px-2 py-2" />
        </div>
      </Group>
      <Group title="Size">
        <div className="flex flex-wrap gap-2">
          {ALL_SIZES.map((s) => (
            <button key={s} type="button" onClick={() => update({ sizes: toggle(f.sizes, s) })} aria-pressed={f.sizes.includes(s)} className={cn('chip min-w-11 justify-center', f.sizes.includes(s) && 'chip-active')}>{s}</button>
          ))}
        </div>
      </Group>
      <Group title="Colour">
        <div className="grid grid-cols-2 gap-x-2">
          {facetColours.map(([name, hex]) => (
            <Check key={name} checked={f.colours.includes(name)} onChange={() => update({ colours: toggle(f.colours, name) })}>
              <span className="size-3.5 shrink-0 rounded-full border border-line" style={{ background: hex }} />{name}
            </Check>
          ))}
        </div>
      </Group>
      <Group title="Discount">
        {DISCOUNTS.map((d) => (
          <label key={d} className="flex cursor-pointer items-center gap-2.5 py-1 text-sm text-ink/80">
            <input type="radio" name="disc" checked={f.minDiscount === d} onChange={() => update({ minDiscount: d })} className="size-4 accent-ink" />{d}% and above
          </label>
        ))}
      </Group>
      <Group title="Customer rating">
        {RATINGS.map((r) => (
          <label key={r} className="flex cursor-pointer items-center gap-2.5 py-1 text-sm text-ink/80">
            <input type="radio" name="rating" checked={f.minRating === r} onChange={() => update({ minRating: r })} className="size-4 accent-ink" />{r}★ & above
          </label>
        ))}
      </Group>
      <div className="py-5"><Check checked={f.inStockOnly} onChange={() => update({ inStockOnly: !f.inStockOnly })}>Show in-stock only</Check></div>
    </div>
  )

  return (
    <div className="container-x py-6 md:py-10">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, ...(category ? [{ label: 'Men', to: '/shop/men' }] : []), { label: mode === 'search' ? 'Search' : title }]} />
      <div className="mt-4 mb-6 flex flex-col gap-1 md:mb-8">
        <h1 className="h-display text-4xl md:text-5xl">{title}</h1>
        {description && <p className="max-w-2xl text-sm text-muted">{description}</p>}
        <p className="text-xs text-muted">{results.length} {results.length === 1 ? 'product' : 'products'}</p>
      </div>

      {mode === 'collection' && collection?.categories && collection.categories.length > 1 && (
        <div className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4">
          {collection.categories.map((c) => <Link key={c} to={`/category/${c}`} className="chip whitespace-nowrap">{categoryName(c)}</Link>)}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-32">
            <div className="flex items-center justify-between border-b border-ink pb-3">
              <span className="text-xs font-bold tracking-[0.2em] uppercase">Filters</span>
              {activeChips.length > 0 && <button onClick={reset} className="text-xs font-semibold text-gold-dark hover:underline">Reset all</button>}
            </div>
            <div className="max-h-[calc(100vh-11rem)] overflow-y-auto pr-2">{filters}</div>
          </div>
        </aside>

        <div>
          <div className="sticky top-16 z-20 -mx-4 mb-4 flex items-center gap-2 border-b border-line bg-paper/95 px-4 py-2 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:px-0 md:py-0 lg:justify-end">
            <button onClick={() => setDrawer(true)} className="btn-outline flex-1 px-3 py-2.5 text-[11px] lg:hidden">
              <SlidersHorizontal className="size-4" /> Filter {activeChips.length > 0 && `(${activeChips.length})`}
            </button>
            <label className="flex flex-1 items-center gap-2 lg:flex-none">
              <span className="sr-only">Sort by</span>
              <select value={f.sort} onChange={(e) => update({ sort: e.target.value as SortKey })} className="input cursor-pointer py-2.5 text-xs font-semibold tracking-wide uppercase lg:w-60">
                {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>Sort: {o.label}</option>)}
              </select>
            </label>
          </div>

          {activeChips.length > 0 && (
            <div className="mb-5 flex flex-wrap items-center gap-2">
              {activeChips.map((c) => (
                <button key={c.label} onClick={c.clear} className="chip bg-mist">{c.label}<X className="size-3" /></button>
              ))}
              <button onClick={reset} className="text-xs font-semibold text-gold-dark underline-offset-2 hover:underline">Clear all</button>
            </div>
          )}

          {results.length ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 md:grid-cols-3 xl:grid-cols-4 xl:gap-x-6">
              {results.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} />)}
            </div>
          ) : (
            <EmptyState
              icon={<SearchX className="size-9" />}
              title="No matching products"
              text={f.q ? `We couldn’t find anything for “${f.q}” with these filters. Try a different word or clear some filters.` : 'Try removing a filter or two to see more styles.'}
              action={<div className="flex gap-3"><button onClick={reset} className="btn-primary">Reset filters</button><Link to="/shop/men" className="btn-outline">Shop all</Link></div>}
            />
          )}
        </div>
      </div>

      <Drawer
        open={drawer}
        onClose={() => setDrawer(false)}
        title="Filters"
        footer={
          <div className="flex gap-3">
            <button onClick={reset} className="btn-outline flex-1 px-3">Reset</button>
            <button onClick={() => setDrawer(false)} className="btn-primary flex-1 px-3">Show {results.length}</button>
          </div>
        }
      >
        <div className="px-5">{filters}</div>
      </Drawer>
    </div>
  )
}

export function CategoriesPage() {
  return (
    <div className="container-x py-8 md:py-12">
      <h1 className="h-display mb-6 text-4xl md:text-5xl">Shop by category</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-5">
        {CATEGORIES.map((c) => (
          <Link key={c.slug} to={`/category/${c.slug}`} className="group relative block aspect-[4/5] overflow-hidden">
            <ProductImage src={c.image} alt={c.name} width={500} className="absolute inset-0" imgClassName="transition-transform duration-1000 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/80 to-transparent" />
            <div className="absolute bottom-0 p-4 text-paper"><h2 className="h-display text-2xl">{c.name}</h2><p className="text-[11px] tracking-wider text-paper/75 uppercase">{c.tagline}</p></div>
          </Link>
        ))}
      </div>
      <h2 className="h-display mt-12 mb-4 text-3xl">Collections</h2>
      <div className="flex flex-wrap gap-2">
        {NAV_COLLECTIONS.map((c) => <Link key={c.slug} to={`/shop/${c.slug}`} className="chip px-4 py-2.5 text-sm">{c.label}</Link>)}
      </div>
    </div>
  )
}
