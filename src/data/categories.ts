import type { Category, CategorySlug } from '../types'

/** DEMO DATA: category showcase imagery (editorial photos, not reused on products). */
export const CATEGORIES: Category[] = [
  { slug: 'casual-shirts', name: 'Casual Shirts', tagline: 'Linen, oxford & prints', image: '1792007194806-72a27dd975b0' },
  { slug: 'formal-shirts', name: 'Formal Shirts', tagline: 'Crisp office essentials', image: '1561053720-76cd73ff22c3' },
  { slug: 'oversized-tshirts', name: 'Oversized T-Shirts', tagline: 'Heavyweight street fits', image: '1622519407650-3df9883f76a5' },
  { slug: 'polo-tshirts', name: 'Polo T-Shirts', tagline: 'Smart-casual staples', image: '1537261131936-3cdff36a1ac9' },
  { slug: 'jeans', name: 'Jeans', tagline: 'Slim, straight & relaxed', image: '1542272604-787c3835535d' },
  { slug: 'formal-trousers', name: 'Formal Trousers', tagline: 'Sharp tailored lines', image: '1617137968427-85924c800a22' },
  { slug: 'casual-trousers', name: 'Casual Trousers', tagline: 'Chinos & cargos', image: '1499202977705-65f436dac18a' },
  { slug: 'hoodies', name: 'Hoodies', tagline: 'Cosy fleece layers', image: '1611817757591-c3f345024273' },
  { slug: 'jackets', name: 'Jackets', tagline: 'Denim, suede & bombers', image: '1617114919297-3c8ddb01f599' },
  { slug: 'traditional-wear', name: 'Traditional Wear', tagline: 'Kurtas & festive sets', image: '1774437557238-539e8a6555b9' },
]

export const categoryName = (slug: CategorySlug) => CATEGORIES.find((c) => c.slug === slug)?.name ?? slug

/** Top-level navigation collections (each maps to one or more categories or a rule). */
export interface NavCollection {
  slug: string
  label: string
  title: string
  description: string
  categories?: CategorySlug[]
  rule?: 'new' | 'offers'
}

export const NAV_COLLECTIONS: NavCollection[] = [
  { slug: 'men', label: 'Men', title: 'All Menswear', description: 'The complete F2 MENS wardrobe, from everyday basics to festive wear.' },
  { slug: 'shirts', label: 'Shirts', title: 'Shirts', description: 'Casual and formal shirts in premium cottons and linens.', categories: ['casual-shirts', 'formal-shirts'] },
  { slug: 't-shirts', label: 'T-Shirts', title: 'T-Shirts', description: 'Oversized tees and polos built for Indian weather.', categories: ['oversized-tshirts', 'polo-tshirts'] },
  { slug: 'jeans', label: 'Jeans', title: 'Jeans', description: 'Stretch denim in slim, straight and relaxed fits.', categories: ['jeans'] },
  { slug: 'trousers', label: 'Trousers', title: 'Trousers', description: 'Formal trousers, chinos and cargos.', categories: ['formal-trousers', 'casual-trousers'] },
  {
    slug: 'casual-wear', label: 'Casual Wear', title: 'Casual Wear', description: 'Weekend-ready shirts, tees, denim and layers.',
    categories: ['casual-shirts', 'oversized-tshirts', 'polo-tshirts', 'jeans', 'casual-trousers', 'hoodies'],
  },
  { slug: 'formal-wear', label: 'Formal Wear', title: 'Formal Wear', description: 'Boardroom-ready shirts, trousers and blazers.', categories: ['formal-shirts', 'formal-trousers', 'jackets'] },
  { slug: 'hoodies', label: 'Hoodies', title: 'Hoodies', description: 'Brushed-fleece hoodies and zip-throughs.', categories: ['hoodies'] },
  { slug: 'new-arrivals', label: 'New Arrivals', title: 'New Arrivals', description: 'Fresh drops, just landed in Palladam.', rule: 'new' },
  { slug: 'offers', label: 'Offers', title: 'Offers', description: 'Our best prices: 40% off and more.', rule: 'offers' },
]

/** Homepage / editorial imagery. Kept separate from product images. */
export const EDITORIAL = {
  hero: '1488161628813-04466f872be2',
  heroAlt: '1559582798-678dfc71ccd8',
  heroMobile: '1772678667325-e1d0978d4083',
  festive: '1759906766080-82b785c61f51',
  street: '1523205565295-f8e91625443b',
  formal: '1780337092951-7d7fc330db71',
  denim: '1537465978529-d23b17165b3b',
  store: '1441984904996-e0b6ba687e04',
  rack: '1489987707025-afc232f7ea0f',
  offers: '1519758340474-40fa8cba6584',
  newsletter: '1633655442432-620aa55d7ac1',
  about: '1769981281734-4d8cf9fe7b75',
}
