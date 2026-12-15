import cors from 'cors'
import express, { type NextFunction, type Request, type Response } from 'express'
import { timingSafeEqual } from 'node:crypto'
import { config, isWhatsAppConfigured } from './config.js'
import { addLog, listLogs, updateByProviderId, type LogStatus } from './logStore.js'
import { sendTemplate, verifyCredentials, verifySignature, withRetry, WhatsAppError } from './whatsapp.js'

const app = express()
app.disable('x-powered-by')
app.use(cors({ origin: config.allowedOrigins, methods: ['GET', 'POST'], allowedHeaders: ['Content-Type', 'Authorization'] }))

// Keep the raw body for webhook signature verification.
app.use(express.json({ limit: '1mb', verify: (req, _res, buf) => { (req as Request & { rawBody?: Buffer }).rawBody = buf } }))

// ---------- Admin authorization ----------
function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = req.header('authorization')?.replace(/^Bearer\s+/i, '') ?? ''
  const expected = config.adminApiKey
  const ok = expected.length >= 16 && token.length === expected.length && timingSafeEqual(Buffer.from(token), Buffer.from(expected))
  if (!ok) return res.status(401).json({ error: 'Unauthorized. Set a valid admin API key in Admin → WhatsApp.' })
  next()
}

// Simple in-memory rate limit for admin APIs (use a shared store such as Redis when running multiple instances).
const hits = new Map<string, { n: number; reset: number }>()
function rateLimit(max: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip}:${req.path}`
    const now = Date.now()
    const h = hits.get(key)
    if (!h || h.reset < now) hits.set(key, { n: 1, reset: now + windowMs })
    else if (++h.n > max) return res.status(429).json({ error: 'Too many requests. Please slow down.' })
    next()
  }
}

app.get('/health', (_req, res) => res.json({ ok: true }))

// ---------- Status ----------
app.get('/api/whatsapp/status', requireAdmin, async (_req, res) => {
  if (!isWhatsAppConfigured()) return res.json({ configured: false, verified: false })
  try {
    const info = await verifyCredentials()
    res.json({ configured: true, verified: true, phoneNumberId: config.whatsapp.phoneNumberId, ...info })
  } catch (e) {
    res.json({ configured: true, verified: false, error: e instanceof Error ? e.message : 'Verification failed' })
  }
})

// ---------- Send a customer notification ----------
const PHONE = /^\d{11,15}$/
const TEMPLATE = /^[a-z0-9_]{1,512}$/

app.post('/api/whatsapp/notify', requireAdmin, rateLimit(60, 60_000), async (req, res) => {
  const { logId, orderId, to, type, templateName, languageCode = 'en', parameters = [], consent } = req.body ?? {}
  if (typeof orderId !== 'string' || !orderId) return res.status(400).json({ error: 'orderId is required' })
  if (typeof to !== 'string' || !PHONE.test(to)) return res.status(400).json({ error: 'Recipient must be digits with country code, e.g. 919876543210' })
  if (typeof templateName !== 'string' || !TEMPLATE.test(templateName)) return res.status(400).json({ error: 'Invalid template name' })
  if (!Array.isArray(parameters) || parameters.some((p) => typeof p !== 'string' || p.length > 1024)) return res.status(400).json({ error: 'Invalid template parameters' })
  // Business-initiated WhatsApp messages require the customer's opt-in.
  if (consent !== true) return res.status(403).json({ error: 'Customer has not opted in to WhatsApp notifications' })
  if (!isWhatsAppConfigured()) return res.status(503).json({ error: 'WhatsApp Cloud API is not configured on the server (missing WHATSAPP_PHONE_NUMBER_ID / WHATSAPP_ACCESS_TOKEN).' })

  let attempts = 0
  const now = new Date().toISOString()
  try {
    const { messageId } = await withRetry(() => sendTemplate({ to, templateName, languageCode, bodyParameters: parameters }), (n) => (attempts = n))
    addLog({ logId, orderId, to, type, templateName, providerMessageId: messageId, status: 'sent', attempts, createdAt: now, updatedAt: now })
    res.json({ messageId, status: 'sent', attempts })
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Failed to send'
    addLog({ logId, orderId, to, type, templateName, providerMessageId: `failed-${Date.now()}`, status: 'failed', error: message, attempts, createdAt: now, updatedAt: now })
    res.status(e instanceof WhatsAppError && e.status < 500 ? 422 : 502).json({ error: message, attempts })
  }
})

app.get('/api/whatsapp/logs', requireAdmin, (_req, res) => res.json({ logs: listLogs() }))

// ---------- Webhook (configure in Meta App → WhatsApp → Configuration) ----------
app.get('/webhook/whatsapp', (req, res) => {
  const mode = req.query['hub.mode']
  const token = req.query['hub.verify_token']
  const challenge = req.query['hub.challenge']
  if (mode === 'subscribe' && config.whatsapp.webhookVerifyToken && token === config.whatsapp.webhookVerifyToken) return res.status(200).send(String(challenge))
  res.sendStatus(403)
})

interface WebhookBody {
  entry?: { changes?: { value?: { statuses?: { id: string; status: string; errors?: { title?: string; message?: string }[] }[] } }[] }[]
}

app.post('/webhook/whatsapp', (req, res) => {
  const raw = (req as Request & { rawBody?: Buffer }).rawBody
  if (!raw || !verifySignature(raw, req.header('x-hub-signature-256'))) return res.sendStatus(401)
  // Acknowledge quickly; Meta retries on non-200.
  res.sendStatus(200)
  const body = req.body as WebhookBody
  for (const entry of body.entry ?? []) for (const change of entry.changes ?? []) for (const s of change.value?.statuses ?? []) {
    const status = (['sent', 'delivered', 'read', 'failed'] as const).find((x) => x === s.status) as LogStatus | undefined
    if (status) updateByProviderId(s.id, status, s.errors?.[0]?.message ?? s.errors?.[0]?.title)
  }
  // Incoming customer messages (change.value.messages) can be routed to a support inbox here.
})

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err)
  res.status(500).json({ error: 'Internal server error' })
})

app.listen(config.port, () => {
  console.log(`F2 MENS server on :${config.port} · WhatsApp ${isWhatsAppConfigured() ? 'configured' : 'NOT configured (set env vars)'}`)
  if (config.adminApiKey.length < 16) console.warn('ADMIN_API_KEY is missing or shorter than 16 characters: admin APIs will reject all requests.')
})
