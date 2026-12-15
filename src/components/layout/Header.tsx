import { Heart, Menu, Search, ShoppingBag, User, X, ChevronRight, Package, LayoutDashboard, MapPin } from 'lucide-react'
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

  const iconBtn = 'relative flex items-end gap-1.5 whitespace-nowrap rounded-md border border-transparent px-2 py-1.5 text-paper transition-colors hover:border-paper/40'

  return (
    <header className={cn('sticky top-0 z-40 transition-shadow', scrolled && 'shadow-[0_8px_24px_-12px_rgba(0,0,0,0.35)]')}>
      <div className="bg-ink text-paper">
        <div className="container-x flex h-16 items-center gap-2 md:h-[68px] md:gap-4">
          <button className="-ml-1 p-1 lg:hidden" onClick={() => setMenu(true)} aria-label="Open menu"><Menu className="size-6" /></button>
          <Logo light className="shrink-0 rounded-md border border-transparent px-1.5 py-1 hover:border-paper/40" />
          <Link to="/contact" className={cn(iconBtn, 'hidden items-center xl:flex')}>
            <MapPin className="size-5 text-gold" />
            <span className="leading-tight"><span className="block text-[11px] text-paper/70">Delivering across India</span><span className="block text-[13px] font-bold">From Palladam, TN</span></span>
          </Link>
          <SearchBox className="mx-auto hidden w-full max-w-3xl md:block" />
          <nav className="ml-auto flex items-center gap-1 md:gap-2" aria-label="Account">
            <button className={cn(iconBtn, 'md:hidden')} onClick={() => setSearch((s) => !s)} aria-label="Search">
              {search ? <X className="size-[22px]" /> : <Search className="size-[22px]" />}
            </button>
            <Link to={user ? '/account' : '/login'} className={cn(iconBtn, 'max-md:hidden')}>
              <span className="leading-tight"><span className="block text-[11px] text-paper/70">Hello, {user ? user.name.split(' ')[0] : 'sign in'}</span><span className="block text-[13px] font-bold">Account & Orders</span></span>
            </Link>
            <Link to="/wishlist" className={cn(iconBtn, 'max-sm:hidden')} aria-label={`Wishlist, ${wish.length} items`}>
              <span className="relative"><Heart className="size-[22px]" /><CountBadge n={wish.length} /></span><span className="text-[13px] font-bold max-lg:hidden">Wishlist</span>
            </Link>
            <Link to="/cart" className={iconBtn} aria-label={`Bag, ${count} items`}>
              <span className="relative"><ShoppingBag className="size-[26px]" /><CountBadge n={count} /></span><span className="text-[13px] font-bold max-md:hidden">Bag</span>
            </Link>
          </nav>
        </div>
        {search && <div className="container-x animate-fade-in pb-3 md:hidden"><SearchBox autoFocus onDone={() => setSearch(false)} /></div>}
      </div>
      <nav className="bg-[#232323] text-paper" aria-label="Main">
        <div className="container-x no-scrollbar flex items-center gap-1 overflow-x-auto">
          <button onClick={() => setMenu(true)} className="flex shrink-0 items-center gap-1.5 rounded-md border border-transparent px-2 py-2 text-[13px] font-bold hover:border-paper/40"><Menu className="size-4" /> All</button>
          {NAV_COLLECTIONS.map((c) => (
            <NavLink
              key={c.slug}
              to={`/shop/${c.slug}`}
              className={({ isActive }) => cn(
                'shrink-0 rounded-md border border-transparent px-2.5 py-2 text-[13px] font-medium whitespace-nowrap transition-colors hover:border-paper/40',
                c.slug === 'offers' && 'font-bold text-gold',
                isActive && 'border-gold/70',
              )}
            >{c.label}</NavLink>
          ))}
          <Link to="/track" className="ml-auto hidden shrink-0 items-center gap-1.5 px-2.5 py-2 text-[13px] font-medium text-paper/85 hover:text-paper lg:flex"><Package className="size-4" /> Track order</Link>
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
