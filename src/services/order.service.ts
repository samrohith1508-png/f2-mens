import { buildDemoOrders } from '../data/demoOrders'
import type { Address, CustomerDetails, Order, OrderStatus, PaymentMethod } from '../types'
import { generateOrderId } from '../utils/id'
import { validateAddress, validateCustomer, hasErrors, normaliseMobile } from '../utils/validation'
import { computeBreakdown, resolveCart, type ResolvedCartItem } from './cart.service'
import { adjustStock, getProducts } from './product.service'
import { read, write } from './storage'

export const ORDERS_KEY = 'orders'

let demoSeed: Order[] | null = null
export const demoOrderSeed = () => (demoSeed ??= buildDemoOrders())

export const getOrders = (): Order[] => read<Order[]>(ORDERS_KEY, demoOrderSeed())
export const getOrder = (id: string) => getOrders().find((o) => o.id.toUpperCase() === id.trim().toUpperCase())

export const STATUS_FLOW: OrderStatus[] = ['awaiting_confirmation', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered']

export const STATUS_META: Record<OrderStatus, { label: string; short: string; tone: string }> = {
  awaiting_confirmation: { label: 'Awaiting WhatsApp Confirmation', short: 'Order Placed', tone: 'bg-amber-50 text-amber-800 border-amber-200' },
  confirmed: { label: 'Order Confirmed', short: 'Confirmed', tone: 'bg-sky-50 text-sky-800 border-sky-200' },
  packed: { label: 'Packed', short: 'Packed', tone: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  shipped: { label: 'Shipped', short: 'Shipped', tone: 'bg-violet-50 text-violet-800 border-violet-200' },
  out_for_delivery: { label: 'Out for Delivery', short: 'Out for Delivery', tone: 'bg-orange-50 text-orange-800 border-orange-200' },
  delivered: { label: 'Delivered', short: 'Delivered', tone: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  cancelled: { label: 'Cancelled', short: 'Cancelled', tone: 'bg-red-50 text-red-800 border-red-200' },
}

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cod: 'Cash on Delivery',
  upi: 'UPI',
  online: 'Online Payment',
}

export interface CreateOrderInput {
  customer: CustomerDetails
  address: Address
  cart: ResolvedCartItem[]
  couponCode: string | null
  paymentMethod: PaymentMethod
  whatsappConsent: boolean
  userId?: string
  /** Customer says they paid by UPI QR. Only marks the payment for manual verification. */
  upiPaidClaim?: boolean
  upiReference?: string
}

export class OrderValidationError extends Error {
  step: 1 | 2 | 3 | 4
  constructor(message: string, step: 1 | 2 | 3 | 4) {
    super(message)
    this.step = step
  }
}

/**
 * Validates everything, re-prices from live product data, reserves stock and
 * persists the order with status "Awaiting WhatsApp Confirmation".
 * Throws OrderValidationError (with the checkout step to return to) or StorageError.
 * The cart is NOT cleared here: the caller clears it only after this returns.
 */
export function createOrder(input: CreateOrderInput): Order {
  const customer = { ...input.customer, name: input.customer.name.trim(), mobile: normaliseMobile(input.customer.mobile), email: input.customer.email?.trim() || undefined }
  if (hasErrors(validateCustomer(customer))) throw new OrderValidationError('Please check your name and mobile number.', 1)
  if (hasErrors(validateAddress(input.address))) throw new OrderValidationError('Please complete your delivery address.', 2)

  const fresh = resolveCart(input.cart, getProducts())
  if (!fresh.length) throw new OrderValidationError('Your bag is empty.', 3)
  for (const i of fresh) {
    if (!i.product.active) throw new OrderValidationError(`${i.product.name} is no longer available.`, 3)
    if (!i.product.sizes.includes(i.size)) throw new OrderValidationError(`Please choose a valid size for ${i.product.name}.`, 3)
    if (!i.product.colours.some((c) => c.name === i.colour)) throw new OrderValidationError(`Please choose a valid colour for ${i.product.name}.`, 3)
    if (i.quantity < 1 || i.quantity > i.available) throw new OrderValidationError(`Only ${i.available} of ${i.product.name} (${i.size}) left in stock.`, 3)
  }
  if (!['cod', 'upi', 'online'].includes(input.paymentMethod)) throw new OrderValidationError('Select a payment method.', 4)

  const pricing = computeBreakdown(fresh, input.couponCode)
  const { couponError: _ignored, ...cleanPricing } = pricing
  void _ignored
  const orders = getOrders()
  const now = new Date().toISOString()
  const order: Order = {
    id: generateOrderId(new Set(orders.map((o) => o.id))),
    createdAt: now,
    userId: input.userId,
    customer,
    address: { ...input.address, line1: input.address.line1.trim(), area: input.address.area.trim(), city: input.address.city.trim(), pincode: input.address.pincode.trim() },
    items: fresh.map((i) => ({
      productId: i.product.id, name: i.product.name, image: i.product.images[0] ?? '', category: i.product.category,
      size: i.size, colour: i.colour, quantity: i.quantity, unitPrice: i.product.price, unitMrp: i.product.mrp,
    })),
    pricing: cleanPricing,
    paymentMethod: input.paymentMethod,
    paymentStatus: input.paymentMethod === 'upi' && input.upiPaidClaim ? 'verification_pending' : 'pending',
    upiReference: input.paymentMethod === 'upi' && input.upiPaidClaim ? input.upiReference?.trim() || undefined : undefined,
    status: 'awaiting_confirmation',
    history: [{ status: 'awaiting_confirmation', at: now, note: 'Order saved. Customer sent the order to F2 MENS on WhatsApp.' }],
    channel: 'whatsapp',
    whatsappConsent: input.whatsappConsent,
  }
  write(ORDERS_KEY, [order, ...orders])
  // Verify the write landed before the caller clears the cart.
  if (!getOrder(order.id)) throw new Error('Order could not be saved. Please try again.')
  adjustStock(order.items.map((i) => ({ productId: i.productId, size: i.size, delta: -i.quantity })))
  return order
}

export function updateOrderStatus(id: string, status: OrderStatus, note?: string): Order | undefined {
  let updated: Order | undefined
  const prev = getOrder(id)
  write(ORDERS_KEY, getOrders().map((o) => {
    if (o.id !== id || o.status === status) return o
    updated = {
      ...o,
      status,
      paymentStatus: status === 'delivered' ? 'paid' : status === 'cancelled' && o.paymentStatus === 'paid' ? 'refunded' : o.paymentStatus,
      history: [...o.history, { status, at: new Date().toISOString(), note }],
    }
    return updated
  }))
  // Restore stock on cancellation; re-reserve if an order is un-cancelled.
  if (prev && updated) {
    if (status === 'cancelled' && prev.status !== 'cancelled') adjustStock(prev.items.map((i) => ({ productId: i.productId, size: i.size, delta: i.quantity })))
    if (prev.status === 'cancelled' && status !== 'cancelled') adjustStock(prev.items.map((i) => ({ productId: i.productId, size: i.size, delta: -i.quantity })))
  }
  return updated
}

export function setPaymentStatus(id: string, paymentStatus: Order['paymentStatus']) {
  write(ORDERS_KEY, getOrders().map((o) => (o.id === id ? { ...o, paymentStatus } : o)))
}

export const ordersForMobile = (mobile: string) => getOrders().filter((o) => o.customer.mobile === normaliseMobile(mobile))
export const ordersForUser = (userId: string, mobile?: string) =>
  getOrders().filter((o) => o.userId === userId || (mobile && o.customer.mobile === normaliseMobile(mobile)))

export const isOpenOrder = (o: Order) => !['delivered', 'cancelled'].includes(o.status)
