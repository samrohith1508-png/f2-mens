import { BackButton } from '../components/layout/BackButton'
import { ExternalLink, LayoutDashboard, LogOut, Menu, MessageSquare, Package, Settings, ShoppingCart, TicketPercent, Users } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Logo } from '../components/ui/Logo'
import { Drawer } from '../components/ui/Primitives'
import { useOrders } from '../hooks/useStore'
import { adminLogout, isAdminLoggedIn } from '../services/auth.service'
import { cn } from '../utils/format'

const NAV = [
  { to: '/admin', label: 'Dashboard', Icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', Icon: ShoppingCart },
  { to: '/admin/products', label: 'Products', Icon: Package },
  { to: '/admin/customers', label: 'Customers', Icon: Users },
  { to: '/admin/coupons', label: 'Coupons', Icon: TicketPercent },
  { to: '/admin/whatsapp', label: 'WhatsApp', Icon: MessageSquare },
  { to: '/admin/settings', label: 'Settings', Icon: Settings },
]

export function AdminLayout() {
  const loc = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const pending = useOrders().filter((o) => o.status === 'awaiting_confirmation').length
  if (!isAdminLoggedIn()) return <Navigate to={`/admin/login?next=${encodeURIComponent(loc.pathname)}`} replace />

  const nav = (
    <nav className="flex flex-col gap-1 p-3">
      {NAV.map(({ to, label, Icon, end }) => (
        <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => cn('flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors', isActive ? 'bg-gold text-ink' : 'text-paper/70 hover:bg-paper/5 hover:text-paper')}>
          <Icon className="size-4" />{label}
          {label === 'Orders' && pending > 0 && <span className="ml-auto rounded-full bg-danger px-2 py-0.5 text-[10px] font-bold text-paper">{pending}</span>}
        </NavLink>
      ))}
      <div className="my-3 border-t border-paper/10" />
      <a href={import.meta.env.BASE_URL} target="_blank" rel="noreferrer" className="flex items-center gap-3 px-3 py-2.5 text-sm text-paper/70 hover:text-paper"><ExternalLink className="size-4" /> View store</a>
      <button onClick={() => { adminLogout(); navigate('/admin/login') }} className="flex items-center gap-3 px-3 py-2.5 text-left text-sm text-paper/70 hover:text-paper"><LogOut className="size-4" /> Log out</button>
    </nav>
  )

  return (
    <div className="min-h-screen bg-[#f3f3f1] xl:grid xl:grid-cols-[240px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col bg-ink xl:flex">
        <div className="flex items-center gap-2 border-b border-paper/10 px-5 py-5"><Logo light to="/admin" /><span className="ml-auto rounded bg-gold/15 px-1.5 py-0.5 text-[9px] font-bold tracking-widest text-gold uppercase">Admin</span></div>
        {nav}
        <p className="mt-auto p-5 text-[11px] leading-relaxed text-paper/40">Demo admin · data stored in this browser. Production needs server-side auth & roles.</p>
      </aside>
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-ink px-4 py-3 xl:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open admin menu" className="text-paper"><Menu className="size-6" /></button>
        <Logo light to="/admin" />
        <span className="ml-auto bg-gold/15 px-1.5 py-0.5 text-[9px] font-bold tracking-widest text-gold uppercase">Admin</span>
      </header>
      <Drawer open={open} onClose={() => setOpen(false)} side="left" title="Admin">
        <div className="min-h-full bg-ink">{nav}</div>
      </Drawer>
      <main key={loc.pathname} className="min-w-0 animate-fade-in p-4 md:p-8">{loc.pathname !== '/admin' && <BackButton fallback={loc.pathname.replace(/\/(edit|new)$/, '').replace(/\/[^/]+$/, '') || '/admin'} className="mb-4 print:hidden" />}<Outlet /></main>
    </div>
  )
}

export function AdminPageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-2xl font-bold md:text-[28px]">{title}</h1>{subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}</div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}
