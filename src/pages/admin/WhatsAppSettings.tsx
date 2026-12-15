import { CheckCircle2, CircleAlert, CircleDashed, PlugZap, RefreshCw, RotateCw, Server, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LogBadge, Panel } from '../../components/admin/StatusBadge'
import { DemoNotice, Field } from '../../components/ui/Primitives'
import { useToast } from '../../context/ToastContext'
import { DEFAULT_TEMPLATES, NOTIFICATION_LABELS } from '../../data/whatsappTemplates'
import { useMessageLogs, useOrders, useWhatsAppSettings } from '../../hooks/useStore'
import { AdminPageHeader } from '../../layouts/AdminLayout'
import { checkApiStatus, getAdminApiKey, isValidWaNumber, notifyCustomer, renderTemplate, saveWhatsAppSettings, setAdminApiKey, syncLogStatuses, toWaNumber, type ApiStatus } from '../../services/whatsapp.service'
import type { NotificationType } from '../../types'
import { cn, formatDate, formatMobile } from '../../utils/format'

const STATUS_UI: Record<ApiStatus['state'], { Icon: typeof CheckCircle2; tone: string; label: string }> = {
  demo: { Icon: CircleDashed, tone: 'border-amber-200 bg-amber-50 text-amber-900', label: 'Demo mode' },
  not_configured: { Icon: CircleAlert, tone: 'border-line bg-mist text-ink', label: 'Not configured' },
  unreachable: { Icon: XCircle, tone: 'border-red-200 bg-red-50 text-red-900', label: 'Backend unreachable' },
  misconfigured: { Icon: XCircle, tone: 'border-red-200 bg-red-50 text-red-900', label: 'Credentials rejected' },
  connected: { Icon: CheckCircle2, tone: 'border-emerald-200 bg-emerald-50 text-emerald-900', label: 'Connected' },
}

