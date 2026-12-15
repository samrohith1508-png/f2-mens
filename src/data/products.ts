/**
 * DEMO DATA: 44 sample products for the F2 MENS demonstration.
 * Prices are realistic INR retail prices; stock, ratings and reviews are sample values.
 * Every image id is unique across the whole catalogue.
 * Replace with the store's real catalogue (Admin → Products, or a backend) before going live.
 */
import type { CategorySlug, Product, ProductColour, ProductTag, Review, Size } from '../types'

const C = {
  white: { name: 'White', hex: '#FFFFFF' },
  black: { name: 'Black', hex: '#111111' },
  navy: { name: 'Navy', hex: '#1F2A44' },
  skyBlue: { name: 'Sky Blue', hex: '#9CC3E6' },
  blue: { name: 'Blue', hex: '#3B5B92' },
  olive: { name: 'Olive', hex: '#6B6B3A' },
  beige: { name: 'Beige', hex: '#D8C8A8' },
  khaki: { name: 'Khaki', hex: '#B59F6B' },
  grey: { name: 'Grey', hex: '#8A8A8A' },
  charcoal: { name: 'Charcoal', hex: '#3A3A3A' },
  maroon: { name: 'Maroon', hex: '#6D1F2A' },
  green: { name: 'Bottle Green', hex: '#1F4D3A' },
  sage: { name: 'Sage', hex: '#A3B18A' },
  brown: { name: 'Brown', hex: '#6F4E37' },
  tan: { name: 'Tan', hex: '#B08158' },
  pink: { name: 'Dusty Pink', hex: '#D8A7A7' },
  lavender: { name: 'Lavender', hex: '#B7A6D6' },
  mustard: { name: 'Mustard', hex: '#D1A33B' },
  cream: { name: 'Cream', hex: '#F3EAD7' },
  indigo: { name: 'Indigo', hex: '#2E3A6B' },
  lightWash: { name: 'Light Wash', hex: '#A8BCD6' },
  midWash: { name: 'Mid Wash', hex: '#5D7AA6' },
  darkWash: { name: 'Dark Wash', hex: '#28385A' },
  red: { name: 'Red', hex: '#A4282C' },
  gold: { name: 'Gold', hex: '#C6A15B' },
} satisfies Record<string, ProductColour>

interface Seed {
  id: string
  name: string
  category: CategorySlug
  images: string[]
  mrp: number
  price: number
  colours: ProductColour[]
  tags?: ProductTag[]
  rating: number
  ratingCount: number
  fabric: string
  fit: string
  description: string
  details: string[]
  daysAgo: number
  popularity: number
  sizes?: Size[]
  stock?: number
}

const REVIEWERS = [
  ['Arun K.', 'Coimbatore'], ['Karthik R.', 'Tiruppur'], ['Vignesh S.', 'Palladam'], ['Pradeep M.', 'Erode'],
  ['Senthil N.', 'Madurai'], ['Dinesh B.', 'Salem'], ['Manoj K.', 'Chennai'], ['Rahul V.', 'Bengaluru'],
  ['Suresh P.', 'Pollachi'], ['Gokul A.', 'Udumalpet'], ['Ashwin J.', 'Kochi'], ['Hari Prasad', 'Tiruchirappalli'],
]

const REVIEW_TEXT: [number, string, string][] = [
  [5, 'Excellent quality', 'Fabric feels premium and the stitching is neat. Fits exactly as per the size chart.'],
  [5, 'Worth every rupee', 'Ordered on WhatsApp, got a confirmation quickly and the delivery was on time. Very happy.'],
  [4, 'Good fit, nice colour', 'Colour is exactly like the photos. Slightly long for me but overall a great buy.'],
  [5, 'Bought one more', 'Liked the first one so much I came back for another colour. Holds shape after washing.'],
  [4, 'Comfortable all day', 'Wore it for a full workday in the heat and it stayed comfortable. Recommended.'],
  [3, 'Decent', 'Quality is good for the price. I would size up if you prefer a relaxed fit.'],
  [5, 'Premium finish', 'Packaging was neat and the garment looks far more expensive than it is.'],
  [4, 'Nice', 'Good material and very soft. The store staff helped me choose the right size over WhatsApp.'],
]

function hashStr(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return Math.abs(h)
}

function makeReviews(id: string): Review[] {
  const h = hashStr(id)
  const count = 2 + (h % 3)
  return Array.from({ length: count }, (_, i) => {
    const [rating, title, body] = REVIEW_TEXT[(h + i * 3) % REVIEW_TEXT.length]!
    const [author, location] = REVIEWERS[(h + i * 5) % REVIEWERS.length]!
    const d = new Date('2026-12-01T10:00:00+05:30')
    d.setDate(d.getDate() - ((h >> (i + 2)) % 90) - 3)
    return { id: `${id}-r${i + 1}`, author, location, rating, title, body, date: d.toISOString(), verified: true }
  })
}

function makeStock(id: string, sizes: Size[], base = 14): Partial<Record<Size, number>> {
  const h = hashStr(id)
  const out: Partial<Record<Size, number>> = {}
  sizes.forEach((s, i) => {
    const v = (h >> (i * 3)) % (base + 1)
    out[s] = v === 0 && i % 2 === 0 ? 0 : v + (i === 1 || i === 2 ? 6 : 0)
  })
  return out
}

const ALL: Size[] = ['S', 'M', 'L', 'XL', 'XXL']
const TODAY = new Date('2026-12-15T09:00:00+05:30')

