import { Search, X, TrendingUp } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { categoryName } from '../../data/categories'
import { useActiveProducts } from '../../hooks/useStore'
import { searchSuggestions } from '../../services/product.service'
import { cn, formatINR } from '../../utils/format'
import { ProductImage } from '../ui/ProductImage'

const POPULAR = ['Linen shirt', 'Oversized tee', 'Slim jeans', 'Kurta', 'Hoodie', 'Chinos']

export function SearchBox({ className, autoFocus = false, onDone }: { className?: string; autoFocus?: boolean; onDone?: () => void }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const products = useActiveProducts()
  const navigate = useNavigate()
  const box = useRef<HTMLDivElement>(null)
  const suggestions = useMemo(() => searchSuggestions(products, q), [products, q])

  useEffect(() => {
    const onClick = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const go = (path: string) => {
    setOpen(false)
    setQ('')
    onDone?.()
    navigate(path)
  }
  const submit = (term = q) => term.trim() && go(`/search?q=${encodeURIComponent(term.trim())}`)

  return (
    <div ref={box} className={cn('relative', className)}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          if (active >= 0 && suggestions[active]) go(`/product/${suggestions[active].id}`)
          else submit()
        }}
        className="flex h-11 items-center overflow-hidden rounded-lg border-2 border-transparent bg-paper transition-colors focus-within:border-gold"
      >
        <span className="flex h-full items-center border-r border-line bg-mist px-3 text-xs font-medium text-ink/70 max-sm:hidden">All</span>
        <input
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1) }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, suggestions.length - 1)) }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)) }
            if (e.key === 'Escape') setOpen(false)
          }}
          placeholder="Search shirts, jeans, kurtas…"
          aria-label="Search products"
          aria-autocomplete="list"
          aria-expanded={open}
          className="h-full w-full bg-transparent px-3 text-sm text-ink outline-none placeholder:text-muted"
        />
        {q && <button type="button" onClick={() => setQ('')} aria-label="Clear search" className="mr-2 text-muted hover:text-ink"><X className="size-4" /></button>}
        <button type="submit" aria-label="Search" className="flex h-full w-12 shrink-0 items-center justify-center bg-gold text-ink transition-colors hover:bg-gold-dark"><Search className="size-5" /></button>
      </form>
      {open && (
        <div className="absolute inset-x-0 top-full z-50 mt-1 animate-fade-in overflow-hidden rounded-lg border border-line bg-paper text-ink shadow-xl" role="listbox">
          {q.trim().length < 2 ? (
            <div className="p-4">
              <p className="mb-3 flex items-center gap-1.5 text-[10px] font-bold tracking-[0.2em] text-muted uppercase"><TrendingUp className="size-3.5" /> Popular searches</p>
              <div className="flex flex-wrap gap-2">
                {POPULAR.map((t) => <button key={t} type="button" onClick={() => submit(t)} className="chip">{t}</button>)}
              </div>
            </div>
          ) : suggestions.length ? (
            <>
              {suggestions.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  role="option"
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(`/product/${p.id}`)}
                  className={cn('flex w-full items-center gap-3 px-3 py-2 text-left', i === active && 'bg-mist')}
                >
                  <ProductImage src={p.images[0]} alt={p.name} width={96} className="size-12 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{p.name}</span>
                    <span className="text-xs text-muted">{categoryName(p.category)}</span>
                  </span>
                  <span className="text-sm font-semibold">{formatINR(p.price)}</span>
                </button>
              ))}
              <button type="button" onClick={() => submit()} className="w-full border-t border-line px-4 py-3 text-left text-xs font-bold tracking-[0.16em] text-gold-dark uppercase hover:bg-mist">
                See all results for “{q.trim()}”
              </button>
            </>
          ) : (
            <p className="p-4 text-sm text-muted">No products match “{q}”. Try “shirt”, “jeans” or “kurta”.</p>
          )}
        </div>
      )}
    </div>
  )
}
