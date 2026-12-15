/** DEMO DATA: sample orders so the admin dashboard isn't empty on first load. Mobile numbers are fictitious placeholders. */
import type { Order, OrderStatus, PaymentMethod, Size } from '../types'
import { DEMO_PRODUCTS } from './products'

interface Spec {
  id: string
  daysAgo: number
  name: string
  mobile: string
  city: string
  area: string
  pincode: string
  items: [string, Size, number][]
  payment: PaymentMethod
  status: OrderStatus
}

const SPECS: Spec[] = [
  { id: 'F2-261215-DM01', daysAgo: 0, name: 'Arun Kumar', mobile: '9000000001', city: 'Palladam', area: 'NGR Road', pincode: '641664', items: [['F2-CS-101', 'L', 1], ['F2-CT-701', 'L', 1]], payment: 'cod', status: 'awaiting_confirmation' },
  { id: 'F2-261214-DM02', daysAgo: 1, name: 'Karthik Rajendran', mobile: '9000000002', city: 'Tiruppur', area: 'Avinashi Road', pincode: '641603', items: [['F2-OT-301', 'XL', 2], ['F2-JN-501', 'XL', 1]], payment: 'upi', status: 'confirmed' },
  { id: 'F2-261213-DM03', daysAgo: 2, name: 'Vignesh Sundaram', mobile: '9000000003', city: 'Coimbatore', area: 'RS Puram', pincode: '641002', items: [['F2-TW-951', 'M', 1]], payment: 'cod', status: 'packed' },
  { id: 'F2-261211-DM04', daysAgo: 4, name: 'Pradeep Mani', mobile: '9000000004', city: 'Erode', area: 'Perundurai Road', pincode: '638011', items: [['F2-JK-901', 'L', 1], ['F2-OT-303', 'L', 1]], payment: 'online', status: 'shipped' },
  { id: 'F2-261210-DM05', daysAgo: 5, name: 'Senthil Nathan', mobile: '9000000005', city: 'Palladam', area: 'Kosavampalayam', pincode: '641664', items: [['F2-FS-201', 'M', 2], ['F2-FT-601', 'M', 1]], payment: 'cod', status: 'out_for_delivery' },
  { id: 'F2-261206-DM06', daysAgo: 9, name: 'Dinesh Babu', mobile: '9000000006', city: 'Salem', area: 'Fairlands', pincode: '636016', items: [['F2-HD-801', 'XL', 1]], payment: 'upi', status: 'delivered' },
  { id: 'F2-261202-DM07', daysAgo: 13, name: 'Manoj Krishnan', mobile: '9000000007', city: 'Chennai', area: 'T. Nagar', pincode: '600017', items: [['F2-PO-401', 'L', 2], ['F2-JN-504', 'L', 1]], payment: 'online', status: 'delivered' },
  { id: 'F2-261128-DM08', daysAgo: 17, name: 'Rahul Varma', mobile: '9000000008', city: 'Pollachi', area: 'Mahalingapuram', pincode: '642002', items: [['F2-CS-102', 'M', 1]], payment: 'cod', status: 'cancelled' },
  { id: 'F2-261120-DM09', daysAgo: 25, name: 'Karthik Rajendran', mobile: '9000000002', city: 'Tiruppur', area: 'Avinashi Road', pincode: '641603', items: [['F2-TW-952', 'XL', 1], ['F2-JK-903', 'XL', 1]], payment: 'upi', status: 'delivered' },
]

const FLOW: OrderStatus[] = ['awaiting_confirmation', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered']

export function buildDemoOrders(): Order[] {
  const now = Date.now()
  return SPECS.map((s) => {
    const created = new Date(now - s.daysAgo * 86_400_000 - 3 * 3_600_000)
    const items = s.items.map(([pid, size, quantity]) => {
      const p = DEMO_PRODUCTS.find((x) => x.id === pid)!
      return { productId: p.id, name: p.name, image: p.images[0]!, category: p.category, size, colour: p.colours[0]!.name, quantity, unitPrice: p.price, unitMrp: p.mrp }
    })
    const mrpTotal = items.reduce((a, i) => a + i.unitMrp * i.quantity, 0)
    const subtotal = items.reduce((a, i) => a + i.unitPrice * i.quantity, 0)
    const delivery = subtotal >= 999 ? 0 : 79
    const steps = s.status === 'cancelled' ? ['awaiting_confirmation', 'cancelled'] as OrderStatus[] : FLOW.slice(0, FLOW.indexOf(s.status) + 1)
    const history = steps.map((st, i) => ({ status: st, at: new Date(created.getTime() + i * 9 * 3_600_000).toISOString() }))
    return {
      id: s.id,
      createdAt: created.toISOString(),
      customer: { name: s.name, mobile: s.mobile },
      address: { line1: `No. ${12 + s.daysAgo * 7}, ${s.area.split(' ')[0]} Street`, area: s.area, city: s.city, state: 'Tamil Nadu', pincode: s.pincode },
      items,
      pricing: { itemCount: items.reduce((a, i) => a + i.quantity, 0), mrpTotal, subtotal, productSavings: mrpTotal - subtotal, couponDiscount: 0, delivery, total: subtotal + delivery },
      paymentMethod: s.payment,
      paymentStatus: s.status === 'delivered' || s.payment !== 'cod' && s.status !== 'awaiting_confirmation' && s.status !== 'cancelled' ? 'paid' : 'pending',
      status: s.status,
      history,
      channel: 'whatsapp',
      whatsappConsent: true,
      isDemo: true,
    } satisfies Order
  })
}
