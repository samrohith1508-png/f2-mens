import { ArrowRight, BadgePercent, Clock, MapPin, MessageCircle, RotateCcw, ShieldCheck, Truck, Quote } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ProductCard, ProductRail } from '../components/product/ProductCard'
import { WhatsAppIcon } from '../components/ui/Icons'
import { ProductImage } from '../components/ui/ProductImage'
import { SectionHeading } from '../components/ui/Primitives'
import { Stars } from '../components/ui/Stars'
import { useToast } from '../context/ToastContext'
import { CATEGORIES, EDITORIAL } from '../data/categories'
import { TESTIMONIALS } from '../data/testimonials'
import { useActiveProducts, useCoupons, useStoreSettings, useWhatsAppSettings } from '../hooks/useStore'
import { isExpired } from '../services/coupon.service'
import { productDiscount } from '../services/product.service'
import { read, write } from '../services/storage'
import { cn, discountPercent, formatINR, formatMobile } from '../utils/format'
import type { CategorySlug } from '../types'
import { img } from '../utils/image'
import { isValidEmail } from '../utils/validation'

function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-ink text-paper">
      <picture>
        <source media="(max-width: 767px)" srcSet={img(EDITORIAL.heroMobile, 900)} />
        <img src={img(EDITORIAL.hero, 2000)} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover object-[78%_center] md:object-[center_30%]" fetchPriority="high" onError={(e) => { e.currentTarget.style.display = 'none' }} />
      </picture>
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/75 to-ink/10 max-md:bg-gradient-to-t max-md:via-ink/60" />
      <div className="container-x flex min-h-[460px] flex-col justify-end pt-16 pb-12 md:min-h-[540px] md:justify-center md:pb-44">
        <div className="max-w-xl">
          <p className="mb-4 inline-flex animate-fade-up items-center gap-2 rounded-full bg-gold/15 px-3 py-1 text-[12px] font-semibold text-gold ring-1 ring-gold/40">Winter–Festive Edit 2026 · Palladam</p>
          <h1 className="h-display animate-fade-up text-[48px] leading-[0.98] [animation-delay:80ms] md:text-[76px]">
            Redefine <span className="text-gold italic">your style.</span>
          </h1>
          <p className="mt-5 max-w-md animate-fade-up text-[15px] leading-relaxed text-paper/80 [animation-delay:160ms]">
            Premium shirts, denim, tees and festive wear for the modern Indian man. Up to 40% off, Cash on Delivery, and one-tap ordering on WhatsApp.
          </p>
          <div className="mt-7 flex animate-fade-up flex-wrap gap-3 [animation-delay:240ms]">
            <Link to="/shop/men" className="btn-gold px-8">Shop now <ArrowRight className="size-4" /></Link>
            <Link to="/shop/offers" className="btn border border-paper/50 text-paper hover:bg-paper hover:text-ink">Today’s deals</Link>
          </div>
        </div>
      </div>
    </section>
  )
}

