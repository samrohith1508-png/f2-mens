import type { CartItem, PriceBreakdown, Product, Size } from '../types'
import { evaluateCoupon } from './coupon.service'
import { getProducts } from './product.service'
import { getStoreSettings } from './settings.service'
import { read, write } from './storage'

export const CART_KEY = 'cart'
export const COUPON_KEY = 'cart-coupon'

export const getCart = () => read<CartItem[]>(CART_KEY, [])
export const getAppliedCoupon = () => read<string | null>(COUPON_KEY, null)

export const cartKey = (productId: string, size: Size, colour: string) => `${productId}|${size}|${colour}`

export function addToCart(product: Product, size: Size, colour: string, quantity = 1): { ok: boolean; message: string } {
  const available = product.stock[size] ?? 0
  const key = cartKey(product.id, size, colour)
  const cart = getCart()
  const existing = cart.find((i) => i.key === key)
  const nextQty = (existing?.quantity ?? 0) + quantity
  if (available <= 0) return { ok: false, message: `Size ${size} is out of stock` }
  if (nextQty > available) return { ok: false, message: `Only ${available} left in size ${size}` }
  if (nextQty > 10) return { ok: false, message: 'Maximum 10 units per item' }
  const next = existing
    ? cart.map((i) => (i.key === key ? { ...i, quantity: nextQty } : i))
    : [...cart, { key, productId: product.id, size, colour, quantity, addedAt: new Date().toISOString() }]
  write(CART_KEY, next)
  return { ok: true, message: `${product.name} added to bag` }
}

export function setQuantity(key: string, quantity: number) {
  const cart = getCart()
  write(CART_KEY, quantity <= 0 ? cart.filter((i) => i.key !== key) : cart.map((i) => (i.key === key ? { ...i, quantity } : i)))
}

export function changeSize(key: string, size: Size) {
  const cart = getCart()
  const item = cart.find((i) => i.key === key)
  if (!item) return
  const newKey = cartKey(item.productId, size, item.colour)
  const merged = cart.filter((i) => i.key !== key)
  const dup = merged.find((i) => i.key === newKey)
  write(CART_KEY, dup ? merged.map((i) => (i.key === newKey ? { ...i, quantity: i.quantity + item.quantity } : i)) : [...merged, { ...item, key: newKey, size }])
}

export const removeFromCart = (key: string) => write(CART_KEY, getCart().filter((i) => i.key !== key))

export function clearCart() {
  write(CART_KEY, [])
  write(COUPON_KEY, null)
}

export const applyCoupon = (code: string | null) => write(COUPON_KEY, code ? code.trim().toUpperCase() : null)

export interface ResolvedCartItem extends CartItem {
  product: Product
  available: number
}

/** Join cart rows with live product data; drops rows whose product was deleted. */
export function resolveCart(cart: CartItem[], products: Product[] = getProducts()): ResolvedCartItem[] {
  return cart.flatMap((i) => {
    const product = products.find((p) => p.id === i.productId)
    return product ? [{ ...i, product, available: product.stock[i.size] ?? 0 }] : []
  })
}

export function computeBreakdown(items: ResolvedCartItem[], couponCode: string | null): PriceBreakdown & { couponError?: string } {
  const settings = getStoreSettings()
  const itemCount = items.reduce((s, i) => s + i.quantity, 0)
  const mrpTotal = items.reduce((s, i) => s + i.product.mrp * i.quantity, 0)
  const subtotal = items.reduce((s, i) => s + i.product.price * i.quantity, 0)
  let couponDiscount = 0
  let couponError: string | undefined
  let appliedCode: string | undefined
  if (couponCode && subtotal > 0) {
    const r = evaluateCoupon(couponCode, subtotal)
    if (r.ok) {
      couponDiscount = r.discount
      appliedCode = r.coupon.code
    } else couponError = r.error
  }
  const delivery = subtotal === 0 || subtotal >= settings.freeDeliveryThreshold ? 0 : settings.deliveryCharge
  return {
    itemCount, mrpTotal, subtotal, productSavings: mrpTotal - subtotal,
    couponCode: appliedCode, couponDiscount, delivery,
    total: Math.max(0, subtotal - couponDiscount + delivery),
    couponError,
  }
}
