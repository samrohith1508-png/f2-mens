# F2 MENS · Premium Men's Fashion E-commerce

**Redefine your style.** A complete, multi-page shopping platform for F2 MENS, Palladam (Tamil Nadu), with one-tap WhatsApp ordering, a full admin dashboard and a ready-to-connect WhatsApp Business Cloud API backend.

> **Demo build.** Products, reviews, testimonials and sample orders are demonstration data. Data is stored in the browser (LocalStorage). No payments are processed online. See [Going live](#going-live) for production requirements.

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # production build in dist/
npm run preview      # serve the build
```

Admin: open `/admin` — demo login **admin / f2mens-demo**.

Optional backend (for automatic WhatsApp notifications):

```bash
cd server
cp .env.example .env   # fill in credentials
npm install
npm run dev            # http://localhost:8787
```

## What’s included

| Area | Features |
|---|---|
| Storefront | Announcement bar, editorial hero, new arrivals, trending collections, best sellers, offers & coupons, category showcase, featured products, testimonials, newsletter, store info, footer |
| Catalogue | 47 demo products across 10 categories, unique photos, live search suggestions, filters (category, price, size, colour, discount, rating, in-stock), 6 sort options, shareable filter URLs, mobile filter drawer |
| Product page | Gallery (swipe on mobile), size & colour validation, quantity, stock levels, size guide, pincode delivery estimate, reviews, related products, sticky mobile Add to bag / Buy now |
| Cart & wishlist | Quantity/size edits, stock checks, coupons (min. purchase, expiry, cap), free-delivery threshold, move between bag and wishlist, persisted |
| Checkout | 4 steps (details → address → summary → payment: COD / UPI / online), full validation, saved addresses, WhatsApp consent |
| **WhatsApp ordering** | Saves the order first (status *Awaiting WhatsApp Confirmation*), reserves stock, builds the formatted message and opens `https://wa.me/919345710455?text=…`. Cart is cleared only after the order is safely saved. Pop-up fallback + copyable message. |
| Accounts | Register / login (demo, PBKDF2-hashed), order history, saved addresses, profile, password change, delete account |
| Tracking | 6-stage timeline (Placed → Confirmed → Packed → Shipped → Out for Delivery → Delivered, or Cancelled), reflects admin updates instantly |
| Admin | Dashboard stats, product CRUD (images upload/URL, sizes, per-size stock, colours, pricing/discount, tags, visibility), orders (search, filters, CSV export, status updates, payment status, print), customers (registered + guest), coupons CRUD, WhatsApp settings/templates/logs/retry, store settings, demo reset |
| Backend (`/server`) | Express API: Cloud API template sending with retry/backoff, consent enforcement, credential status check, webhook verification + `X-Hub-Signature-256` validation, delivery/read status logs, admin key auth, rate limit |

## Project structure

```
src/
  components/   layout (header, search, footer, tab bar), product, ui, admin
  pages/        storefront pages + pages/admin/*
  layouts/      StoreLayout, AdminLayout
  hooks/        useStored (reactive LocalStorage), useStore (data hooks)
  services/     product, cart, coupon, wishlist, order, auth, customer, whatsapp, settings, api, storage
  context/      ToastContext
  data/         DEMO data only: products, categories, coupons, demo orders, testimonials, templates
  types/  utils/  config/
server/         WhatsApp Cloud API backend (TypeScript, Express)
```

Components never touch LocalStorage directly; they call **services**. Swapping a service’s internals for API calls is all that’s needed to move to a real backend.

## WhatsApp

**Customer → store (works now):** the checkout button opens WhatsApp (app on phones, WhatsApp Desktop/Web on computers) with the order pre-filled. The customer reviews and presses Send. Opening WhatsApp does **not** mark the order confirmed; the shop confirms it in Admin → Orders.

**Store → customer:**
- *Demo mode (default):* in an order, choose a status and **Update & notify customer**. WhatsApp opens with the templated message to the customer for the admin to send. Logged as “manual link”.
- *Cloud API mode:* turn off demo mode in Admin → WhatsApp, set the backend URL and admin key. Messages are sent automatically using **approved templates**. This has **not** been tested with live credentials; it needs the setup in `server/README.md`.

Templates and the business number (default **+91 93457 10455**) are editable in Admin → WhatsApp.

## Configuration

See `.env.example` (storefront) and `server/.env.example` (backend). Store phone, email, street address, map link and social URLs were not provided and show as “to be added by store”. Fill them in Admin → Settings or in `src/config/site.ts`.

## Going live

Production requirements not covered by the demo:

1. **Database & API**: move products, orders, customers, coupons and settings to a server database (e.g. PostgreSQL) behind the services layer. Validate prices, stock and coupons on the server when creating orders.
2. **Authentication**: server-side accounts with Argon2id/bcrypt, HttpOnly secure session cookies, OTP verification for mobile, rate limiting. Admin accounts with roles (owner / manager / staff) and server-side authorization on every admin endpoint. Remove the demo admin login.
3. **Payments**: integrate a gateway (e.g. Razorpay / PayU / Cashfree) with server-side order creation and webhook-verified payment confirmation. The site never collects card details.
4. **WhatsApp Cloud API**: verified Meta Business, WhatsApp number registered to the Cloud API, approved utility templates, system-user token in server env, webhook configured. The number used on the Cloud API can’t be used in the regular WhatsApp app at the same time.
5. **Images**: upload to object storage/CDN (S3, Cloudinary). Demo uploads are stored in the browser. Replace sample Unsplash photos with the store’s own product photos.
6. **Content**: real products, prices, stock, store details, and legal review of the policy pages.
7. **Hosting**: any static host (Vercel, Netlify, Cloudflare Pages) for `dist/` with SPA rewrites (or `VITE_ROUTER_MODE=hash`), plus a Node host for `/server`, both over HTTPS.

## Testing

An automated browser run (Playwright, Chrome) covered 89 checks: homepage sections, all navigation collections, search & suggestions, filters & sorting, product validation, cart maths and coupons, checkout validation, WhatsApp message content & link, order save / cart clearing, tracking, admin login, status updates reflected on tracking, notification logs, product create/edit/delete, all admin pages, registration/login (no plaintext passwords), wishlist, info pages, 81 internal links, LocalStorage persistence, mobile layout overflow, filter drawer, sticky add-to-cart and menu, and console errors. All 131 product/editorial photos were checked to load in a real browser. The backend was smoke-tested without credentials (auth, consent, config errors, webhook verify & signature).

Photos: [Unsplash](https://unsplash.com) (Unsplash License), used for demonstration.
