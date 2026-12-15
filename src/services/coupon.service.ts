import { DEMO_COUPONS } from '../data/coupons'
import type { Coupon } from '../types'
import { formatINR } from '../utils/format'
import { read, write } from './storage'

export const COUPONS_KEY = 'coupons'

export const getCoupons = () => read<Coupon[]>(COUPONS_KEY, DEMO_COUPONS)

export function saveCoupon(c: Coupon, originalCode?: string) {
  const code = c.code.trim().toUpperCase()
  const list = getCoupons().filter((x) => x.code !== (originalCode ?? code))
  if (list.some((x) => x.code === code)) throw new Error(`Coupon ${code} already exists`)
  write(COUPONS_KEY, [{ ...c, code }, ...list])
}

export function deleteCoupon(code: string) {
  write(COUPONS_KEY, getCoupons().filter((c) => c.code !== code))
}

export const isExpired = (c: Coupon) => new Date(c.expiresAt).getTime() < Date.now()

export type CouponCheck = { ok: true; coupon: Coupon; discount: number } | { ok: false; error: string }

export function evaluateCoupon(code: string, subtotal: number): CouponCheck {
  const c = getCoupons().find((x) => x.code === code.trim().toUpperCase())
  if (!c || !c.active) return { ok: false, error: 'This coupon code is not valid' }
  if (isExpired(c)) return { ok: false, error: 'This coupon has expired' }
  if (subtotal < c.minPurchase) return { ok: false, error: `Add items worth ${formatINR(c.minPurchase - subtotal)} more to use ${c.code}` }
  let discount = Math.round((subtotal * c.percent) / 100)
  if (c.maxDiscount) discount = Math.min(discount, c.maxDiscount)
  return { ok: true, coupon: c, discount }
}
