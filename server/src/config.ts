import 'dotenv/config'

/** All secrets come from environment variables. Nothing here is ever sent to the browser. */
export const config = {
  port: Number(process.env.PORT ?? 8787),
  /** Comma-separated list of allowed storefront/admin origins, e.g. https://f2mens.in */
  allowedOrigins: (process.env.ALLOWED_ORIGINS ?? 'http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean),
  /** Shared secret the admin dashboard sends as `Authorization: Bearer …`. Replace with real admin auth (JWT/session + roles) in production. */
  adminApiKey: process.env.ADMIN_API_KEY ?? '',
  whatsapp: {
    apiVersion: process.env.WHATSAPP_API_VERSION ?? 'v26.0',
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID ?? '',
    businessAccountId: process.env.WHATSAPP_BUSINESS_ACCOUNT_ID ?? '',
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN ?? '',
    /** App secret used to verify X-Hub-Signature-256 on webhook calls. */
    appSecret: process.env.WHATSAPP_APP_SECRET ?? '',
    /** Any string you choose; enter the same value in the Meta App webhook settings. */
    webhookVerifyToken: process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN ?? '',
    maxRetries: Number(process.env.WHATSAPP_MAX_RETRIES ?? 3),
  },
  logFile: process.env.MESSAGE_LOG_FILE ?? './data/message-logs.json',
}

export const isWhatsAppConfigured = () => Boolean(config.whatsapp.phoneNumberId && config.whatsapp.accessToken)
