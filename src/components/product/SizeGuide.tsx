import type { CategorySlug } from '../../types'
import { Modal } from '../ui/Primitives'

const TOPS = [
  ['S', '38', '27.5', '17'], ['M', '40', '28.5', '17.5'], ['L', '42', '29.5', '18'], ['XL', '44', '30.5', '18.5'], ['XXL', '46', '31.5', '19'],
]
const BOTTOMS = [
  ['S', '28–30', '38', '40'], ['M', '30–32', '40', '41'], ['L', '32–34', '42', '41.5'], ['XL', '34–36', '44', '42'], ['XXL', '36–38', '46', '42'],
]
const isBottom = (c: CategorySlug) => ['jeans', 'formal-trousers', 'casual-trousers'].includes(c)

export function SizeGuide({ open, onClose, category }: { open: boolean; onClose: () => void; category: CategorySlug }) {
  const bottom = isBottom(category)
  const head = bottom ? ['Size', 'Waist (in)', 'Hip (in)', 'Length (in)'] : ['Size', 'Chest (in)', 'Length (in)', 'Shoulder (in)']
  const rows = bottom ? BOTTOMS : TOPS
  return (
    <Modal open={open} onClose={onClose} title="Size guide">
      <p className="mb-4 text-sm text-muted">Garment measurements in inches. If you are between sizes, choose the larger size for a relaxed fit. Oversized styles are cut 2–3 inches roomier by design.</p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-ink text-paper">{head.map((h) => <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold tracking-wider">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]} className="border-b border-line odd:bg-mist">{r.map((c, i) => <td key={i} className={i === 0 ? 'px-3 py-2.5 font-bold' : 'px-3 py-2.5'}>{c}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-5 grid gap-3 text-xs text-muted sm:grid-cols-2">
        <p><strong className="text-ink">How to measure chest:</strong> measure around the fullest part of your chest, under the arms.</p>
        <p><strong className="text-ink">How to measure waist:</strong> measure around your natural waistline where you wear your trousers.</p>
      </div>
      <p className="mt-4 text-xs text-muted">Still unsure? Message us on WhatsApp with your height and weight and we’ll recommend a size.</p>
    </Modal>
  )
}
