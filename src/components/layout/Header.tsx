import { Heart, Menu, Search, ShoppingBag, User, X, ChevronRight, Package, LayoutDashboard } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { CATEGORIES, NAV_COLLECTIONS } from '../../data/categories'
import { useCart, useCurrentUser, useStoreSettings, useWishlist } from '../../hooks/useStore'
import { cn } from '../../utils/format'
import { Logo } from '../ui/Logo'
import { Drawer } from '../ui/Primitives'
import { SearchBox } from './SearchBox'

function CountBadge({ n }: { n: number }) {
  if (!n) return null
  return <span key={n} className="absolute -top-1.5 -right-2 flex h-[18px] min-w-[18px] animate-fade-in items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-ink">{n > 99 ? '99+' : n}</span>
}

export function AnnouncementBar() {
  const { announcement } = useStoreSettings()
  const parts = announcement.split('·').map((s) => s.trim()).filter(Boolean)
  return (
    <div className="overflow-hidden bg-ink py-2 text-[11px] font-medium tracking-[0.18em] text-paper uppercase">
      <div className="flex w-max animate-marquee gap-12 whitespace-nowrap hover:[animation-play-state:paused]">
        {[...parts, ...parts, ...parts, ...parts].map((p, i) => (
          <span key={i} className="flex items-center gap-12">{p}<span className="text-gold">✦</span></span>
        ))}
      </div>
    </div>
  )
}

export function Header() {
  const { count } = useCart()
  const wish = useWishlist()
  const user = useCurrentUser()
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const loc = useLocation()

  useEffect(() => { setMenu(false); setSearch(false) }, [loc.pathname, loc.search])
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  const iconBtn = 'relative flex flex-col items-center gap-0.5 text-[10px] font-semibold tracking-wider text-ink uppercase transition-colors hover:text-gold-dark'

  return (
    <header className={cn('sticky top-0 z-40 bg-paper/95 backdrop-blur transition-shadow', scrolled && 'shadow-[0_1px_0_#e7e5e0,0_8px_24px_-12px_rgba(0,0,0,0.12)]')}>
      <div className="container-x flex h-16 items-center gap-4 md:h-20 md:gap-8">
        <button className="-ml-1 p-1 lg:hidden" onClick={() => setMenu(true)} aria-label="Open menu"><Menu className="size-6" /></button>
        <Logo />
        <SearchBox className="mx-auto hidden w-full max-w-xl md:block" />
        <nav className="ml-auto flex items-center gap-5 md:gap-7" aria-label="Account">
          <button className={cn(iconBtn, 'md:hidden')} onClick={() => setSearch((s) => !s)} aria-label="Search">
            {search ? <X className="size-[22px]" /> : <Search className="size-[22px]" />}
          </button>
          <Link to={user ? '/account' : '/login'} className={cn(iconBtn, 'max-md:hidden')}>
            <User className="size-[22px]" /><span>{user ? user.name.split(' ')[0] : 'Login'}</span>
          </Link>
          <Link to="/wishlist" className={cn(iconBtn, 'max-sm:hidden')} aria-label={`Wishlist, ${wish.length} items`}>
            <span className="relative"><Heart className="size-[22px]" /><CountBadge n={wish.length} /></span><span className="max-md:hidden">Wishlist</span>
          </Link>
          <Link to="/cart" className={iconBtn} aria-label={`Bag, ${count} items`}>
            <span className="relative"><ShoppingBag className="size-[22px]" /><CountBadge n={count} /></span><span className="max-md:hidden">Bag</span>
          </Link>
        </nav>
      </div>
      {search && <div className="container-x animate-fade-in pb-3 md:hidden"><SearchBox autoFocus onDone={() => setSearch(false)} /></div>}
      <nav className="hidden border-t border-line lg:block" aria-label="Main">
        <div className="container-x no-scrollbar flex items-center justify-center gap-8 overflow-x-auto">
          {NAV_COLLECTIONS.map((c) => (
            <NavLink
              key={c.slug}
              to={`/shop/${c.slug}`}
              className={({ isActive }) => cn(
                'relative py-3.5 text-[12px] font-semibold tracking-[0.16em] whitespace-nowrap uppercase transition-colors hover:text-gold-dark',
                c.slug === 'offers' && 'text-danger',
                isActive && 'after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-gold',
              )}
            >{c.label}</NavLink>
          ))}
        </div>
      </nav>

      <Drawer open={menu} onClose={() => setMenu(false)} side="left" title={<Logo />}>
        <div className="p-5">
          <Link to={user ? '/account' : '/login'} className="mb-5 flex items-center gap-3 bg-mist p-4">
            <span className="flex size-10 items-center justify-center rounded-full bg-ink text-paper"><User className="size-5" /></span>
            <span className="flex-1 text-sm"><span className="block font-semibold">{user ? `Hi, ${user.name.split(' ')[0]}` : 'Login / Register'}</span><span className="text-xs text-muted">{user ? 'Orders, addresses & settings' : 'Track orders and save addresses'}</span></span>
            <ChevronRight className="size-4 text-muted" />
          </Link>
          <p className="eyebrow mb-2">Shop</p>
          {NAV_COLLECTIONS.map((c) => (
            <Link key={c.slug} to={`/shop/${c.slug}`} className={cn('flex items-center justify-between border-b border-line py-3.5 text-sm font-semibold tracking-wide uppercase', c.slug === 'offers' && 'text-danger')}>
              {c.label}<ChevronRight className="size-4 text-muted" />
            </Link>
          ))}
          <p className="eyebrow mt-6 mb-2">Categories</p>
          <div className="grid grid-cols-2 gap-2">
            {CATEGORIES.map((c) => <Link key={c.slug} to={`/category/${c.slug}`} className="bg-mist px-3 py-2.5 text-xs font-medium">{c.name}</Link>)}
          </div>
          <div className="mt-6 space-y-3 text-sm">
            <Link to="/wishlist" className="flex items-center gap-3"><Heart className="size-4" /> Wishlist</Link>
            <Link to="/track" className="flex items-center gap-3"><Package className="size-4" /> Track order</Link>
            <Link to="/admin" className="flex items-center gap-3 text-muted"><LayoutDashboard className="size-4" /> Store admin</Link>
          </div>
        </div>
      </Drawer>
    </header>
  )
}