export default function WhatsAppSettings() {
  const s = useWhatsAppSettings()
  const logs = useMessageLogs()
  const orders = useOrders()
  const toast = useToast()
  const [number, setNumber] = useState(s.businessNumber)
  const [apiUrl, setApiUrl] = useState(s.apiBaseUrl)
  const [apiKey, setApiKey] = useState(getAdminApiKey())
  const [templates, setTemplates] = useState(s.templates)
  const [names, setNames] = useState(s.cloudTemplateNames)
  const [active, setActive] = useState<NotificationType>('order_confirmed')
  const [status, setStatus] = useState<ApiStatus | null>(null)
  const [checking, setChecking] = useState(false)
  const [numErr, setNumErr] = useState('')
  const [logFilter, setLogFilter] = useState('')
  const sample = orders[0]

  const check = async () => { setChecking(true); setStatus(await checkApiStatus()); setChecking(false) }
  useEffect(() => { void check() }, [s.demoMode, s.apiBaseUrl]) // eslint-disable-line react-hooks/exhaustive-deps

  const saveNumber = () => {
    if (number.trim() && !isValidWaNumber(number)) return setNumErr('Enter a valid WhatsApp number with country code, e.g. 91 98765 43210')
    setNumErr('')
    saveWhatsAppSettings({ businessNumber: number.trim() ? toWaNumber(number) : '' })
    toast.show('Business WhatsApp number saved')
  }

  const retry = async (logId: string) => {
    const log = logs.find((l) => l.id === logId)
    const order = orders.find((o) => o.id === log?.orderId)
    if (!log || !order || log.type === 'order_request') return
    const win = s.demoMode ? window.open('about:blank', '_blank') : null
    const r = await notifyCustomer(order, log.type, log.id)
    if (r.ok && r.mode === 'demo_link') { if (win) { win.opener = null; win.location.href = r.url } }
    else { win?.close(); toast.show(r.ok ? 'Message sent' : `Retry failed: ${r.error}`, r.ok ? 'success' : 'error') }
  }

  const ui = status ? STATUS_UI[status.state] : null
  const shownLogs = logs.filter((l) => !logFilter || l.status === logFilter)

  return (
    <>
      <AdminPageHeader title="WhatsApp" subtitle="Ordering number, customer notifications and Cloud API connection" />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Business WhatsApp number">
          <div className="space-y-3 p-5">
            <p className="text-sm text-muted">Customers’ “Confirm order on WhatsApp” messages are sent to this number.</p>
            <div className="flex gap-2">
              <input value={number} onChange={(e) => { setNumber(e.target.value); setNumErr('') }} placeholder="91 98765 43210" className={cn('input font-mono', numErr && 'input-error')} aria-label="Business WhatsApp number" />
              <button onClick={saveNumber} className="btn-primary px-5">Save</button>
            </div>
            {numErr && <p className="text-xs text-danger">{numErr}</p>}
            <p className="text-xs text-muted">Current: {s.businessNumber ? <b className="text-ink">{formatMobile(s.businessNumber)}</b> : <b className="text-danger">not set</b>} {s.businessNumber && <a className="ml-2 font-semibold text-whatsapp-dark underline" href={`https://wa.me/${s.businessNumber}?text=${encodeURIComponent('Test message from F2 MENS admin')}`} target="_blank" rel="noreferrer">Send test</a>}</p>
          </div>
        </Panel>

        <Panel title="Notification mode & API status">
          <div className="space-y-4 p-5">
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" checked={s.demoMode} onChange={(e) => { saveWhatsAppSettings({ demoMode: e.target.checked }); toast.show(e.target.checked ? 'Demo WhatsApp mode on' : 'Cloud API mode on') }} className="mt-0.5 size-4 accent-ink" />
              <span><b>Demo WhatsApp mode</b><span className="block text-xs text-muted">On: notifications open a pre-filled WhatsApp chat for you to send manually. Off: messages are sent automatically through the WhatsApp Business Cloud API via your backend.</span></span>
            </label>
            {ui && status && (
              <div className={cn('flex items-start gap-3 border p-3 text-sm', ui.tone)}>
                <ui.Icon className="mt-0.5 size-5 shrink-0" />
                <div className="flex-1"><p className="font-bold">{ui.label}</p><p className="text-xs">{status.message}</p></div>
                <button onClick={check} disabled={checking} className="p-1" aria-label="Re-check status"><RefreshCw className={cn('size-4', checking && 'animate-spin')} /></button>
              </div>
            )}
            {!s.demoMode && (
              <div className="grid gap-3">
                <Field label="Backend API URL" hint="Where the /server app is deployed, e.g. https://api.f2mens.in"><div className="flex gap-2"><input value={apiUrl} onChange={(e) => setApiUrl(e.target.value)} placeholder="https://…" className="input font-mono" /><button onClick={() => { saveWhatsAppSettings({ apiBaseUrl: apiUrl.trim() }); toast.show('API URL saved') }} className="btn-outline px-4">Save</button></div></Field>
                <Field label="Admin API key (this session only)" hint="Matches ADMIN_API_KEY on the server. Not saved to storage; cleared on logout."><div className="flex gap-2"><input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} className="input font-mono" /><button onClick={() => { setAdminApiKey(apiKey.trim()); void check(); toast.show('Key set for this session') }} className="btn-outline px-4">Use</button></div></Field>
              </div>
            )}
            <DemoNotice>The WhatsApp access token is never stored in this website. It lives only in the backend’s environment variables. See <b>server/README.md</b> for setup.</DemoNotice>
          </div>
        </Panel>
      </div>

      <Panel title="Customer message templates" className="mt-6">
        <div className="grid gap-0 lg:grid-cols-[220px_1fr]">
          <nav className="flex gap-1 overflow-x-auto border-b border-line p-3 lg:flex-col lg:border-r lg:border-b-0">
            {(Object.keys(NOTIFICATION_LABELS) as NotificationType[]).map((t) => <button key={t} onClick={() => setActive(t)} className={cn('shrink-0 px-3 py-2 text-left text-sm whitespace-nowrap', active === t ? 'bg-ink text-paper' : 'hover:bg-mist')}>{NOTIFICATION_LABELS[t]}</button>)}
          </nav>
          <div className="grid gap-5 p-5 md:grid-cols-2">
            <div className="space-y-3">
              <Field label="Message (demo / manual mode)" hint="Placeholders: {{name}} {{orderId}} {{total}} {{storeName}} {{trackingUrl}}"><textarea rows={8} value={templates[active]} onChange={(e) => setTemplates({ ...templates, [active]: e.target.value })} className="input font-mono text-xs" /></Field>
              <Field label="Approved Meta template name (Cloud API mode)" hint="Must be created & approved in WhatsApp Manager. Body params: {{1}} name, {{2}} order ID, {{3}} total, {{4}} tracking URL."><input value={names[active]} onChange={(e) => setNames({ ...names, [active]: e.target.value })} className="input font-mono" /></Field>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => { saveWhatsAppSettings({ templates, cloudTemplateNames: names }); toast.show('Templates saved') }} className="btn-primary px-4 py-2.5 text-[11px]">Save templates</button>
                <button onClick={() => setTemplates({ ...templates, [active]: DEFAULT_TEMPLATES[active] })} className="btn-outline px-4 py-2.5 text-[11px]">Reset this template</button>
              </div>
            </div>
            <div>
              <p className="label">Preview{sample && ` (order ${sample.id})`}</p>
              <div className="bg-[#efeae2] p-4"><div className="ml-auto max-w-[90%] bg-[#d9fdd3] p-3 text-[13px] leading-relaxed whitespace-pre-wrap shadow-sm">{sample ? renderTemplate(templates[active], sample) : templates[active]}</div></div>
            </div>
          </div>
        </div>
      </Panel>

      <Panel title={`Message logs (${logs.length})`} className="mt-6" action={
        <div className="flex items-center gap-2">
          <select value={logFilter} onChange={(e) => setLogFilter(e.target.value)} className="border border-line bg-paper px-2 py-1 text-xs"><option value="">All</option><option value="failed">Failed</option><option value="sent">Sent</option><option value="delivered">Delivered</option><option value="read">Read</option><option value="link_opened">Manual links</option></select>
          {!s.demoMode && <button onClick={async () => { try { const n = await syncLogStatuses(); toast.show(`${n} status update(s) synced`) } catch (e) { toast.show((e as Error).message, 'error') } }} className="inline-flex items-center gap-1 text-xs font-semibold text-gold-dark"><Server className="size-3.5" /> Sync</button>}
        </div>
      }>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-mist text-left text-[10px] tracking-[0.14em] text-muted uppercase"><tr><th className="px-4 py-3">Time</th><th className="px-3">Order</th><th className="px-3">Message</th><th className="px-3">To</th><th className="px-3">Mode</th><th className="px-3">Status</th><th className="px-4" /></tr></thead>
            <tbody className="divide-y divide-line">
              {shownLogs.slice(0, 100).map((l) => (
                <tr key={l.id} className="align-top hover:bg-mist/50">
                  <td className="px-4 py-3 text-xs whitespace-nowrap">{formatDate(l.updatedAt, true)}</td>
                  <td className="px-3"><Link to={`/admin/orders/${l.orderId}`} className="font-mono text-xs font-bold hover:text-gold-dark">{l.orderId}</Link></td>
                  <td className="px-3 text-xs">{l.type === 'order_request' ? 'Customer → store order' : NOTIFICATION_LABELS[l.type]}{l.error && <p className="text-danger">{l.error}</p>}{l.attempts > 1 && <p className="text-muted">{l.attempts} attempts</p>}</td>
                  <td className="px-3 font-mono text-xs">{l.to}</td>
                  <td className="px-3 text-xs">{l.mode === 'demo_link' ? 'Manual link' : 'Cloud API'}</td>
                  <td className="px-3"><LogBadge status={l.status} /></td>
                  <td className="px-4 text-right">{l.status === 'failed' && l.type !== 'order_request' && <button onClick={() => retry(l.id)} className="inline-flex items-center gap-1 text-xs font-semibold text-gold-dark"><RotateCw className="size-3" /> Retry</button>}</td>
                </tr>
              ))}
              {!shownLogs.length && <tr><td colSpan={7} className="px-4 py-10 text-center text-muted"><PlugZap className="mx-auto mb-2 size-6 text-gold" />No messages yet. Logs appear when customers place orders or you notify them.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  )
}
