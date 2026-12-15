import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

type Tone = 'success' | 'error' | 'info'
interface Toast { id: number; tone: Tone; message: string; action?: { label: string; to: string } }
interface ToastApi { show: (message: string, tone?: Tone, action?: Toast['action']) => void }

const Ctx = createContext<ToastApi>({ show: () => {} })
export const useToast = () => useContext(Ctx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const dismiss = (id: number) => setToasts((t) => t.filter((x) => x.id !== id))
  const show = useCallback<ToastApi['show']>((message, tone = 'success', action) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t.slice(-2), { id, tone, message, action }])
    setTimeout(() => dismiss(id), 3800)
  }, [])
  const Icon = { success: CheckCircle2, error: AlertCircle, info: Info }
  return (
    <Ctx.Provider value={{ show }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[100] flex flex-col items-center gap-2 px-4 md:bottom-6" aria-live="polite">
        {toasts.map((t) => {
          const I = Icon[t.tone]
          return (
            <div key={t.id} role="status" className="pointer-events-auto flex w-full max-w-md animate-fade-up items-center gap-3 bg-ink px-4 py-3 text-sm text-paper shadow-2xl">
              <I className={t.tone === 'error' ? 'size-5 shrink-0 text-red-400' : 'size-5 shrink-0 text-gold'} />
              <span className="flex-1">{t.message}</span>
              {t.action && <Link to={t.action.to} onClick={() => dismiss(t.id)} className="text-xs font-bold tracking-widest text-gold uppercase">{t.action.label}</Link>}
              <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="text-paper/60 hover:text-paper"><X className="size-4" /></button>
            </div>
          )
        })}
      </div>
    </Ctx.Provider>
  )
}
