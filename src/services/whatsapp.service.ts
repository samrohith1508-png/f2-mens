/**
 * WhatsApp integration (frontend side).
 *
 * 1. Customer → store: official click-to-chat link (https://wa.me/<number>?text=...).
 *    Works on mobile (opens the app) and desktop (WhatsApp Desktop / WhatsApp Web).
 *    Opening the link does NOT confirm an order; the customer reviews and presses Send.
 *
 * 2. Store → customer notifications:
 *    - Demo mode: admin clicks a button that opens a pre-filled wa.me link to the customer.
 *    - Cloud API mode: the frontend asks OUR backend (/server) to send an approved template
 *      via the WhatsApp Business Platform Cloud API. The access token lives only on the
 *      server (env var), never in this bundle.
 */
import { ENV } from '../config/site'
import { DEFAULT_CLOUD_TEMPLATE_NAMES, DEFAULT_TEMPLATES } from '../data/whatsappTemplates'
import type { MessageLog, NotificationType, Order, OrderStatus, WhatsAppSettings } from '../types'
import { formatINR } from '../utils/format'
import { uid } from '../utils/id'
import { apiRequest, ApiError } from './api'
import { PAYMENT_LABELS } from './order.service'
import { getStoreSettings } from './settings.service'
import { read, write } from './storage'

export const WA_SETTINGS_KEY = 'whatsapp-settings'
export const WA_LOGS_KEY = 'whatsapp-logs'
const ADMIN_API_KEY_SESSION = 'f2mens:admin-api-key'

const DEFAULT_SETTINGS: WhatsAppSettings = {
  businessNumber: ENV.defaultWhatsAppNumber,
  demoMode: true,
  apiBaseUrl: ENV.whatsappApiBaseUrl,
  templates: DEFAULT_TEMPLATES,
  cloudTemplateNames: DEFAULT_CLOUD_TEMPLATE_NAMES,
}

export function getWhatsAppSettings(): WhatsAppSettings {
  const saved = read<Partial<WhatsAppSettings>>(WA_SETTINGS_KEY, {})
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    templates: { ...DEFAULT_TEMPLATES, ...saved.templates },
    cloudTemplateNames: { ...DEFAULT_CLOUD_TEMPLATE_NAMES, ...saved.cloudTemplateNames },
  }
}

export function saveWhatsAppSettings(patch: Partial<WhatsAppSettings>) {
  write(WA_SETTINGS_KEY, { ...read<Partial<WhatsAppSettings>>(WA_SETTINGS_KEY, {}), ...patch })
}

/** Normalise to the international format wa.me expects: digits only, with country code, no "+" or leading zeros. */
export function toWaNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').replace(/^0+/, '')
  if (digits.length === 10) return `91${digits}`
  return digits
}

export const isValidWaNumber = (raw: string) => /^91[6-9]\d{9}$/.test(toWaNumber(raw)) || /^\d{11,15}$/.test(toWaNumber(raw))

