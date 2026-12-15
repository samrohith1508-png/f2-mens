# F2 MENS backend: WhatsApp Business Cloud API

Sends automatic order notifications (Confirmed, Packed, Shipped, Out for Delivery, Delivered, Cancelled) from the F2 MENS WhatsApp number to customers, and records delivery/read statuses from Meta’s webhook.

> Status: built and smoke-tested **without** live credentials. Automatic sending will work only after the setup below, and should be tested with a real number before relying on it.

## Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/health` | none | Liveness |
| GET | `/api/whatsapp/status` | admin key | Are credentials set and accepted by Meta? |
| POST | `/api/whatsapp/notify` | admin key | Send an approved template to a customer (requires `consent: true`), retries 429/5xx with backoff |
| GET | `/api/whatsapp/logs` | admin key | Message log with webhook statuses |
| GET | `/webhook/whatsapp` | verify token | Meta webhook verification |
| POST | `/webhook/whatsapp` | `X-Hub-Signature-256` | Status updates (sent / delivered / read / failed) |

Admin key = `Authorization: Bearer <ADMIN_API_KEY>`. This is a stop-gap; replace with real admin sessions and roles in production.

## Setup

1. **Meta Business**: create/verify a Meta Business portfolio for F2 MENS.
2. **Meta App**: at developers.facebook.com create an app (type Business) and add the **WhatsApp** product.
3. **Phone number**: add and verify the business number in WhatsApp Manager. A number registered to the Cloud API cannot also be used in the normal WhatsApp / WhatsApp Business app.
4. **Token**: create a **System User** in Business Settings, assign the app and WhatsApp account, and generate a permanent token with `whatsapp_business_messaging` and `whatsapp_business_management`.
5. **Templates**: in WhatsApp Manager → Message templates create these **Utility** templates (language English, `en`), each with a body using 4 variables `{{1}}` name, `{{2}}` order ID, `{{3}}` total, `{{4}}` tracking link:
   `f2_order_confirmed`, `f2_order_packed`, `f2_order_shipped`, `f2_out_for_delivery`, `f2_order_delivered`, `f2_order_cancelled`.
   Example body: `Hello {{1}}! Your order {{2}} at F2 MENS has been confirmed. Total: {{3}}. Track it here: {{4}}`
   (Names are editable in Admin → WhatsApp. If a template uses fewer variables, adjust `parameters` in `src/services/whatsapp.service.ts`.)
6. **Env**: `cp .env.example .env` and fill `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, `ADMIN_API_KEY`, `ALLOWED_ORIGINS`.
7. **Deploy** over HTTPS (Render, Railway, a VPS…): `npm install && npm run build && npm start`.
8. **Webhook**: Meta App → WhatsApp → Configuration → Callback URL `https://<server>/webhook/whatsapp`, Verify token = your `WHATSAPP_WEBHOOK_VERIFY_TOKEN`; subscribe to `messages`.
9. **Admin**: in the store’s Admin → WhatsApp, turn off Demo mode, enter the backend URL and admin key, and check the status shows **Connected**.

## Consent & policy

Customers opt in at checkout (“Send me order updates on WhatsApp”). The server refuses to send without `consent: true`. Only send utility (transactional) messages with these templates; promotional messages need separate opt-in and marketing templates.

## Production notes

- Replace the JSON log file with a database table.
- Put the admin API behind proper authentication/roles.
- Use a shared rate-limit store (Redis) if running multiple instances.
- Rotate the access token if it is ever exposed; it must never appear in frontend code.
