/** Unsplash CDN helper. Product data stores only the photo id. */
export function img(id: string, width = 800, height?: number): string {
  if (id.startsWith('http') || id.startsWith('data:') || id.startsWith('/')) return id
  const h = height ? `&h=${height}` : ''
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}${h}&q=80`
}
