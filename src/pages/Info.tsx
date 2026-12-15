import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { WhatsAppIcon } from '../components/ui/Icons'
import { Breadcrumbs, DemoNotice } from '../components/ui/Primitives'
import { ProductImage } from '../components/ui/ProductImage'
import { EDITORIAL } from '../data/categories'
import { useStoreSettings, useWhatsAppSettings } from '../hooks/useStore'
import { formatINR, formatMobile } from '../utils/format'

function Page({ title, eyebrow, children }: { title: string; eyebrow?: string; children: ReactNode }) {
  return (
    <div className="container-x max-w-3xl py-8 md:py-14">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: title }]} />
      {eyebrow && <p className="eyebrow mt-6">{eyebrow}</p>}
      <h1 className="h-display mt-2 mb-8 text-4xl md:text-5xl">{title}</h1>
      <div className="space-y-5 text-[15px] leading-relaxed text-ink/80 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">{children}</div>
    </div>
  )
}

const DRAFT = <DemoNotice>Template policy text for the demo. The store owner should review it (ideally with a legal advisor) before going live.</DemoNotice>

export function About() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-ink py-24 text-paper md:py-32">
        <ProductImage src={EDITORIAL.about} alt="" width={1600} className="absolute inset-0 -z-10 opacity-40" />
        <div className="container-x max-w-3xl text-center">
          <p className="eyebrow">Our story</p>
          <h1 className="h-display mt-3 text-5xl md:text-7xl">Redefine your style.</h1>
        </div>
      </section>
      <Page title="About F2 MENS" eyebrow="Palladam, Tamil Nadu">
        <p>F2 MENS is a men’s fashion store from Palladam, in the heart of Tamil Nadu’s textile belt. We bring together sharp formals, easy casuals, street-ready tees and festive traditional wear under one roof, so every man can dress well for every moment.</p>
        <p>Our region is known for making clothes for the world. At F2 MENS we pick fabrics and fits with that same eye for quality, and price them honestly for our customers.</p>
        <h2>What we stand for</h2>
        <ul><li>Premium fabrics, tested for Indian weather</li><li>Fits that flatter real body types, S to XXL</li><li>Personal service, in store and on WhatsApp</li><li>Fair prices with no hidden charges</li></ul>
        <p><Link to="/shop/men" className="btn-primary mt-4">Shop the collection</Link></p>
      </Page>
    </>
  )
}

function Row({ Icon, label, children }: { Icon: typeof Phone; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 border-b border-line py-5"><Icon className="size-5 shrink-0 text-gold" /><div><p className="text-[10px] font-bold tracking-[0.2em] text-muted uppercase">{label}</p><div className="mt-1 text-ink">{children}</div></div></div>
  
  )
}

export function Contact() {
  const s = useStoreSettings()
  const wa = useWhatsAppSettings()
  const ph = <span className="text-muted">To be added by store</span>
  return (
    <Page title="Contact us" eyebrow="Customer support">
      <p>Questions about sizing, an order or an exchange? The fastest way to reach us is WhatsApp.</p>
      {wa.businessNumber && <a href={`https://wa.me/${wa.businessNumber}?text=${encodeURIComponent('Hello F2 MENS! I need help.')}`} target="_blank" rel="noreferrer" className="btn-whatsapp"><WhatsAppIcon className="size-4" /> Chat on WhatsApp</a>}
      <div className="mt-6">
        <Row Icon={MessageCircle} label="WhatsApp">{wa.businessNumber ? formatMobile(wa.businessNumber) : ph}</Row>
        <Row Icon={Phone} label="Phone">{s.phone ? <a href={`tel:${s.phone}`}>{s.phone}</a> : ph}</Row>
        <Row Icon={Mail} label="Email">{s.email ? <a href={`mailto:${s.email}`}>{s.email}</a> : ph}</Row>
        <Row Icon={MapPin} label="Store">{s.addressLine ? `${s.addressLine}, ` : ''}{s.city}, {s.state} {s.pincode}{!s.addressLine && <span className="block text-sm text-muted">Street address to be added by store</span>}{s.mapsUrl && <a href={s.mapsUrl} target="_blank" rel="noreferrer" className="mt-1 block text-sm font-semibold text-gold-dark underline">Open in Google Maps</a>}</Row>
        <Row Icon={Clock} label="Store hours">{s.hours}</Row>
      </div>
    </Page>
  )
}

