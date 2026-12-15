/** F2-YYMMDD-XXXX — readable, unique enough for a single store. */
export function generateOrderId(existing: Set<string> = new Set()): string {
  const d = new Date()
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  for (;;) {
    const bytes = crypto.getRandomValues(new Uint8Array(4))
    const suffix = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
    const id = `F2-${ymd}-${suffix}`
    if (!existing.has(id)) return id
  }
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`
}