function QuadCards() {
  const products = useActiveProducts()
  const cards: { title: string; cats: CategorySlug[]; to: string; link: string }[] = [
    { title: 'Shirts for every occasion', cats: ['casual-shirts', 'formal-shirts'], to: '/shop/shirts', link: 'See all shirts' },
    { title: 'Denim & trousers', cats: ['jeans', 'formal-trousers', 'casual-trousers'], to: '/shop/trousers', link: 'Shop bottoms' },
    { title: 'Street-ready tees & hoodies', cats: ['oversized-tshirts', 'polo-tshirts', 'hoodies'], to: '/shop/casual-wear', link: 'Explore casual wear' },
    { title: 'Festive & layering edit', cats: ['traditional-wear', 'jackets'], to: '/category/traditional-wear', link: 'See the festive edit' },
  ]
  return (
    <section className="relative z-10 bg-mist pb-4 md:-mt-36 md:bg-transparent">
      <div className="container-x grid gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-4 md:pt-0">
        {cards.map((c) => {
          const picks = products.filter((p) => c.cats.includes(p.category)).sort((a, b) => b.popularity - a.popularity).slice(0, 4)
          return (
            <div key={c.title} className="flex flex-col rounded-xl bg-paper p-5 shadow-[0_4px_20px_rgba(0,0,0,0.08)]">
              <h2 className="text-[19px] leading-snug font-bold">{c.title}</h2>
              <div className="mt-3 grid flex-1 grid-cols-2 gap-3">
                {picks.map((p) => (
                  <Link key={p.id} to={`/product/${p.id}`} className="group">
                    <ProductImage src={p.images[0]} alt={p.name} width={240} className="aspect-square rounded-md" imgClassName="transition-transform duration-500 group-hover:scale-105" />
                    <span className="mt-1 block truncate text-[12px] text-ink/80">{p.name}</span>
                    <span className="block text-[12px]"><b>{formatINR(p.price)}</b> <span className="text-danger">-{discountPercent(p.mrp, p.price)}%</span></span>
                  </Link>
                ))}
              </div>
              <Link to={c.to} className="mt-3 text-[13px] font-semibold text-gold-dark hover:underline">{c.link}</Link>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function TrustStrip() {
  const s = useStoreSettings()
  const items = [
    { Icon: Truck, title: 'Free delivery', text: `On orders above ${formatINR(s.freeDeliveryThreshold)}` },
    { Icon: WhatsAppIcon, title: 'Order on WhatsApp', text: 'Confirmed by our team' },
    { Icon: RotateCcw, title: '7-day exchange', text: 'Easy size exchanges' },
    { Icon: ShieldCheck, title: 'Cash on Delivery', text: 'Pay when it arrives' },
  ]
  return (
    <section className="border-b border-line">
      <div className="container-x grid grid-cols-2 gap-y-6 py-7 md:grid-cols-4">
        {items.map(({ Icon, title, text }) => (
          <div key={title} className="flex items-center gap-3 md:justify-center">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-mist"><Icon className="size-5 text-gold-dark" /></span>
            <div><p className="text-sm font-bold">{title}</p><p className="text-xs text-muted">{text}</p></div>
          </div>
        ))}
      </div>
    </section>
  )
}

function CategoryShowcase() {
  return (
    <section className="container-x py-16 md:py-24">
      <SectionHeading eyebrow="Shop by category" title="Find your fit" action={<Link to="/categories" className="link-underline hidden text-xs font-bold tracking-[0.18em] uppercase md:inline">All categories</Link>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5 md:gap-4">
        {CATEGORIES.map((c, i) => (
          <Link key={c.slug} to={`/category/${c.slug}`} className={cn('group relative block overflow-hidden', i === 0 ? 'col-span-2 row-span-2 aspect-square md:aspect-auto' : 'aspect-[4/5]')}>
            <ProductImage src={c.image} alt={c.name} width={i === 0 ? 900 : 480} className="absolute inset-0" imgClassName="transition-transform duration-[1200ms] group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4 text-paper md:p-5">
              <h3 className={cn('h-display leading-tight', i === 0 ? 'text-3xl md:text-4xl' : 'text-xl md:text-2xl')}>{c.name}</h3>
              <p className="mt-1 flex items-center gap-1 text-[11px] tracking-[0.14em] text-paper/80 uppercase">{c.tagline} <ArrowRight className="size-3 transition-transform group-hover:translate-x-1" /></p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

function TrendingCollections() {
  const cards = [
    { title: 'The Festive Edit', text: 'Kurtas & sets for Pongal and wedding season', image: EDITORIAL.festive, to: '/category/traditional-wear' },
    { title: 'Street Uniform', text: 'Oversized tees, hoodies and relaxed denim', image: EDITORIAL.street, to: '/shop/casual-wear' },
    { title: 'Boardroom Ready', text: 'Crisp shirts and tailored trousers', image: EDITORIAL.formal, to: '/shop/formal-wear' },
  ]
  return (
    <section className="bg-mist py-16 md:py-24">
      <div className="container-x">
        <SectionHeading eyebrow="Trending collections" title="Curated for the season" align="center" />
        <div className="grid gap-4 md:grid-cols-3 md:gap-6">
          {cards.map((c) => (
            <Link key={c.title} to={c.to} className="group relative block aspect-[4/5] overflow-hidden md:aspect-[3/4]">
              <ProductImage src={c.image} alt={c.title} width={700} className="absolute inset-0" imgClassName="transition-transform duration-[1400ms] group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-paper md:p-8">
                <h3 className="h-display text-3xl md:text-4xl">{c.title}</h3>
                <p className="mt-2 text-sm text-paper/75">{c.text}</p>
                <span className="mt-5 inline-flex items-center gap-2 border-b border-gold pb-1 text-[11px] font-bold tracking-[0.2em] text-gold uppercase">Explore <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" /></span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

function Offers() {
  const coupons = useCoupons().filter((c) => c.active && !isExpired(c)).slice(0, 3)
  const toast = useToast()
  return (
    <section className="relative isolate overflow-hidden bg-ink text-paper">
      <img src={img(EDITORIAL.offers, 1600)} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-25" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none' }} />
      <div className="container-x grid items-center gap-10 py-16 md:grid-cols-[1fr_1.2fr] md:py-24">
        <div>
          <p className="eyebrow mb-3">Exclusive offers</p>
          <h2 className="h-display text-5xl leading-none md:text-6xl">Up to <span className="text-gold">40% off</span><br />the season’s best.</h2>
          <p className="mt-5 max-w-sm text-sm text-paper/70">Stack store prices with an F2 MENS coupon at checkout. Limited period only.</p>
          <Link to="/shop/offers" className="btn-gold mt-8">Shop offers <ArrowRight className="size-4" /></Link>
        </div>
        <div className="grid gap-3">
          {coupons.map((c) => (
            <div key={c.code} className="flex items-center gap-4 border border-dashed border-gold/60 bg-ink/60 p-4 backdrop-blur md:p-5">
              <BadgePercent className="size-8 shrink-0 text-gold" />
              <div className="flex-1">
                <p className="font-display text-2xl font-semibold">{c.percent}% OFF</p>
                <p className="text-xs text-paper/70">{c.description}</p>
              </div>
              <button
                onClick={() => { navigator.clipboard?.writeText(c.code).catch(() => {}); toast.show(`Code ${c.code} copied. Apply it in your bag.`) }}
                className="border border-gold px-3 py-2 font-mono text-sm font-bold tracking-widest text-gold transition-colors hover:bg-gold hover:text-ink"
              >{c.code}</button>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Testimonials() {
  return (
    <section className="container-x py-16 md:py-24">
      <SectionHeading eyebrow="Customer stories" title="Loved across Kongu Nadu" align="center" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {TESTIMONIALS.map((t) => (
          <figure key={t.name} className="flex flex-col border border-line p-6 transition-shadow hover:shadow-lg">
            <Quote className="mb-4 size-7 text-gold" />
            <blockquote className="flex-1 text-sm leading-relaxed text-ink/80">“{t.quote}”</blockquote>
            <figcaption className="mt-6 flex items-center justify-between border-t border-line pt-4">
              <span><span className="block text-sm font-semibold">{t.name}</span><span className="text-xs text-muted">{t.place}</span></span>
              <Stars value={t.rating} />
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="mt-6 text-center text-[11px] text-muted">Sample testimonials for demonstration.</p>
    </section>
  )
}

function Newsletter() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const toast = useToast()
  return (
    <section className="relative isolate overflow-hidden bg-mist">
      <div className="container-x grid items-center gap-8 py-14 md:grid-cols-2 md:py-20">
        <div>
          <p className="eyebrow mb-2">The F2 list</p>
          <h2 className="h-display text-4xl md:text-5xl">First look at new drops.</h2>
          <p className="mt-3 text-sm text-muted">Early access to new arrivals, festive edits and members-only offers. No spam, unsubscribe anytime.</p>
        </div>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            if (!isValidEmail(email)) return setError('Please enter a valid email address')
            const list = read<string[]>('newsletter', [])
            if (!list.includes(email.toLowerCase())) write('newsletter', [...list, email.toLowerCase()])
            setEmail('')
            setError('')
            toast.show('You’re on the list. Welcome to F2 MENS!')
          }}
        >
          <div className="flex flex-col gap-2 sm:flex-row">
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="Your email address" aria-label="Email address" className={cn('input flex-1', error && 'input-error')} />
            <button className="btn-primary">Subscribe</button>
          </div>
          {error && <p className="mt-2 text-xs text-danger">{error}</p>}
          <p className="mt-2 text-[11px] text-muted">Demo: subscriptions are saved in this browser only.</p>
        </form>
      </div>
    </section>
  )
}

function StoreInfo() {
  const s = useStoreSettings()
  const wa = useWhatsAppSettings()
  return (
    <section className="container-x grid gap-8 py-16 md:grid-cols-2 md:items-center md:py-24">
      <ProductImage src={EDITORIAL.store} alt="Inside the F2 MENS store" width={900} className="aspect-[4/3]" />
      <div>
        <p className="eyebrow mb-2">Visit us</p>
        <h2 className="h-display text-4xl md:text-5xl">The F2 MENS store, Palladam</h2>
        <p className="mt-4 text-sm leading-relaxed text-muted">Try before you buy, get your fit checked, or pick up your WhatsApp order in store. Our team is happy to help you style a complete look.</p>
        <ul className="mt-6 space-y-3 text-sm">
          <li className="flex gap-3"><MapPin className="size-5 shrink-0 text-gold" /><span>{s.addressLine ? `${s.addressLine}, ` : ''}{s.city}, {s.state} {s.pincode}{!s.addressLine && <span className="block text-xs text-muted">Full street address to be added by the store</span>}</span></li>
          <li className="flex gap-3"><Clock className="size-5 shrink-0 text-gold" />{s.hours}</li>
          {wa.businessNumber && <li className="flex gap-3"><MessageCircle className="size-5 shrink-0 text-gold" />WhatsApp: {formatMobile(wa.businessNumber)}</li>}
        </ul>
        <div className="mt-8 flex flex-wrap gap-3">
          {s.mapsUrl ? <a href={s.mapsUrl} target="_blank" rel="noreferrer" className="btn-primary">Get directions</a> : <Link to="/contact" className="btn-primary">Contact & directions</Link>}
          {wa.businessNumber && <a href={`https://wa.me/${wa.businessNumber}?text=${encodeURIComponent('Hello F2 MENS! I have a question.')}`} target="_blank" rel="noreferrer" className="btn-whatsapp"><WhatsAppIcon className="size-4" /> Chat with us</a>}
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  const products = useActiveProducts()
  const newArrivals = useMemo(() => [...products].filter((p) => p.tags.includes('new')).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8), [products])
  const bestSellers = useMemo(() => [...products].filter((p) => p.tags.includes('bestseller')).sort((a, b) => b.popularity - a.popularity).slice(0, 4), [products])
  const featured = useMemo(() => [...products].filter((p) => p.tags.includes('exclusive') || p.tags.includes('trending')).sort((a, b) => productDiscount(b) - productDiscount(a)).slice(0, 8), [products])

  return (
    <>
      <Hero />
      <QuadCards />
      <TrustStrip />

      <section className="container-x py-16 md:py-24">
        <SectionHeading eyebrow="Just landed" title="New arrivals" action={<Link to="/shop/new-arrivals" className="link-underline text-xs font-bold tracking-[0.18em] whitespace-nowrap uppercase">View all</Link>} />
        <ProductRail products={newArrivals.slice(0, 4)} />
        {newArrivals.length > 4 && <div className="mt-6 hidden lg:block"><ProductRail products={newArrivals.slice(4, 8)} /></div>}
      </section>

      <TrendingCollections />

      <section className="container-x py-16 md:py-24">
        <SectionHeading eyebrow="Most loved" title="Best sellers" action={<Link to="/shop/men?sort=popular" className="link-underline text-xs font-bold tracking-[0.18em] whitespace-nowrap uppercase">Shop all</Link>} />
        <div className="grid gap-6 lg:grid-cols-[1.1fr_2fr]">
          <Link to="/category/oversized-tshirts" className="group relative hidden overflow-hidden lg:block">
            <ProductImage src={EDITORIAL.denim} alt="Best sellers" width={700} className="absolute inset-0" imgClassName="transition-transform duration-[1400ms] group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/80 to-transparent" />
            <div className="absolute bottom-0 p-8 text-paper">
              <p className="eyebrow mb-2">Bestseller</p>
              <h3 className="h-display text-4xl">The everyday essentials</h3>
            </div>
          </Link>
          <div className="grid grid-cols-2 gap-4 lg:gap-6">
            {bestSellers.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      </section>

      <Offers />
      <CategoryShowcase />

      <section className="bg-mist py-16 md:py-24">
        <div className="container-x">
          <SectionHeading eyebrow="Handpicked" title="Featured products" action={<Link to="/shop/men" className="link-underline text-xs font-bold tracking-[0.18em] whitespace-nowrap uppercase">View all</Link>} />
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
            {featured.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      </section>

      <Testimonials />
      <Newsletter />
      <StoreInfo />
    </>
  )
}
