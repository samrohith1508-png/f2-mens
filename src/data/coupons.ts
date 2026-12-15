import type { Coupon } from '../types'

/** DEMO DATA: sample coupons. Manage them in Admin → Coupons. */
export const DEMO_COUPONS: Coupon[] = [
  { code: 'F2WELCOME', description: '10% off your first order above ₹999', percent: 10, minPurchase: 999, maxDiscount: 500, expiresAt: '2027-12-31T23:59:59+05:30', active: true },
  { code: 'PALLADAM15', description: '15% off orders above ₹2,499', percent: 15, minPurchase: 2499, maxDiscount: 1000, expiresAt: '2027-06-30T23:59:59+05:30', active: true },
  { code: 'FESTIVE20', description: '20% off orders above ₹3,999', percent: 20, minPurchase: 3999, maxDiscount: 1500, expiresAt: '2027-01-31T23:59:59+05:30', active: true },
  { code: 'MONSOON25', description: 'Expired seasonal offer', percent: 25, minPurchase: 1999, expiresAt: '2026-09-30T23:59:59+05:30', active: true },
]
