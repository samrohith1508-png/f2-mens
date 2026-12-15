import { Lock } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Logo } from '../../components/ui/Logo'
import { DemoNotice, Field } from '../../components/ui/Primitives'
import { DEMO_ADMIN } from '../../config/site'
import { adminLogin, isAdminLoggedIn } from '../../services/auth.service'
import { cn } from '../../utils/format'

export default function AdminLogin() {
  const [u, setU] = useState('')
  const [p, setP] = useState('')
  const [err, setErr] = useState('')
  const [sp] = useSearchParams()
  const navigate = useNavigate()
  const next = sp.get('next') ?? '/admin'
  if (isAdminLoggedIn()) return <Navigate to={next} replace />
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-4">
      <div className="w-full max-w-sm animate-fade-up rounded-2xl bg-paper p-8 shadow-2xl">
        <Logo />
        <h1 className="mt-6 text-2xl font-bold">Store admin</h1>
        <p className="mb-6 text-sm text-muted">Sign in to manage products, orders and WhatsApp.</p>
        <form noValidate className="space-y-4" onSubmit={(e) => {
          e.preventDefault()
          if (adminLogin(u, p)) navigate(next, { replace: true })
          else setErr('Incorrect username or password')
        }}>
          <Field label="Username"><input value={u} autoComplete="username" onChange={(e) => { setU(e.target.value); setErr('') }} className={cn('input', err && 'input-error')} /></Field>
          <Field label="Password"><input type="password" autoComplete="current-password" value={p} onChange={(e) => { setP(e.target.value); setErr('') }} className={cn('input', err && 'input-error')} /></Field>
          {err && <p className="text-sm text-danger" role="alert">{err}</p>}
          <button className="btn-primary w-full py-4"><Lock className="size-4" /> Sign in</button>
        </form>
        <DemoNotice className="mt-6">Demo credentials: <b className="font-mono">{DEMO_ADMIN.username}</b> / <b className="font-mono">{DEMO_ADMIN.password}</b>. Production must use server-verified admin accounts with role-based permissions.</DemoNotice>
      </div>
    </div>
  )
}