export function waLink(number: string, text: string): string {
  const n = toWaNumber(number)
  // Without a number, wa.me lets the user pick a chat. Still the official URL format.
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`
}

export function fullAddress(o: Order): string {
  const a = o.address
  return [a.line1, a.area, a.city, a.state].filter(Boolean).join(', ')
}

/** Exactly the customer → store message format specified by F2 MENS. */
export function buildOrderMessage(o: Order): string {
  const lines: string[] = [
    'Hello F2 MENS!',
    'I would like to place an order.',
    '',
    `ORDER ID: ${o.id}`,
    '',
    'CUSTOMER DETAILS:',
    `Name: ${o.customer.name}`,
    `Mobile: +91 ${o.customer.mobile}`,
    ...(o.customer.email ? [`Email: ${o.customer.email}`] : []),
    `Delivery Address: ${fullAddress(o)}`,
    `Pincode: ${o.address.pincode}`,
    ...(o.address.instructions?.trim() ? [`Delivery Instructions: ${o.address.instructions.trim()}`] : []),
    '',
    'ORDER ITEMS:',
  ]
  o.items.forEach((i, idx) => {
    lines.push(
      `${idx + 1}. ${i.name}`,
      `Size: ${i.size}`,
      `Colour: ${i.colour}`,
      `Quantity: ${i.quantity}`,
      `Price: ${formatINR(i.unitPrice * i.quantity)}${i.quantity > 1 ? ` (${formatINR(i.unitPrice)} each)` : ''}`,
      '',
    )
  })
  lines.push(
    `Subtotal: ${formatINR(o.pricing.subtotal)}`,
    `Discount: ${formatINR(o.pricing.couponDiscount)}${o.pricing.couponCode ? ` (${o.pricing.couponCode})` : ''}`,
    `Delivery: ${o.pricing.delivery === 0 ? `${formatINR(0)} (Free)` : formatINR(o.pricing.delivery)}`,
    `TOTAL: ${formatINR(o.pricing.total)}`,
    '',
    `Payment Method: ${PAYMENT_LABELS[o.paymentMethod]}`,
    ...(o.paymentStatus === 'verification_pending' ? [`Payment: Paid via UPI QR, please verify${o.upiReference ? ` (UPI Ref: ${o.upiReference})` : ''}`] : []),
    '',
    'Please confirm my order and share the estimated delivery date.',
    'Thank you!',
    'F2 MENS Customer.',
  )
  return lines.join('\n')
}

export function orderWhatsAppLink(o: Order): string {
  return waLink(getWhatsAppSettings().businessNumber, buildOrderMessage(o))
}

export const STATUS_TO_NOTIFICATION: Partial<Record<OrderStatus, NotificationType>> = {
  confirmed: 'order_confirmed',
  packed: 'order_packed',
  shipped: 'order_shipped',
  out_for_delivery: 'out_for_delivery',
  delivered: 'order_delivered',
  cancelled: 'order_cancelled',
}

export function trackingUrl(orderId: string): string {
  const base = `${window.location.origin}${import.meta.env.BASE_URL}`.replace(/\/$/, '')
  return ENV.routerMode === 'hash' ? `${base}/#/track/${orderId}` : `${base}/track/${orderId}`
}

export function renderTemplate(template: string, o: Order): string {
  const vars: Record<string, string> = {
    name: o.customer.name.split(' ')[0] ?? o.customer.name,
    orderId: o.id,
    total: formatINR(o.pricing.total),
    storeName: getStoreSettings().storeName,
    trackingUrl: trackingUrl(o.id),
  }
  return template.replace(/\{\{(\w+)\}\}/g, (_, k: string) => vars[k] ?? '')
}

// ---------- Message logs ----------
export const getMessageLogs = () => read<MessageLog[]>(WA_LOGS_KEY, [])

function upsertLog(log: MessageLog) {
  const logs = getMessageLogs().filter((l) => l.id !== log.id)
  write(WA_LOGS_KEY, [log, ...logs].slice(0, 500))
}

export function logOrderRequest(o: Order) {
  const now = new Date().toISOString()
  upsertLog({
    id: uid('msg'), orderId: o.id, to: toWaNumber(getWhatsAppSettings().businessNumber) || '(customer chose chat)',
    type: 'order_request', mode: 'demo_link', status: 'link_opened', body: buildOrderMessage(o),
    createdAt: now, updatedAt: now, attempts: 1,
  })
}

// ---------- Admin API key (kept in sessionStorage only, cleared on logout) ----------
export const getAdminApiKey = () => sessionStorage.getItem(ADMIN_API_KEY_SESSION) ?? ''
export const setAdminApiKey = (k: string) => (k ? sessionStorage.setItem(ADMIN_API_KEY_SESSION, k) : sessionStorage.removeItem(ADMIN_API_KEY_SESSION))

export interface ApiStatus {
  state: 'demo' | 'not_configured' | 'unreachable' | 'misconfigured' | 'connected'
  message: string
  details?: Record<string, unknown>
}

/** Asks the backend whether WhatsApp Cloud API credentials are configured and valid. */
export async function checkApiStatus(): Promise<ApiStatus> {
  const s = getWhatsAppSettings()
  if (s.demoMode) return { state: 'demo', message: 'Demo mode: notifications open a pre-filled WhatsApp chat for the admin to send manually.' }
  if (!s.apiBaseUrl) return { state: 'not_configured', message: 'Backend API URL is not set. Add it below, then deploy the /server backend with your Cloud API credentials.' }
  try {
    const r = await apiRequest<{ configured: boolean; verified: boolean; phoneNumberId?: string; displayPhoneNumber?: string; error?: string }>(
      s.apiBaseUrl, '/api/whatsapp/status', { adminKey: getAdminApiKey() },
    )
    if (!r.configured) return { state: 'not_configured', message: 'Backend is running but WhatsApp credentials are missing from its environment variables.', details: r }
    if (!r.verified) return { state: 'misconfigured', message: r.error ?? 'Credentials were rejected by WhatsApp. Check the access token and Phone Number ID.', details: r }
    return { state: 'connected', message: `Connected to WhatsApp Cloud API${r.displayPhoneNumber ? ` (${r.displayPhoneNumber})` : ''}.`, details: r }
  } catch (e) {
    return { state: 'unreachable', message: e instanceof ApiError ? e.message : 'Backend unreachable.' }
  }
}

