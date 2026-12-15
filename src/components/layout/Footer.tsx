import { MapPin, Clock, Phone, Mail } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CATEGORIES } from '../../data/categories'
import { useStoreSettings, useWhatsAppSettings } from '../../hooks/useStore'
import { formatMobile } from '../../utils/format'
import { FacebookIcon, InstagramIcon, WhatsAppIcon, YoutubeIcon } from '../ui/Icons'
import { Logo } from '../ui/Logo'

export function Footer() {
  const s = useStoreSettings()
  const wa = useWhatsAppSettings()
  const socials = [
    { url: s.instagramUrl, label: 'Instagram', Icon: InstagramIcon },
    { url: s.facebookUrl, label: 'Facebook', Icon: FacebookIcon },
    { url: s.youtubeUrl, label: 'YouTube', Icon: YoutubeIcon },
  ]
  const col = 'mb-4 text-[11px] font-bold tracking-[0.24em] text-gold uppercase'
  const lnk = 'block py-1 text-sm text-paper/70 transition-colors hover:text-paper'
  return (
    <footer className="bg-ink text-paper">
      <div className="container-x grid gap-10 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.3fr]">
        <div>
          <Logo light />
          <p className="mt-4 font-display text-2xl text-paper/90 italic">{s.tagline}</p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-paper/60">Premium menswear curated in Palladam for the modern Indian man. Shirts, denim, tees, layers and festive wear.</p>
          <div className="mt-6 flex gap-3">
            {socials.map(({ url, label, Icon }) =>
              url ? (
                <a key={label} href={url} target="_blank" rel="noreferrer" aria-label={label} className="flex size-10 items-center justify-center border border-paper/20 transition-colors hover:border-gold hover:text-gold"><Icon className="size-4" /></a>
              ) : (
                <span key={label} title={`${label} link: to be added by store`} className="flex size-10 cursor-not-allowed items-center justify-center border border-paper/10 text-paper/30"><Icon className="size-4" /></span>
              ),
            )}
          </div>
        </div>
        <div>
          <h4 className={col}>Shop</h4>
          {CATEGORIES.slice(0, 7).map((c) => <Link key={c.slug} to={`/category/${c.slug}`} className={lnk}>{c.name}</Link>)}
        </div>
        <div>
          <h4 className={col}>Help</h4>
          <Link to="/track" className={lnk}>Track your order</Link>
          <Link to="/shipping" className={lnk}>Shipping information</Link>
          <Link to="/returns" className={lnk}>Returns & refunds</Link>
          <Link to="/contact" className={lnk}>Customer support</Link>
          <Link to="/account" className={lnk}>My account</Link>
        </div>
        <div>
          <h4 className={col}>Company</h4>
          <Link to="/about" className={lnk}>About F2 MENS</Link>
          <Link to="/contact" className={lnk}>Contact us</Link>
          <Link to="/privacy" className={lnk}>Privacy policy</Link>
          <Link to="/terms" className={lnk}>Terms & conditions</Link>
          <Link to="/admin" className={lnk}>Store admin</Link>
        </div>
        <div>
          <h4 className={col}>Visit the store</h4>
          <ul className="space-y-3 text-sm text-paper/70">
            <li className="flex gap-3"><MapPin className="mt-0.5 size-4 shrink-0 text-gold" /><span>{s.addressLine ? `${s.addressLine}, ` : ''}{s.city}, {s.state}{s.pincode ? ` – ${s.pincode}` : ''}{!s.addressLine && <span className="block text-xs text-paper/40">Street address to be added by store</span>}</span></li>
            <li className="flex gap-3"><Clock className="mt-0.5 size-4 shrink-0 text-gold" />{s.hours}</li>
            {wa.businessNumber && (
              <li className="flex gap-3"><WhatsAppIcon className="mt-0.5 size-4 shrink-0 text-gold" /><a href={`https://wa.me/${wa.businessNumber}`} target="_blank" rel="noreferrer" className="hover:text-paper">{formatMobile(wa.businessNumber)} (WhatsApp)</a></li>
            )}
            {s.phone && <li className="flex gap-3"><Phone className="mt-0.5 size-4 shrink-0 text-gold" /><a href={`tel:${s.phone}`}>{s.phone}</a></li>}
            <li className="flex gap-3"><Mail className="mt-0.5 size-4 shrink-0 text-gold" />{s.email ? <a href={`mailto:${s.email}`}>{s.email}</a> : <span className="text-paper/40">Email to be added by store</span>}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-paper/10">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-5 text-xs text-paper/50 md:flex-row">
          <p>© {new Date().getFullYear()} F2 MENS, Palladam. All rights reserved.</p>
          <p className="flex items-center gap-2">
            <span className="border border-gold/50 px-1.5 py-0.5 text-[9px] font-bold tracking-widest text-gold uppercase">Demo build</span>
            Payments are not processed online. Orders are confirmed over WhatsApp.
          </p>
        </div>
      </div>
    </footer>
  )
}
