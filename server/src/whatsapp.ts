/**
 * WhatsApp Business Platform (Cloud API) client.
 * Docs: https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/send-messages
 */
import { createHmac, timingSafeEqual } from 'node:crypto'
import { config, isWhatsAppConfigured } from './config.js'

const GRAPH = 'https://graph.facebook.com'

export class WhatsAppError extends Error {
  status: number
  code?: number
  retryable: boolean
  constructor(message: string, status: number, code?: number) {
    super(message)
    this.status = status
    this.code = code
    // 429 / 5xx and Meta throttling codes are worth retrying; 4xx validation errors are not.
    this.retryable = status === 429 || status >= 500 || [4, 80007, 130429, 131016, 131048, 131056].includes(code ?? -1)
  }
}

async function graph<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${GRAPH}/${config.whatsapp.apiVersion}/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${config.whatsapp.accessToken}`, 'Content-Type': 'application/json', ...init.headers },
    signal: AbortSignal.timeout(15_000),
  })
  const body = (await res.json().catch(() => ({}))) as { error?: { message?: string; code?: number; error_data?: { details?: string } } } & T
  if (!res.ok) {
    const e = body.error
    throw new WhatsAppError(e?.error_data?.details ?? e?.message ?? `WhatsApp API error (${res.status})`, res.status, e?.code)
  }
  return body
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Exponential backoff with jitter for transient failures. */
export async function withRetry<T>(fn: () => Promise<T>, onAttempt?: (n: number) => void): Promise<T> {
  let attempt = 0
  for (;;) {
    attempt++
    onAttempt?.(attempt)
    try {
      return await fn()
    } catch (e) {
      const retryable = e instanceof WhatsAppError ? e.retryable : true // network errors
      if (!retryable || attempt > config.whatsapp.maxRetries) throw e
      await sleep(Math.min(8000, 500 * 2 ** (attempt - 1)) + Math.random() * 250)
    }
  }
}

export interface TemplateMessage {
  to: string // E.164 digits without "+", e.g. 919876543210
  templateName: string
  languageCode: string
  bodyParameters: string[]
}

/**
 * Business-initiated messages (order confirmed, shipped…) must use a template
 * approved in WhatsApp Manager (category: Utility).
 */
export async function sendTemplate(m: TemplateMessage): Promise<{ messageId: string }> {
  if (!isWhatsAppConfigured()) throw new WhatsAppError('WhatsApp Cloud API credentials are not configured on the server.', 503)
  const r = await graph<{ messages?: { id: string }[] }>(`${config.whatsapp.phoneNumberId}/messages`, {
    method: 'POST',
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: m.to,
      type: 'template',
      template: {
        name: m.templateName,
        language: { code: m.languageCode },
        components: m.bodyParameters.length ? [{ type: 'body', parameters: m.bodyParameters.map((text) => ({ type: 'text', text })) }] : [],
      },
    }),
  })
  const id = r.messages?.[0]?.id
  if (!id) throw new WhatsAppError('WhatsApp did not return a message id', 502)
  return { messageId: id }
}

/** Validates credentials by reading the business phone number. */
export async function verifyCredentials(): Promise<{ displayPhoneNumber?: string; verifiedName?: string }> {
  const r = await graph<{ display_phone_number?: string; verified_name?: string }>(`${config.whatsapp.phoneNumberId}?fields=display_phone_number,verified_name`)
  return { displayPhoneNumber: r.display_phone_number, verifiedName: r.verified_name }
}

/** Verify Meta's X-Hub-Signature-256 header against the raw request body. */
export function verifySignature(rawBody: Buffer, header: string | undefined): boolean {
  if (!config.whatsapp.appSecret) return false
  if (!header?.startsWith('sha256=')) return false
  const expected = createHmac('sha256', config.whatsapp.appSecret).update(rawBody).digest('hex')
  const a = Buffer.from(header.slice(7), 'hex')
  const b = Buffer.from(expected, 'hex')
  return a.length === b.length && timingSafeEqual(a, b)
}