export type NotifyResult =
  | { ok: true; mode: 'demo_link'; url: string; log: MessageLog }
  | { ok: true; mode: 'cloud_api'; log: MessageLog }
  | { ok: false; error: string; log?: MessageLog }

/**
 * Send (or prepare) a customer notification for an order.
 * Demo mode returns a wa.me URL that the caller must open from the click handler.
 */
export async function notifyCustomer(o: Order, type: NotificationType, existingLogId?: string): Promise<NotifyResult> {
  const s = getWhatsAppSettings()
  const body = renderTemplate(s.templates[type], o)
  const now = new Date().toISOString()
  const prev = existingLogId ? getMessageLogs().find((l) => l.id === existingLogId) : undefined
  const base: MessageLog = {
    id: prev?.id ?? uid('msg'), orderId: o.id, to: toWaNumber(o.customer.mobile), type,
    mode: s.demoMode ? 'demo_link' : 'cloud_api', status: 'queued', body,
    createdAt: prev?.createdAt ?? now, updatedAt: now, attempts: (prev?.attempts ?? 0) + 1,
  }

  if (s.demoMode) {
    const log = { ...base, status: 'link_opened' as const }
    upsertLog(log)
    return { ok: true, mode: 'demo_link', url: waLink(o.customer.mobile, body), log }
  }

  if (!o.whatsappConsent) {
    const log = { ...base, status: 'failed' as const, error: 'Customer did not opt in to WhatsApp updates.' }
    upsertLog(log)
    return { ok: false, error: log.error, log }
  }

  upsertLog(base)
  try {
    const r = await apiRequest<{ messageId: string; status: string }>(s.apiBaseUrl, '/api/whatsapp/notify', {
      method: 'POST',
      adminKey: getAdminApiKey(),
      body: JSON.stringify({
        logId: base.id,
        orderId: o.id,
        to: base.to,
        type,
        templateName: s.cloudTemplateNames[type],
        languageCode: 'en',
        // Body parameters for the approved template, in order: {{1}} name, {{2}} order id, {{3}} total, {{4}} tracking url
        parameters: [o.customer.name.split(' ')[0] ?? o.customer.name, o.id, formatINR(o.pricing.total), trackingUrl(o.id)],
        consent: o.whatsappConsent,
      }),
    })
    const log = { ...base, status: 'sent' as const, providerMessageId: r.messageId, updatedAt: new Date().toISOString() }
    upsertLog(log)
    return { ok: true, mode: 'cloud_api', log }
  } catch (e) {
    const error = e instanceof ApiError ? e.message : 'Unknown error'
    const log = { ...base, status: 'failed' as const, error, updatedAt: new Date().toISOString() }
    upsertLog(log)
    return { ok: false, error, log }
  }
}

/** Pull delivery/read statuses that the backend received through the webhook. */
export async function syncLogStatuses(): Promise<number> {
  const s = getWhatsAppSettings()
  if (s.demoMode || !s.apiBaseUrl) return 0
  const r = await apiRequest<{ logs: { logId?: string; providerMessageId: string; status: MessageLog['status']; error?: string; updatedAt: string }[] }>(
    s.apiBaseUrl, '/api/whatsapp/logs', { adminKey: getAdminApiKey() },
  )
  let changed = 0
  const logs = getMessageLogs().map((l) => {
    const remote = r.logs.find((x) => x.providerMessageId === l.providerMessageId || (x.logId && x.logId === l.id))
    if (!remote || remote.status === l.status) return l
    changed++
    return { ...l, status: remote.status, error: remote.error, updatedAt: remote.updatedAt }
  })
  if (changed) write(WA_LOGS_KEY, logs)
  return changed
}