export function Shipping() {
  const s = useStoreSettings()
  return (
    <Page title="Shipping information">
      {DRAFT}
      <ul>
        <li>Free delivery on orders of {formatINR(s.freeDeliveryThreshold)} and above. A flat {formatINR(s.deliveryCharge)} delivery charge applies below that.</li>
        <li>Palladam, Tiruppur, Coimbatore and nearby areas: usually 1–3 working days.</li>
        <li>Rest of Tamil Nadu and South India: 3–5 working days. Rest of India: 5–8 working days.</li>
        <li>Orders are dispatched after the store confirms them on WhatsApp. You’ll receive updates as the order is packed, shipped and out for delivery.</li>
        <li>Cash on Delivery is available on eligible pincodes.</li>
      </ul>
    </Page>
  )
}

export function Returns() {
  return (
    <Page title="Return & refund policy">
      {DRAFT}
      <h2>Exchanges</h2>
      <ul><li>Size exchanges within 7 days of delivery.</li><li>Items must be unworn, unwashed, with original tags and packaging.</li><li>Message us on WhatsApp with your order ID to start an exchange.</li></ul>
      <h2>Returns & refunds</h2>
      <ul><li>Returns are accepted within 7 days for damaged, defective or wrong items.</li><li>Refunds for prepaid orders are made to the original payment method within 5–7 working days after the return is received.</li><li>COD refunds are made by UPI or bank transfer.</li></ul>
      <h2>Not eligible</h2>
      <ul><li>Innerwear, items on final sale, and altered garments.</li></ul>
    </Page>
  )
}

export function Privacy() {
  return (
    <Page title="Privacy policy">
      {DRAFT}
      <p>F2 MENS respects your privacy. This policy explains what we collect and why.</p>
      <h2>What we collect</h2>
      <ul><li>Name, mobile number, optional email and delivery address to process your order.</li><li>Order history to support exchanges and tracking.</li><li>Your WhatsApp consent preference for order notifications.</li></ul>
      <h2>How we use it</h2>
      <ul><li>To confirm, deliver and support your orders.</li><li>To send order updates on WhatsApp if you opted in. Reply STOP anytime to opt out.</li><li>To send offers only if you opted in to marketing.</li></ul>
      <h2>Sharing</h2>
      <p>We share delivery details only with our delivery partners, and messages are sent through WhatsApp (Meta). We never sell your data.</p>
      <h2>Your rights</h2>
      <p>You may ask us to access, correct or delete your personal data at any time through our contact channels, in line with India’s Digital Personal Data Protection Act, 2023.</p>
    </Page>
  )
}

export function Terms() {
  return (
    <Page title="Terms & conditions">
      {DRAFT}
      <ul>
        <li>An order placed on this website is a request to purchase. It is confirmed only when F2 MENS confirms it on WhatsApp.</li>
        <li>Prices are in Indian Rupees and include applicable taxes. Prices and availability may change without notice.</li>
        <li>F2 MENS may cancel an order if an item is out of stock or if pricing errors occur; any payment received will be refunded.</li>
        <li>Coupons cannot be combined unless stated and have no cash value.</li>
        <li>Product colours may vary slightly due to screen settings and photography.</li>
        <li>These terms are governed by the laws of India. Courts in Tiruppur district, Tamil Nadu shall have jurisdiction.</li>
      </ul>
    </Page>
  )
}

export function NotFound() {
  return (
    <div className="container-x py-24 text-center">
      <p className="font-display text-8xl font-bold text-gold">404</p>
      <h1 className="h-display mt-4 text-4xl">This page went out of style</h1>
      <p className="mt-3 text-sm text-muted">The page you’re looking for doesn’t exist or has moved.</p>
      <div className="mt-8 flex justify-center gap-3"><Link to="/" className="btn-primary">Go home</Link><Link to="/shop/men" className="btn-outline">Shop all</Link></div>
    </div>
  )
}
