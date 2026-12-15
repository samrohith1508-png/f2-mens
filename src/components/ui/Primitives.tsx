import { ChevronRight, X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { cn } from '../../utils/format'

export function SectionHeading({ eyebrow, title, action, className, align = 'left' }: { eyebrow?: string; title: ReactNode; action?: ReactNode; className?: string; align?: 'left' | 'center' }) {
  return (
    <div className={cn('mb-8 flex items-end justify-between gap-4 md:mb-10', align === 'center' && 'flex-col items-center text-center', className)}>
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="text-2xl leading-tight font-bold md:text-[28px]">{title}</h2>
      </div>
      {action}
    </div>
  )
}

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-muted">
      {items.map((it, i) => (
        <span key={i} className="inline-flex items-center gap-1">
          {i > 0 && <ChevronRight className="size-3" />}
          {it.to ? <Link to={it.to} className="hover:text-ink">{it.label}</Link> : <span className="text-ink">{it.label}</span>}
        </span>
      ))}
    </nav>
  )
}

export function Badge({ children, tone = 'dark', className }: { children: ReactNode; tone?: 'dark' | 'gold' | 'light' | 'red'; className?: string }) {
  const tones = { dark: 'bg-ink text-paper', gold: 'bg-gold text-ink', light: 'bg-paper/95 text-ink', red: 'bg-danger text-paper' }
  return <span className={cn('inline-block rounded-sm px-2 py-0.5 text-[11px] font-bold', tones[tone], className)}>{children}</span>
}

export function DemoNotice({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-start gap-2 border border-gold/40 bg-gold-soft/50 px-3 py-2 text-xs leading-relaxed text-ink/80', className)}>
      <span className="mt-px shrink-0 bg-gold px-1.5 py-0.5 text-[9px] font-bold tracking-widest text-ink uppercase">Demo</span>
      <span>{children}</span>
    </div>
  )
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-20 text-center animate-fade-up">
      <div className="mb-5 flex size-20 items-center justify-center rounded-full bg-mist text-gold">{icon}</div>
      <h2 className="h-display mb-2 text-3xl">{title}</h2>
      {text && <p className="mb-6 max-w-sm text-sm text-muted">{text}</p>}
      {action}
    </div>
  )
}

export function QuantityStepper({ value, onChange, min = 1, max = 10, size = 'md' }: { value: number; onChange: (v: number) => void; min?: number; max?: number; size?: 'sm' | 'md' }) {
  const btn = cn('flex items-center justify-center text-lg transition-colors hover:bg-mist disabled:opacity-30', size === 'sm' ? 'size-8' : 'size-11')
  return (
    <div className="inline-flex items-center border border-line">
      <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Decrease quantity">−</button>
      <span className={cn('min-w-8 text-center text-sm font-semibold tabular-nums', size === 'md' && 'min-w-10')} aria-live="polite">{value}</span>
      <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity">+</button>
    </div>
  )
}

function useLockScroll(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])
}

export function Drawer({ open, onClose, side = 'right', title, children, footer }: { open: boolean; onClose: () => void; side?: 'left' | 'right'; title?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  useLockScroll(open, onClose)
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[90]" role="dialog" aria-modal="true">
      <div className="absolute inset-0 animate-fade-in bg-ink/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className={cn('absolute top-0 flex h-full w-[88%] max-w-sm flex-col bg-paper shadow-2xl', side === 'right' ? 'right-0 animate-slide-in-right' : 'left-0 animate-slide-in-left')}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="text-sm font-bold tracking-[0.16em] uppercase">{title}</div>
          <button onClick={onClose} aria-label="Close" className="p-1 hover:text-gold"><X className="size-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="border-t border-line p-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; wide?: boolean }) {
  useLockScroll(open, onClose)
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[95] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <div className="absolute inset-0 animate-fade-in bg-ink/50" onClick={onClose} />
      <div className={cn('relative max-h-[90vh] w-full animate-fade-up overflow-y-auto rounded-t-2xl bg-paper shadow-2xl sm:rounded-2xl', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-mist px-6 py-3.5">
          <h3 className="text-lg font-bold">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="p-1 hover:text-gold"><X className="size-5" /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

export function Field({ label, error, children, hint, className }: { label: string; error?: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('block', className)}>
      <span className="label">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs text-danger" role="alert">{error}</span> : hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
    </label>
  )
}
