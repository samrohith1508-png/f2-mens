import { Heart, Home, LayoutGrid, ShoppingBag, User } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useCart, useCurrentUser, useWishlist } from '../../hooks/useStore'
import { cn } from '../../utils/format'

/** App-style bottom navigation on phones. */
export function MobileTabBar() {
  const { count } = useCart()
  const wish = useWishlist()
  const user = useCurrentUser()
  const tabs = [
    { to: '/', label: 'Home', Icon: Home, end: true },
    { to: '/categories', label: 'Shop', Icon: LayoutGrid },
    { to: '/wishlist', label: 'Wishlist', Icon: Heart, n: wish.length },
    { to: '/cart', label: 'Bag', Icon: ShoppingBag, n: count },
    { to: user ? '/account' : '/login', label: user ? 'Account' : 'Login', Icon: User },
  ]
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Mobile">
      <div className="grid grid-cols-5">
        {tabs.map(({ to, label, Icon, n, end }) => (
          <NavLink key={label} to={to} end={end} className={({ isActive }) => cn('relative flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold tracking-wide', isActive ? 'text-ink' : 'text-muted')}>
            {({ isActive }) => (
              <>
                {isActive && <span className="absolute top-0 h-0.5 w-8 bg-gold" />}
                <span className="relative">
                  <Icon className={cn('size-5', isActive && 'stroke-[2.4]')} />
                  {!!n && <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[9px] font-bold text-ink">{n}</span>}
                </span>
                {label}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
