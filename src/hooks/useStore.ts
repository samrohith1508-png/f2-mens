/** React bindings for the demo services. Components use these hooks only. */
import { useMemo } from 'react'
import { DEFAULT_STORE_SETTINGS } from '../config/site'
import { DEMO_COUPONS } from '../data/coupons'
import { DEMO_PRODUCTS } from '../data/products'
import { getCurrentUser, SESSION_KEY, USERS_KEY } from '../services/auth.service'
import { CART_KEY, COUPON_KEY, computeBreakdown, resolveCart } from '../services/cart.service'
import { COUPONS_KEY } from '../services/coupon.service'
import { demoOrderSeed, ORDERS_KEY } from '../services/order.service'
import { PRODUCTS_KEY } from '../services/product.service'
import { SETTINGS_KEY } from '../services/settings.service'
import { getWhatsAppSettings, WA_LOGS_KEY, WA_SETTINGS_KEY } from '../services/whatsapp.service'
import { WISHLIST_KEY } from '../services/wishlist.service'
import type { CartItem, Coupon, MessageLog, Order, Product, StoreSettings, User, WhatsAppSettings } from '../types'
import { useStored } from './useStored'

const EMPTY: never[] = []

export const useProducts = () => useStored<Product[]>(PRODUCTS_KEY, DEMO_PRODUCTS)
export const useActiveProducts = () => {
  const all = useProducts()
  return useMemo(() => all.filter((p) => p.active), [all])
}
export const useProduct = (id?: string) => {
  const all = useProducts()
  return useMemo(() => all.find((p) => p.id === id), [all, id])
}

export function useCart() {
  const cart = useStored<CartItem[]>(CART_KEY, EMPTY)
  const coupon = useStored<string | null>(COUPON_KEY, null)
  const products = useProducts()
  // Settings affect delivery charges, so subscribe to them too.
  const settings = useStored<Partial<StoreSettings>>(SETTINGS_KEY, {})
  return useMemo(() => {
    const items = resolveCart(cart, products)
    return { items, coupon, breakdown: computeBreakdown(items, coupon), count: items.reduce((s, i) => s + i.quantity, 0) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart, coupon, products, settings])
}

export const useWishlist = () => useStored<string[]>(WISHLIST_KEY, EMPTY)

export const useOrders = (): Order[] => useStored<Order[]>(ORDERS_KEY, demoOrderSeed())

export const useCoupons = () => useStored<Coupon[]>(COUPONS_KEY, DEMO_COUPONS)

export function useStoreSettings(): StoreSettings {
  const saved = useStored<Partial<StoreSettings>>(SETTINGS_KEY, {})
  return useMemo(() => ({ ...DEFAULT_STORE_SETTINGS, ...saved }), [saved])
}

export function useWhatsAppSettings(): WhatsAppSettings {
  const saved = useStored<Partial<WhatsAppSettings>>(WA_SETTINGS_KEY, {})
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => getWhatsAppSettings(), [saved])
}

export const useMessageLogs = () => useStored<MessageLog[]>(WA_LOGS_KEY, EMPTY)

export function useCurrentUser() {
  const session = useStored<string | null>(SESSION_KEY, null)
  const users = useStored<User[]>(USERS_KEY, EMPTY)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => getCurrentUser(), [session, users])
}
