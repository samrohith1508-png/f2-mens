// ---------- Catalogue ----------
export type Size = 'S' | 'M' | 'L' | 'XL' | 'XXL'
export const ALL_SIZES: Size[] = ['S', 'M', 'L', 'XL', 'XXL']

export type CategorySlug =
  | 'casual-shirts'
  | 'formal-shirts'
  | 'oversized-tshirts'
  | 'polo-tshirts'
  | 'jeans'
  | 'formal-trousers'
  | 'casual-trousers'
  | 'hoodies'
  | 'jackets'
  | 'traditional-wear'

export interface Category {
  slug: CategorySlug
  name: string
  tagline: string
  image: string
}

export interface ProductColour {
  name: string
  hex: string
  /** Photo (one of the product's images) shown when this colour is picked. */
  image?: string
}

export interface Review {
  id: string
  author: string
  location: string
  rating: number
  title: string
  body: string
  date: string
  verified: boolean
}

export interface Product {
  id: string
  name: string
  description: string
  details: string[]
  category: CategorySlug
  images: string[]
  mrp: number
  price: number
  sizes: Size[]
  colours: ProductColour[]
  stock: Partial<Record<Size, number>>
  rating: number
  ratingCount: number
  reviews: Review[]
  tags: ProductTag[]
  fabric: string
  fit: string
  createdAt: string
  popularity: number
  active: boolean
}

export type ProductTag = 'new' | 'bestseller' | 'trending' | 'exclusive'

// ---------- Cart / wishlist ----------
export interface CartItem {
  key: string
  productId: string
  size: Size
  colour: string
  quantity: number
  addedAt: string
}

export interface Coupon {
  code: string
  description: string
  percent: number
  minPurchase: number
  maxDiscount?: number
  expiresAt: string
  active: boolean
}

export interface PriceBreakdown {
  itemCount: number
  mrpTotal: number
  subtotal: number
  productSavings: number
  couponCode?: string
  couponDiscount: number
  delivery: number
  total: number
}

// ---------- Orders ----------
export type PaymentMethod = 'cod' | 'upi' | 'online'
export type PaymentStatus = 'pending' | 'verification_pending' | 'paid' | 'refunded'

export type OrderStatus =
  | 'awaiting_confirmation'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'

export interface CustomerDetails {
  name: string
  mobile: string
  email?: string
}

export interface Address {
  id?: string
  label?: string
  line1: string
  area: string
  city: string
  state: string
  pincode: string
  instructions?: string
}

export interface OrderItem {
  productId: string
  name: string
  image: string
  category: CategorySlug
  size: Size
  colour: string
  quantity: number
  unitPrice: number
  unitMrp: number
}

export interface OrderEvent {
  status: OrderStatus
  at: string
  note?: string
}

export interface Order {
  id: string
  createdAt: string
  userId?: string
  customer: CustomerDetails
  address: Address
  items: OrderItem[]
  pricing: PriceBreakdown
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  /** UPI transaction reference the customer typed after paying by QR (unverified). */
  upiReference?: string
  status: OrderStatus
  history: OrderEvent[]
  channel: 'whatsapp'
  whatsappConsent: boolean
  isDemo?: boolean
}

// ---------- Users ----------
export interface User {
  id: string
  name: string
  email: string
  mobile: string
  passwordHash: string
  salt: string
  addresses: Address[]
  createdAt: string
  marketingOptIn: boolean
}

export type PublicUser = Omit<User, 'passwordHash' | 'salt'>

// ---------- WhatsApp ----------
export type NotificationType =
  | 'order_confirmed'
  | 'order_packed'
  | 'order_shipped'
  | 'out_for_delivery'
  | 'order_delivered'
  | 'order_cancelled'

export interface WhatsAppSettings {
  businessNumber: string
  demoMode: boolean
  apiBaseUrl: string
  templates: Record<NotificationType, string>
  cloudTemplateNames: Record<NotificationType, string>
}

export type MessageLogStatus = 'link_opened' | 'queued' | 'sent' | 'delivered' | 'read' | 'failed'

export interface MessageLog {
  id: string
  orderId: string
  to: string
  type: NotificationType | 'order_request'
  mode: 'demo_link' | 'cloud_api'
  status: MessageLogStatus
  body: string
  createdAt: string
  updatedAt: string
  attempts: number
  error?: string
  providerMessageId?: string
}

// ---------- Store settings ----------
export interface StoreSettings {
  storeName: string
  tagline: string
  addressLine: string
  city: string
  state: string
  pincode: string
  phone: string
  email: string
  hours: string
  mapsUrl: string
  instagramUrl: string
  facebookUrl: string
  youtubeUrl: string
  freeDeliveryThreshold: number
  deliveryCharge: number
  announcement: string
  /** Store UPI ID (VPA) for QR payments, e.g. name@bank. Empty = demo QR only. */
  upiId: string
  /** Name shown in the customer's UPI app. */
  upiName: string
}
