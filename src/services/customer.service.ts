import type { Order } from '../types'
import { getAllCustomers } from './auth.service'
import { getOrders } from './order.service'

export interface CustomerSummary {
  key: string
  name: string
  mobile: string
  email?: string
  registered: boolean
  userId?: string
  orders: Order[]
  totalSpent: number
  lastOrderAt?: string
  city?: string
  joinedAt?: string
}

/** Customers = registered accounts + guest checkouts (grouped by mobile number). */
export function getCustomers(): CustomerSummary[] {
  const orders = getOrders()
  const map = new Map<string, CustomerSummary>()
  for (const u of getAllCustomers()) {
    map.set(u.mobile, { key: u.mobile, name: u.name, mobile: u.mobile, email: u.email, registered: true, userId: u.id, orders: [], totalSpent: 0, joinedAt: u.createdAt })
  }
  for (const o of orders) {
    const k = o.customer.mobile
    const c = map.get(k) ?? { key: k, name: o.customer.name, mobile: k, email: o.customer.email, registered: false, orders: [], totalSpent: 0 }
    c.orders.push(o)
    if (o.status !== 'cancelled') c.totalSpent += o.pricing.total
    if (!c.lastOrderAt || o.createdAt > c.lastOrderAt) {
      c.lastOrderAt = o.createdAt
      c.city = o.address.city
    }
    if (!c.joinedAt || o.createdAt < c.joinedAt) c.joinedAt = c.joinedAt && c.registered ? c.joinedAt : o.createdAt
    map.set(k, c)
  }
  return [...map.values()].sort((a, b) => (b.lastOrderAt ?? b.joinedAt ?? '').localeCompare(a.lastOrderAt ?? a.joinedAt ?? ''))
}
