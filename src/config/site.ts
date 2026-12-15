import type { StoreSettings } from '../types'

/**
 * Default store information.
 *
 * IMPORTANT: Real F2 MENS contact details (phone, email, street address,
 * social links) were not provided, so they are left as clearly marked
 * placeholders. The shop owner can fill them in from Admin → Settings
 * (saved to LocalStorage in demo mode) or set them here before deploying.
 */
export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'F2 MENS',
  tagline: 'REDEFINE YOUR STYLE.',
  addressLine: '',
  city: 'Palladam',
  state: 'Tamil Nadu',
  pincode: '',
  phone: '',
  email: '',
  hours: 'Mon – Sun · 10:00 AM – 9:30 PM',
  mapsUrl: '',
  instagramUrl: '',
  facebookUrl: '',
  youtubeUrl: '',
  freeDeliveryThreshold: 999,
  deliveryCharge: 79,
  announcement: 'Free delivery on orders above ₹999 · Order on WhatsApp in one tap · Use code F2WELCOME for 10% off',
  upiId: '',
  upiName: 'F2 MENS',
}

export const PLACEHOLDER = {
  phone: 'Phone number: to be added by store',
  email: 'Email: to be added by store',
  address: 'Street address: to be added by store',
}

/** Build-time environment configuration (see .env.example). */
export const ENV = {
  whatsappApiBaseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '',
  // F2 MENS WhatsApp business number (provided by the store). Editable in Admin → WhatsApp.
  defaultWhatsAppNumber: (import.meta.env.VITE_WHATSAPP_BUSINESS_NUMBER as string | undefined) || '919345710455',
  routerMode: (import.meta.env.VITE_ROUTER_MODE as string | undefined) ?? 'browser',
}

export const DEMO_ADMIN = {
  username: 'admin',
  password: 'f2mens-demo',
}
