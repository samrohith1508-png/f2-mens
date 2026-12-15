import { Eye, EyeOff } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Logo } from '../components/ui/Logo'
import { DemoNotice, Field } from '../components/ui/Primitives'
import { ProductImage } from '../components/ui/ProductImage'
import { useToast } from '../context/ToastContext'
import { EDITORIAL } from '../data/categories'
import { useCurrentUser } from '../hooks/useStore'
import { login, register } from '../services/auth.service'
import { cn } from '../utils/format'
import { isValidEmail, isValidMobile } from '../utils/validation'

function Shell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-[calc(100vh-8rem)] lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <ProductImage src={EDITORIAL.heroAlt} alt="F2 MENS" width={1200} className="absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 to-ink/10" />
        <div className="absolute bottom-0 p-12 text-paper"><p className="h-display text-5xl italic">Redefine<br />your style.</p></div>
      </div>
      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md animate-fade-up">
          <Logo className="mb-8" />
          <h1 className="h-display text-4xl">{title}</h1>
          <p className="mt-2 mb-6 text-sm text-muted">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  )
}

function PasswordInput({ value, onChange, error, autoComplete }: { value: string; onChange: (v: string) => void; error?: boolean; autoComplete: string }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input type={show ? 'text' : 'password'} value={value} autoComplete={autoComplete} onChange={(e) => onChange(e.target.value)} className={cn('input pr-11', error && 'input-error')} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute top-1/2 right-3 -translate-y-1/2 text-muted hover:text-ink">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
    </div>
  )
}

const DEMO_AUTH = <DemoNotice className="mb-6">Demo authentication: accounts are stored only in this browser with hashed passwords. Please don’t use a real password you use elsewhere.</DemoNotice>

export function Login() {
  const user = useCurrentUser()
  const [sp] = useSearchParams()
  const next = sp.get('next') ?? '/account'
  const [id, setId] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const toast = useToast()
  if (user && !busy) return <Navigate to={next} replace />
  return (
    <Shell title="Welcome back" subtitle="Log in to track orders, save addresses and check out faster.">
      {DEMO_AUTH}
      <form
        noValidate
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!id.trim() || !pw) return setErr('Enter your email/mobile and password')
          setBusy(true)
          try {
            const u = await login(id, pw)
            toast.show(`Welcome back, ${u.name.split(' ')[0]}!`)
            navigate(next, { replace: true })
          } catch (ex) {
            setErr((ex as Error).message)
            setBusy(false)
          }
        }}
      >
        <Field label="Email or mobile number"><input value={id} autoComplete="username" onChange={(e) => { setId(e.target.value); setErr('') }} className={cn('input', err && 'input-error')} /></Field>
        <Field label="Password"><PasswordInput value={pw} onChange={(v) => { setPw(v); setErr('') }} error={!!err} autoComplete="current-password" /></Field>
        {err && <p className="text-sm text-danger" role="alert">{err}</p>}
        <button disabled={busy} className="btn-primary w-full py-4">{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">New to F2 MENS? <Link to={`/register${next !== '/account' ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-ink underline">Create an account</Link></p>
      <p className="mt-2 text-center text-xs text-muted">Forgot password? In production this would send an OTP to your mobile.</p>
    </Shell>
  )
}

export function Register() {
  const user = useCurrentUser()
  const [sp] = useSearchParams()
  const next = sp.get('next') ?? '/account'
  const [f, setF] = useState({ name: '', email: '', mobile: '', password: '', confirm: '', marketing: true, terms: false })
  const [errs, setErrs] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const toast = useToast()
  if (user && !busy) return <Navigate to={next} replace />
  const set = (k: keyof typeof f, v: string | boolean) => { setF((x) => ({ ...x, [k]: v })); setErrs((e) => ({ ...e, [k]: '', form: '' })) }
  return (
    <Shell title="Create account" subtitle="Join F2 MENS for faster checkout and order tracking.">
      {DEMO_AUTH}
      <form
        noValidate
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault()
          const er: Record<string, string> = {}
          if (f.name.trim().length < 2) er.name = 'Enter your full name'
          if (!isValidEmail(f.email)) er.email = 'Enter a valid email'
          if (!isValidMobile(f.mobile)) er.mobile = 'Enter a valid 10-digit mobile'
          if (f.password.length < 8 || !/\d/.test(f.password) || !/[a-zA-Z]/.test(f.password)) er.password = 'At least 8 characters with letters and numbers'
          if (f.confirm !== f.password) er.confirm = 'Passwords don’t match'
          if (!f.terms) er.terms = 'Please accept the terms'
          setErrs(er)
          if (Object.keys(er).length) return
          setBusy(true)
          try {
            await register({ name: f.name, email: f.email, mobile: f.mobile, password: f.password, marketingOptIn: f.marketing })
            toast.show('Account created. Welcome to F2 MENS!')
            navigate(next, { replace: true })
          } catch (ex) {
            setErrs({ form: (ex as Error).message })
            setBusy(false)
          }
        }}
      >
        <Field label="Full name" error={errs.name} className="sm:col-span-2"><input autoComplete="name" value={f.name} onChange={(e) => set('name', e.target.value)} className={cn('input', errs.name && 'input-error')} /></Field>
        <Field label="Email" error={errs.email}><input type="email" autoComplete="email" value={f.email} onChange={(e) => set('email', e.target.value)} className={cn('input', errs.email && 'input-error')} /></Field>
        <Field label="Mobile" error={errs.mobile}><input inputMode="numeric" autoComplete="tel-national" maxLength={10} value={f.mobile} onChange={(e) => set('mobile', e.target.value.replace(/\D/g, ''))} className={cn('input', errs.mobile && 'input-error')} /></Field>
        <Field label="Password" error={errs.password}><PasswordInput value={f.password} onChange={(v) => set('password', v)} error={!!errs.password} autoComplete="new-password" /></Field>
        <Field label="Confirm password" error={errs.confirm}><PasswordInput value={f.confirm} onChange={(v) => set('confirm', v)} error={!!errs.confirm} autoComplete="new-password" /></Field>
        <label className="flex items-start gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={f.marketing} onChange={(e) => set('marketing', e.target.checked)} className="mt-0.5 size-4 accent-ink" /> Send me new arrivals and offers</label>
        <label className="flex items-start gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={f.terms} onChange={(e) => set('terms', e.target.checked)} className="mt-0.5 size-4 accent-ink" /> <span>I agree to the <Link to="/terms" className="underline">Terms</Link> and <Link to="/privacy" className="underline">Privacy Policy</Link>{errs.terms && <span className="block text-xs text-danger">{errs.terms}</span>}</span></label>
        {errs.form && <p className="text-sm text-danger sm:col-span-2" role="alert">{errs.form}</p>}
        <button disabled={busy} className="btn-primary py-4 sm:col-span-2">{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">Already have an account? <Link to="/login" className="font-semibold text-ink underline">Log in</Link></p>
    </Shell>
  )
}