function build(s: Seed): Product {
  const created = new Date(TODAY)
  created.setDate(created.getDate() - s.daysAgo)
  const sizes = s.sizes ?? ALL
  return {
    id: s.id,
    name: s.name,
    description: s.description,
    details: s.details,
    category: s.category,
    images: s.images,
    mrp: s.mrp,
    price: s.price,
    sizes,
    colours: s.colours,
    stock: makeStock(s.id, sizes, s.stock ?? 14),
    rating: s.rating,
    ratingCount: s.ratingCount,
    reviews: makeReviews(s.id),
    tags: s.tags ?? (s.daysAgo <= 21 ? ['new'] : []),
    fabric: s.fabric,
    fit: s.fit,
    createdAt: created.toISOString(),
    popularity: s.popularity,
    active: true,
  }
}

const SEEDS: Seed[] = [
  // ---------------- Casual shirts ----------------
  {
    id: 'F2-CS-101', name: 'Palladam Linen Blend Shirt', category: 'casual-shirts',
    images: ['1782329993439-6bc0cc7bc7bf', '1740711152088-88a009e877bb', '1713881842156-3d9ef36418cc'],
    mrp: 2299, price: 1499, colours: [{ ...C.skyBlue, image: '1782329993439-6bc0cc7bc7bf' }, { ...C.navy, image: '1740711152088-88a009e877bb' }, { ...C.white, image: '1713881842156-3d9ef36418cc' }], tags: ['bestseller', 'trending'],
    rating: 4.6, ratingCount: 412, fabric: '55% Linen, 45% Cotton', fit: 'Regular fit', daysAgo: 64, popularity: 98,
    description: 'Breathable linen-cotton shirt with a soft washed hand-feel, made for warm Tamil Nadu days. Spread collar, curved hem and mother-of-pearl finish buttons.',
    details: ['Spread collar', 'Single chest pocket', 'Curved hem, wear tucked or untucked', 'Pre-washed for minimal shrinkage'],
  },
  {
    id: 'F2-CS-102', name: 'Heritage Check Oxford Shirt', category: 'casual-shirts',
    images: ['1626557981101-aae6f84aa6ff', '1611312449412-6cefac5dc3e4', '1642764873649-5c228ce3fe74'],
    mrp: 1999, price: 1199, colours: [{ ...C.grey, image: '1626557981101-aae6f84aa6ff' }, { ...C.charcoal, image: '1611312449412-6cefac5dc3e4' }, { ...C.brown, image: '1642764873649-5c228ce3fe74' }], tags: ['bestseller'],
    rating: 4.4, ratingCount: 286, fabric: '100% Cotton Oxford', fit: 'Slim fit', daysAgo: 120, popularity: 88,
    description: 'Classic gingham-check oxford shirt with a button-down collar. Smart enough for the office, relaxed enough for the weekend.',
    details: ['Button-down collar', 'Box pleat at back', 'Adjustable cuffs', 'Machine washable'],
  },
  {
    id: 'F2-CS-103', name: 'Sunset Stripe Resort Shirt', category: 'casual-shirts',
    images: ['1791631064348-0337580f80d1', '1791631064142-244fa3bfab5c'],
    mrp: 1799, price: 1099, colours: [{ ...C.brown, image: '1791631064348-0337580f80d1' }], tags: ['new', 'trending'],
    rating: 4.5, ratingCount: 64, fabric: '100% Cotton Poplin', fit: 'Relaxed fit', daysAgo: 6, popularity: 81,
    description: 'Vertical-stripe cotton shirt with a relaxed drape. Pair with beige chinos for an easy holiday look.',
    details: ['Classic collar', 'Full sleeves, roll-up friendly', 'Lightweight poplin', 'Tonal buttons'],
  },
  {
    id: 'F2-CS-104', name: 'Coffee Stripe Everyday Shirt', category: 'casual-shirts',
    images: ['1791631064276-af27e842af6a', '1791631064154-cee0331c8c1e', '1791631064425-0e7e04aa9a95'],
    mrp: 1899, price: 1149, colours: [{ ...C.brown, image: '1791631064276-af27e842af6a' }],
    rating: 4.3, ratingCount: 131, fabric: '100% Cotton', fit: 'Regular fit', daysAgo: 12, popularity: 72,
    description: 'Earthy coffee-and-cream stripes on a soft cotton base. A versatile shirt that works from college to casual Fridays.',
    details: ['Classic collar', 'Patch pocket', 'Soft enzyme wash', 'Machine washable'],
  },
  {
    id: 'F2-CS-105', name: 'Botanical Print Casual Shirt', category: 'casual-shirts',
    images: ['1622780432053-767528938f34', '1596755094514-f87e34085b2c'],
    mrp: 1699, price: 899, colours: [{ ...C.navy, image: '1622780432053-767528938f34' }, { ...C.blue, image: '1596755094514-f87e34085b2c' }], tags: ['exclusive'],
    rating: 4.2, ratingCount: 97, fabric: '100% Viscose Rayon', fit: 'Relaxed fit', daysAgo: 85, popularity: 66,
    description: 'Fluid viscose shirt with a bold botanical print. Camp collar and short sleeves make it a vacation favourite.',
    details: ['Camp collar', 'Half sleeves', 'Fluid drape', 'Gentle wash recommended'],
  },

  // ---------------- Formal shirts ----------------
  {
    id: 'F2-FS-201', name: 'Signature White Formal Shirt', category: 'formal-shirts',
    images: ['1602810318383-e386cc2a3ccf', '1603252109303-2751441dd157', '1603252109612-24fa03d145c8'],
    mrp: 2499, price: 1699, colours: [{ ...C.white, image: '1603252109612-24fa03d145c8' }, { ...C.maroon, image: '1602810318383-e386cc2a3ccf' }], tags: ['bestseller'],
    rating: 4.7, ratingCount: 538, fabric: '100% Giza Cotton, 2-ply', fit: 'Slim fit', daysAgo: 150, popularity: 99,
    description: 'The essential white shirt: 2-ply Giza cotton with a subtle sheen, a crisp cutaway collar and wrinkle-resistant finish.',
    details: ['Cutaway collar with removable stays', 'Wrinkle-resistant finish', 'Single-button cuffs', 'Long tail for tuck-in'],
  },
  {
    id: 'F2-FS-202', name: 'Boardroom Blue Twill Shirt', category: 'formal-shirts',
    images: ['1620012253295-c15cc3e65df4', '1602810316693-3667c854239a'],
    mrp: 2299, price: 1499, colours: [{ ...C.skyBlue, image: '1620012253295-c15cc3e65df4' }, { ...C.navy, image: '1602810316693-3667c854239a' }],
    rating: 4.5, ratingCount: 244, fabric: '100% Cotton Twill', fit: 'Slim fit', daysAgo: 98, popularity: 85,
    description: 'A diagonal twill weave in classic office blue. Holds a sharp crease all day.',
    details: ['Semi-spread collar', 'Twill weave', 'Easy iron', 'Single-button cuffs'],
  },
  {
    id: 'F2-FS-203', name: 'Pinstripe Executive Shirt', category: 'formal-shirts',
    images: ['1594938291221-94f18cbb5660', '1603252110481-7ba873bf42ab'],
    mrp: 2199, price: 1399, colours: [{ ...C.blue, image: '1594938291221-94f18cbb5660' }, { ...C.white, image: '1603252110481-7ba873bf42ab' }], tags: ['new'],
    rating: 4.4, ratingCount: 58, fabric: '100% Cotton', fit: 'Tailored fit', daysAgo: 9, popularity: 70,
    description: 'Fine pinstripes elongate the silhouette. A boardroom essential with a modern tailored fit.',
    details: ['Classic collar', 'Fine pinstripe', 'Tailored darts at back', 'Machine washable'],
  },
  {
    id: 'F2-FS-204', name: 'Ivory Dobby Formal Shirt', category: 'formal-shirts',
    images: ['1621072156002-e2fccdc0b176', '1602810316498-ab67cf68c8e1', '1611619668823-13e82692eddc'],
    mrp: 1999, price: 1299, colours: [{ ...C.white, image: '1621072156002-e2fccdc0b176' }, { ...C.cream, image: '1611619668823-13e82692eddc' }],
    rating: 4.3, ratingCount: 176, fabric: '100% Cotton Dobby', fit: 'Regular fit', daysAgo: 70, popularity: 74,
    description: 'Self-textured dobby cotton in a soft ivory tone. Understated detail for weddings, interviews and the office.',
    details: ['Self-textured dobby weave', 'Classic collar', 'Two-button cuffs', 'Breathable cotton'],
  },
  {
    id: 'F2-FS-205', name: 'Classic Oxford Formal Shirt', category: 'formal-shirts',
    images: ['1598032895397-b9472444bf93', '1519743670471-034311358429'],
    mrp: 1899, price: 1149, colours: [{ ...C.lavender, image: '1598032895397-b9472444bf93' }, { ...C.white, image: '1519743670471-034311358429' }], tags: ['trending'],
    rating: 4.2, ratingCount: 122, fabric: 'Cotton-rich blend', fit: 'Slim fit', daysAgo: 45, popularity: 69,
    description: 'Cool grey formal shirt that pairs with navy, black or charcoal trousers. Easy-care finish for busy weekdays.',
    details: ['Spread collar', 'Easy-care finish', 'Long sleeves', 'Machine washable'],
  },

  // ---------------- Oversized tees ----------------
  {
    id: 'F2-OT-301', name: 'Heavyweight Oversized Tee', category: 'oversized-tshirts',
    images: ['1581655353564-df123a1eb820', '1521572163474-6864f9cf17ab', '1651761179569-4ba2aa054997'],
    mrp: 1299, price: 699, colours: [{ ...C.white, image: '1521572163474-6864f9cf17ab' }], tags: ['bestseller', 'trending'],
    rating: 4.6, ratingCount: 892, fabric: '240 GSM Combed Cotton', fit: 'Oversized fit', daysAgo: 40, popularity: 100,
    description: 'Our best-selling 240 GSM tee with a boxy drop-shoulder cut. Thick, structured and made in Tiruppur.',
    details: ['240 GSM heavyweight cotton', 'Drop shoulders', 'Ribbed crew neck', 'Bio-washed, no shrink'],
  },
  {
    id: 'F2-OT-302', name: 'Sun Yellow Oversized Tee', category: 'oversized-tshirts',
    images: ['1605949405965-d49ada3f9189', '1574180566232-aaad1b5b8450'],
    mrp: 1199, price: 649, colours: [{ ...C.mustard, image: '1605949405965-d49ada3f9189' }, { ...C.white, image: '1574180566232-aaad1b5b8450' }], tags: ['new'],
    rating: 4.4, ratingCount: 77, fabric: '220 GSM Cotton', fit: 'Oversized fit', daysAgo: 4, popularity: 76,
    description: 'Bright, bold and relaxed. A statement colour tee with a soft hand-feel and generous fit.',
    details: ['220 GSM cotton', 'Drop shoulders', 'Half sleeves', 'Pre-shrunk'],
  },
  {
    id: 'F2-OT-303', name: 'Essential Oversized Tee', category: 'oversized-tshirts',
    images: ['1624970415682-3f99fae61a94', '1527719327859-c6ce80353573'],
    mrp: 1199, price: 599, colours: [{ ...C.navy, image: '1624970415682-3f99fae61a94' }, { ...C.white, image: '1527719327859-c6ce80353573' }], tags: ['bestseller'],
    rating: 4.5, ratingCount: 640, fabric: '220 GSM Cotton', fit: 'Oversized fit', daysAgo: 110, popularity: 95,
    description: 'The jet-black tee every wardrobe needs. Colour-locked dye that stays deep wash after wash.',
    details: ['Colour-locked dye', 'Drop shoulders', 'Ribbed neck', 'Machine washable'],
  },
  {
    id: 'F2-OT-304', name: 'Cloud White Boxy Tee', category: 'oversized-tshirts',
    images: ['1627225924765-552d49cf47ad', '1627225793904-a2f900a6e4cf', '1593278641722-49b1047ede21'],
    mrp: 1099, price: 549, colours: [{ ...C.white, image: '1627225924765-552d49cf47ad' }],
    rating: 4.3, ratingCount: 205, fabric: '200 GSM Cotton', fit: 'Boxy fit', daysAgo: 30, popularity: 79,
    description: 'Clean, boxy and minimal. A crisp white tee that layers under shirts and jackets.',
    details: ['Boxy cut', 'Short sleeves', 'Soft-touch finish', 'Pre-shrunk'],
  },
  {
    id: 'F2-OT-305', name: 'Sage Green Oversized Tee', category: 'oversized-tshirts',
    images: ['1523381294911-8d3cead13475', '1759572095384-1a7e646d0d4f', '1562157873-818bc0726f68'],
    mrp: 1199, price: 629, colours: [{ ...C.sage, image: '1523381294911-8d3cead13475' }, { ...C.black, image: '1759572095384-1a7e646d0d4f' }, { ...C.navy, image: '1562157873-818bc0726f68' }], tags: ['new'],
    rating: 4.4, ratingCount: 41, fabric: '220 GSM Organic Cotton', fit: 'Oversized fit', daysAgo: 2, popularity: 68,
    description: 'Organic cotton tee in rich forest green. Garment-dyed for a lived-in, vintage look.',
    details: ['Organic cotton', 'Garment dyed', 'Drop shoulders', 'Machine washable'],
  },

  // ---------------- Polos ----------------
  {
    id: 'F2-PO-401', name: 'Navy Piqué Polo', category: 'polo-tshirts',
    images: ['1770058428104-9dab343b7ccc', '1625910513413-c23b8bb81cba'],
    mrp: 1499, price: 899, colours: [{ ...C.navy, image: '1770058428104-9dab343b7ccc' }, { ...C.black, image: '1625910513413-c23b8bb81cba' }], tags: ['bestseller'],
    rating: 4.5, ratingCount: 367, fabric: '100% Cotton Piqué', fit: 'Regular fit', daysAgo: 90, popularity: 91,
    description: 'Textured piqué polo with a ribbed collar and two-button placket. Smart-casual, done right.',
    details: ['Cotton piqué', 'Ribbed collar & cuffs', 'Two-button placket', 'Side vents'],
  },
  {
    id: 'F2-PO-402', name: 'Lavender Weekend Polo', category: 'polo-tshirts',
    images: ['1775816364124-b305f2b06ce7', '1720514496161-914011a9ee02'],
    mrp: 1399, price: 849, colours: [{ ...C.lavender, image: '1775816364124-b305f2b06ce7' }, { ...C.skyBlue, image: '1720514496161-914011a9ee02' }], tags: ['new', 'trending'],
    rating: 4.3, ratingCount: 39, fabric: 'Cotton Jersey', fit: 'Slim fit', daysAgo: 7, popularity: 64,
    description: 'Soft jersey polo in a modern pastel. Pairs beautifully with black jeans or white chinos.',
    details: ['Soft jersey knit', 'Self collar', 'Three-button placket', 'Slim cut'],
  },
  {
    id: 'F2-PO-403', name: 'Classic White Polo', category: 'polo-tshirts',
    images: ['1671438118097-479e63198629', '1761956255550-e1d6d12e94be'],
    mrp: 1299, price: 799, colours: [{ ...C.white, image: '1671438118097-479e63198629' }, { ...C.tan, image: '1761956255550-e1d6d12e94be' }],
    rating: 4.4, ratingCount: 221, fabric: '100% Cotton Piqué', fit: 'Regular fit', daysAgo: 140, popularity: 82,
    description: 'Crisp white piqué polo, the cornerstone of a smart-casual wardrobe.',
    details: ['Cotton piqué', 'Ribbed collar', 'Tennis tail hem', 'Machine washable'],
  },
  {
    id: 'F2-PO-404', name: 'Midnight Tipped Polo', category: 'polo-tshirts',
    images: ['1625910513399-c9fcba54338c', '1625910513520-bed0389ce32f', '1714317438040-0e8584215699'],
    mrp: 1599, price: 999, colours: [{ ...C.black, image: '1625910513399-c9fcba54338c' }], tags: ['exclusive'],
    rating: 4.6, ratingCount: 154, fabric: 'Mercerised Cotton', fit: 'Slim fit', daysAgo: 55, popularity: 80,
    description: 'Mercerised cotton polo with contrast gold-tipped collar. A subtle signature F2 MENS detail.',
    details: ['Mercerised cotton sheen', 'Gold-tipped collar', 'Hidden placket', 'Slim cut'],
  },
  {
    id: 'F2-PO-405', name: 'Sage Textured Polo', category: 'polo-tshirts',
    images: ['1771919331453-9a52362d8909', '1779907448384-bcd21af9bbbf', '1623658580851-3b25bf83b4ea'],
    mrp: 1499, price: 749, colours: [{ ...C.sage, image: '1771919331453-9a52362d8909' }, { ...C.skyBlue, image: '1623658580851-3b25bf83b4ea' }],
    rating: 4.1, ratingCount: 88, fabric: 'Cotton Blend', fit: 'Regular fit', daysAgo: 35, popularity: 60,
    description: 'Textured knit polo with contrast sleeves. Easy everyday style for the warmer months.',
    details: ['Textured knit', 'Contrast sleeves', 'Two-button placket', 'Breathable'],
  },

  // ---------------- Jeans ----------------
  {
    id: 'F2-JN-501', name: 'Indigo Slim Stretch Jeans', category: 'jeans',
    images: ['1714143164072-7646ef5cb24d', '1714143136372-ddaf8b606da7', '1714143136367-7bb68f3f0669'],
    mrp: 2799, price: 1699, colours: [{ ...C.darkWash, image: '1714143164072-7646ef5cb24d' }, { ...C.midWash, image: '1714143136367-7bb68f3f0669' }], tags: ['bestseller'],
    rating: 4.5, ratingCount: 702, fabric: '98% Cotton, 2% Elastane', fit: 'Slim fit', daysAgo: 100, popularity: 97,
    description: 'Deep indigo stretch denim with a clean slim leg. All-day comfort with recovery that keeps its shape.',
    details: ['Five-pocket styling', 'Stretch denim', 'Mid rise', 'Zip fly'],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
  },
  {
    id: 'F2-JN-502', name: 'Light Wash Straight Jeans', category: 'jeans',
    images: ['1715758890151-2c15d5d482aa', '1541840031508-326b77c9a17e'],
    mrp: 2599, price: 1599, colours: [{ ...C.lightWash, image: '1541840031508-326b77c9a17e' }], tags: ['trending'],
    rating: 4.3, ratingCount: 198, fabric: '100% Cotton Denim', fit: 'Straight fit', daysAgo: 25, popularity: 78,
    description: 'Vintage-inspired light wash in a relaxed straight leg. Rigid cotton that softens with every wear.',
    details: ['Rigid cotton denim', 'Straight leg', 'Button fly', 'Vintage wash'],
  },
  {
    id: 'F2-JN-503', name: 'Distressed Mid Wash Jeans', category: 'jeans',
    images: ['1552252059-9d77e4059ad1', '1605518216938-7c31b7b14ad0'],
    mrp: 2999, price: 1799, colours: [{ ...C.midWash, image: '1552252059-9d77e4059ad1' }], tags: ['new'],
    rating: 4.2, ratingCount: 47, fabric: '99% Cotton, 1% Elastane', fit: 'Tapered fit', daysAgo: 10, popularity: 71,
    description: 'Subtle knee distressing on a mid-wash tapered jean. Street-ready with sneakers and an oversized tee.',
    details: ['Light distressing', 'Tapered leg', 'Comfort stretch', 'Zip fly'],
  },
  {
    id: 'F2-JN-504', name: 'Everyday Relaxed Jeans', category: 'jeans',
    images: ['1565084888279-aca607ecce0c', '1713880453396-aa0493e308ec', '1721637222188-fa7bf56ceaf5'],
    mrp: 2499, price: 1399, colours: [{ ...C.midWash, image: '1565084888279-aca607ecce0c' }, { ...C.darkWash, image: '1713880453396-aa0493e308ec' }, { ...C.lightWash, image: '1721637222188-fa7bf56ceaf5' }],
    rating: 4.4, ratingCount: 311, fabric: '100% Cotton Denim', fit: 'Relaxed fit', daysAgo: 75, popularity: 84,
    description: 'Roomy relaxed jeans for all-day comfort. Available in three washes.',
    details: ['Relaxed thigh & leg', 'Five-pocket styling', 'Mid rise', 'Zip fly'],
  },
  {
    id: 'F2-JN-505', name: 'Raw Denim Selvedge Jeans', category: 'jeans',
    images: ['1576417677416-6ca3adfb5435', '1773556663208-a03e86597258'],
    mrp: 4499, price: 2999, colours: [{ ...C.indigo, image: '1773556663208-a03e86597258' }], tags: ['exclusive'],
    rating: 4.7, ratingCount: 64, fabric: '13.5 oz Selvedge Denim', fit: 'Slim straight', daysAgo: 48, popularity: 62,
    description: 'Unwashed selvedge denim that fades to your life. A collector’s pair, limited stock.',
    details: ['13.5 oz selvedge', 'Copper rivets', 'Button fly', 'Raw, unwashed'],
    stock: 6,
  },

  // ---------------- Formal trousers ----------------
  {
    id: 'F2-FT-601', name: 'Black Tailored Trousers', category: 'formal-trousers',
    images: ['1693474865997-e1bd835a7414', '1694447814836-c93ab70f7398'],
    mrp: 2299, price: 1499, colours: [{ ...C.black, image: '1694447814836-c93ab70f7398' }, { ...C.charcoal, image: '1693474865997-e1bd835a7414' }], tags: ['bestseller'],
    rating: 4.5, ratingCount: 330, fabric: 'Poly-Viscose Suiting', fit: 'Slim fit', daysAgo: 130, popularity: 90,
    description: 'Sharp black trousers with a flat front and slim tapered leg. Pairs with every formal shirt we make.',
    details: ['Flat front', 'Hook-and-bar closure', 'Belt loops', 'Wrinkle resistant'],
  },
  {
    id: 'F2-FT-602', name: 'Navy Pleated Trousers', category: 'formal-trousers',
    images: ['1622450180332-3da1126f10a4', '1624835567150-0c530a20d8cc'],
    mrp: 2499, price: 1599, colours: [{ ...C.navy, image: '1624835567150-0c530a20d8cc' }, { ...C.grey, image: '1622450180332-3da1126f10a4' }], tags: ['new'],
    rating: 4.3, ratingCount: 52, fabric: 'Wool-feel Suiting', fit: 'Tailored fit', daysAgo: 8, popularity: 65,
    description: 'Single-pleat navy trousers with a modern tapered leg. A refined alternative to plain flat fronts.',
    details: ['Single pleat', 'Side adjusters', 'Tapered leg', 'Crease-retaining'],
  },
  {
    id: 'F2-FT-603', name: 'Charcoal Suit Trousers', category: 'formal-trousers',
    images: ['1618886614638-80e3c103d31a', '1772757844633-0f1e20b8a199'],
    mrp: 2699, price: 1799, colours: [{ ...C.charcoal, image: '1618886614638-80e3c103d31a' }, { ...C.black, image: '1772757844633-0f1e20b8a199' }],
    rating: 4.4, ratingCount: 144, fabric: 'Poly-Wool Blend', fit: 'Slim fit', daysAgo: 60, popularity: 73,
    description: 'Charcoal suiting trousers with a soft hand and natural drape. Wedding season ready.',
    details: ['Poly-wool blend', 'Flat front', 'Half lining', 'Hook-and-bar closure'],
  },
  {
    id: 'F2-FT-604', name: 'Checked Formal Trousers', category: 'formal-trousers',
    images: ['1772678595035-4ff18bac6d93', '1667284152861-36e03571486a'],
    mrp: 2599, price: 1399, colours: [{ ...C.grey, image: '1772678595035-4ff18bac6d93' }], tags: ['trending'],
    rating: 4.1, ratingCount: 76, fabric: 'Poly-Viscose', fit: 'Slim fit', daysAgo: 28, popularity: 58,
    description: 'Subtle glen check trousers that add character to your formal rotation.',
    details: ['Glen check pattern', 'Flat front', 'Slim tapered leg', 'Belt loops'],
  },

  // ---------------- Casual trousers ----------------
  {
    id: 'F2-CT-701', name: 'Stone Beige Chinos', category: 'casual-trousers',
    images: ['1789238052416-d6c439162025', '1788380944948-f5fe4a3b3a13'],
    mrp: 1999, price: 1199, colours: [{ ...C.khaki, image: '1789238052416-d6c439162025' }, { ...C.beige, image: '1788380944948-f5fe4a3b3a13' }], tags: ['bestseller'],
    rating: 4.5, ratingCount: 455, fabric: '98% Cotton Twill, 2% Elastane', fit: 'Slim fit', daysAgo: 115, popularity: 93,
    description: 'The everyday chino in stretch cotton twill. Polished enough for work, easy enough for weekends.',
    details: ['Stretch twill', 'Slant pockets', 'Button & zip closure', 'Slim tapered leg'],
  },
  {
    id: 'F2-CT-702', name: 'Relaxed Pleated Chinos', category: 'casual-trousers',
    images: ['1791573391881-98b6b072e7ff', '1788380945240-6a630ade7d2e'],
    mrp: 2199, price: 1349, colours: [{ ...C.beige, image: '1791573391881-98b6b072e7ff' }, { ...C.cream, image: '1788380945240-6a630ade7d2e' }], tags: ['new', 'trending'],
    rating: 4.4, ratingCount: 36, fabric: '100% Cotton Twill', fit: 'Relaxed fit', daysAgo: 5, popularity: 67,
    description: 'A relaxed, pleated chino with a wide leg. The modern silhouette everyone is wearing this season.',
    details: ['Front pleats', 'Wide relaxed leg', 'Extended waistband', 'Garment washed'],
  },
  {
    id: 'F2-CT-703', name: 'Black Utility Joggers', category: 'casual-trousers',
    images: ['1584865288642-42078afe6942', '1584864783592-f1d6d4fcd1d0'],
    mrp: 1799, price: 999, colours: [{ ...C.black, image: '1584865288642-42078afe6942' }],
    rating: 4.3, ratingCount: 260, fabric: 'Cotton-Poly Twill', fit: 'Jogger fit', daysAgo: 66, popularity: 77,
    description: 'Woven joggers with an elastic waist, cuffed hems and a clean front. Travel-day comfort.',
    details: ['Elastic waist with drawcord', 'Cuffed hem', 'Zip back pocket', 'Lightweight twill'],
  },
  {
    id: 'F2-CT-704', name: 'Olive Cargo Trousers', category: 'casual-trousers',
    images: ['1623200693945-ec1e9991039a', '1548883354-7622d03aca27'],
    mrp: 2299, price: 1299, colours: [{ ...C.olive, image: '1623200693945-ec1e9991039a' }, { ...C.black, image: '1548883354-7622d03aca27' }], tags: ['trending'],
    rating: 4.2, ratingCount: 118, fabric: '100% Cotton Ripstop', fit: 'Relaxed fit', daysAgo: 33, popularity: 70,
    description: 'Six-pocket cargo trousers in tough cotton ripstop. Utility style for everyday adventures.',
    details: ['Six pockets', 'Ripstop cotton', 'Adjustable hem', 'Relaxed fit'],
  },

  // ---------------- Hoodies ----------------
  {
    id: 'F2-HD-801', name: 'Midnight Fleece Hoodie', category: 'hoodies',
    images: ['1596075780750-81249df16d19', '1677538537484-324385aff147'],
    mrp: 2499, price: 1499, colours: [{ ...C.black, image: '1596075780750-81249df16d19' }, { ...C.charcoal, image: '1677538537484-324385aff147' }], tags: ['bestseller'],
    rating: 4.6, ratingCount: 389, fabric: '320 GSM Brushed Fleece', fit: 'Regular fit', daysAgo: 58, popularity: 92,
    description: 'Heavy brushed-fleece hoodie with a double-layer hood. Warm, soft and built to last.',
    details: ['320 GSM fleece', 'Double-layer hood', 'Kangaroo pocket', 'Ribbed cuffs & hem'],
  },
  {
    id: 'F2-HD-802', name: 'Sand Pullover Hoodie', category: 'hoodies',
    images: ['1564557287817-3785e38ec1f5', '1685328403732-64be6bb9d112'],
    mrp: 2299, price: 1299, colours: [{ ...C.beige, image: '1564557287817-3785e38ec1f5' }, { ...C.khaki, image: '1685328403732-64be6bb9d112' }], tags: ['new'],
    rating: 4.4, ratingCount: 62, fabric: '300 GSM Cotton Fleece', fit: 'Relaxed fit', daysAgo: 11, popularity: 69,
    description: 'Classic grey-marl pullover hoodie. The one you’ll reach for every cool evening.',
    details: ['Grey marl fleece', 'Drawcord hood', 'Kangaroo pocket', 'Relaxed fit'],
  },
  {
    id: 'F2-HD-803', name: 'Off-White Oversized Hoodie', category: 'hoodies',
    images: ['1688111421205-a0a85415b224', '1632682582909-2b3a2581eef7', '1738486260590-23c954cf29b8'],
    mrp: 2599, price: 1599, colours: [{ ...C.white, image: '1738486260590-23c954cf29b8' }, { ...C.grey, image: '1688111421205-a0a85415b224' }], tags: ['trending'],
    rating: 4.5, ratingCount: 143, fabric: '320 GSM Cotton Fleece', fit: 'Oversized fit', daysAgo: 22, popularity: 83,
    description: 'Boxy, oversized and super soft. An off-white hoodie with dropped shoulders and a deep hood.',
    details: ['Drop shoulders', 'Deep hood', 'Brushed inner', 'Oversized cut'],
  },
  {
    id: 'F2-HD-804', name: 'Camel Street Hoodie', category: 'hoodies',
    images: ['1578768079052-aa76e52ff62e', '1673092147872-5ddb03194341'],
    mrp: 2399, price: 1399, colours: [{ ...C.tan, image: '1578768079052-aa76e52ff62e' }, { ...C.black, image: '1673092147872-5ddb03194341' }],
    rating: 4.3, ratingCount: 91, fabric: '300 GSM Cotton Fleece', fit: 'Regular fit', daysAgo: 80, popularity: 63,
    description: 'Warm camel tone hoodie, a refined neutral for layering under jackets.',
    details: ['Cotton fleece', 'Kangaroo pocket', 'Flat drawcords', 'Ribbed hem'],
  },
  {
    id: 'F2-HD-805', name: 'Cobalt Zip-Through Hoodie', category: 'hoodies',
    images: ['1728394604722-c1007e3edf09', '1615397587950-3cbb55f95b77'],
    mrp: 2699, price: 1699, colours: [{ ...C.blue, image: '1728394604722-c1007e3edf09' }, { ...C.white, image: '1615397587950-3cbb55f95b77' }], tags: ['new'],
    rating: 4.2, ratingCount: 28, fabric: '300 GSM Cotton Fleece', fit: 'Regular fit', daysAgo: 3, popularity: 59,
    description: 'Full-zip hoodie in a vivid cobalt. Metal zip, split pockets and a structured hood.',
    details: ['Full metal zip', 'Split pockets', 'Structured hood', 'Ribbed cuffs'],
  },

  // ---------------- Jackets ----------------
  {
    id: 'F2-JK-901', name: 'Classic Denim Trucker Jacket', category: 'jackets',
    images: ['1516257984-b1b4d707412e', '1527016021513-b09758b777bd', '1611312449408-fcece27cdbb7'],
    mrp: 3499, price: 2299, colours: [{ ...C.lightWash, image: '1516257984-b1b4d707412e' }, { ...C.midWash, image: '1527016021513-b09758b777bd' }, { ...C.darkWash, image: '1611312449408-fcece27cdbb7' }], tags: ['bestseller'],
    rating: 4.6, ratingCount: 276, fabric: '100% Cotton Denim', fit: 'Regular fit', daysAgo: 95, popularity: 89,
    description: 'The timeless trucker jacket in sturdy cotton denim. Layer it over tees, hoodies or kurtas.',
    details: ['Button front', 'Chest flap pockets', 'Adjustable waist tabs', 'Copper-tone buttons'],
  },
  {
    id: 'F2-JK-902', name: 'Suede Finish Trucker Jacket', category: 'jackets',
    images: ['1776843370483-4f793bc14739', '1620228922597-cca58f177310'],
    mrp: 4999, price: 3299, colours: [{ ...C.brown, image: '1776843370483-4f793bc14739' }, { ...C.tan, image: '1620228922597-cca58f177310' }], tags: ['new', 'exclusive'],
    rating: 4.7, ratingCount: 33, fabric: 'Micro-suede', fit: 'Regular fit', daysAgo: 1, popularity: 74,
    description: 'Rich micro-suede jacket with a soft brushed feel. A premium layer for evenings and travel.',
    details: ['Micro-suede outer', 'Satin lining', 'Snap buttons', 'Two hand pockets'],
    stock: 8,
  },
  {
    id: 'F2-JK-903', name: 'Black Biker Jacket', category: 'jackets',
    images: ['1675877879221-871aa9f7c314', '1549237511-bbe6a0979d6a'],
    mrp: 5999, price: 3999, colours: [{ ...C.black, image: '1675877879221-871aa9f7c314' }, { ...C.charcoal, image: '1549237511-bbe6a0979d6a' }], tags: ['trending'],
    rating: 4.5, ratingCount: 87, fabric: 'Premium PU Leather', fit: 'Slim fit', daysAgo: 42, popularity: 81,
    description: 'An asymmetric-zip biker jacket in buttery vegan leather. Instantly sharpens any outfit.',
    details: ['Asymmetric zip', 'Quilted lining', 'Zip cuffs', 'Three zip pockets'],
  },
  {
    id: 'F2-JK-904', name: 'Olive Field Jacket', category: 'jackets',
    images: ['1548883354-94bcfe321cbb', '1548883354-a3fb8460973f'],
    mrp: 3999, price: 2499, colours: [{ ...C.olive, image: '1548883354-94bcfe321cbb' }],
    rating: 4.3, ratingCount: 64, fabric: 'Cotton Canvas', fit: 'Regular fit', daysAgo: 72, popularity: 61,
    description: 'Lightweight cotton canvas field jacket with a hood. Made for monsoon-season layering.',
    details: ['Cotton canvas', 'Concealed hood', 'Two-way zip', 'Four utility pockets'],
  },
  {
    id: 'F2-JK-905', name: 'Blue Denim Jacket', category: 'jackets',
    images: ['1614693348454-1e0710d21c60', '1615943168243-5b2503679e47', '1643858040625-3e806a9e5be3'],
    mrp: 3299, price: 1999, colours: [{ ...C.midWash, image: '1614693348454-1e0710d21c60' }, { ...C.lightWash, image: '1615943168243-5b2503679e47' }],
    rating: 4.4, ratingCount: 158, fabric: '100% Cotton Denim', fit: 'Regular fit', daysAgo: 38, popularity: 75,
    description: 'Washed black denim jacket with tonal stitching, the darker twin of our trucker classic.',
    details: ['Washed black denim', 'Tonal stitching', 'Chest pockets', 'Button cuffs'],
  },

  // ---------------- Traditional wear ----------------
  {
    id: 'F2-TW-951', name: 'Royal Blue Cotton Kurta Set', category: 'traditional-wear',
    images: ['1770359993283-a2c2f386584e', '1727835523550-18478cacefa2'],
    mrp: 3299, price: 2199, colours: [{ ...C.blue, image: '1770359993283-a2c2f386584e' }, { ...C.pink, image: '1727835523550-18478cacefa2' }], tags: ['new', 'bestseller'],
    rating: 4.7, ratingCount: 121, fabric: '100% Cotton', fit: 'Regular fit', daysAgo: 13, popularity: 87,
    description: 'Straight-cut cotton kurta with matching pyjama. Comfortable festive wear for Pongal, weddings and functions.',
    details: ['Kurta + pyjama set', 'Mandarin collar', 'Side slits', 'Breathable cotton'],
  },
  {
    id: 'F2-TW-952', name: 'Ivory Festive Kurta', category: 'traditional-wear',
    images: ['1774437563122-d31cda575cfe', '1729347917808-e3e35a462fec'],
    mrp: 2799, price: 1799, colours: [{ ...C.cream, image: '1729347917808-e3e35a462fec' }, { ...C.maroon, image: '1774437563122-d31cda575cfe' }], tags: ['trending'],
    rating: 4.5, ratingCount: 96, fabric: 'Cotton Silk', fit: 'Regular fit', daysAgo: 50, popularity: 78,
    description: 'Cotton-silk kurta in ivory with tonal embroidery on the placket. Elegant for temple visits and family functions.',
    details: ['Cotton silk', 'Tonal embroidery', 'Mandarin collar', 'Concealed placket'],
  },
  {
    id: 'F2-TW-953', name: 'Olive Linen Short Kurta', category: 'traditional-wear',
    images: ['1727835523545-70ee992b5763', '1744551358303-46edae8b374b'],
    mrp: 1999, price: 1299, colours: [{ ...C.sage, image: '1727835523545-70ee992b5763' }, { ...C.black, image: '1744551358303-46edae8b374b' }],
    rating: 4.3, ratingCount: 58, fabric: 'Linen Blend', fit: 'Relaxed fit', daysAgo: 62, popularity: 66,
    description: 'Short linen-blend kurta that pairs with jeans or chinos. Indo-western comfort for every day.',
    details: ['Linen blend', 'Band collar', 'Roll-up sleeves', 'Curved hem'],
  },
  {
    id: 'F2-TW-954', name: 'Golden Mandarin Kurta Shirt', category: 'traditional-wear',
    images: ['1701365676249-9d7ab5022dec', '1597157639073-69284dc0fdaf'],
    mrp: 2199, price: 1399, colours: [{ ...C.gold, image: '1701365676249-9d7ab5022dec' }], tags: ['exclusive'],
    rating: 4.4, ratingCount: 47, fabric: '100% Cotton', fit: 'Regular fit', daysAgo: 18, popularity: 63,
    description: 'Festive mustard kurta shirt with a mandarin collar. Bright, celebratory and easy to style.',
    details: ['Mandarin collar', 'Full button placket', 'Cotton', 'Festive ready'],
  },
]

export const DEMO_PRODUCTS: Product[] = SEEDS.map(build)

export function assertUniqueImages(products: Product[]): string[] {
  const seen = new Map<string, string>()
  const dupes: string[] = []
  for (const p of products) for (const i of p.images) {
    if (seen.has(i)) dupes.push(`${i} (${seen.get(i)} & ${p.id})`)
    else seen.set(i, p.id)
  }
  return dupes
}
