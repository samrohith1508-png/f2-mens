import { read, write } from './storage'

export const WISHLIST_KEY = 'wishlist'
export const getWishlist = () => read<string[]>(WISHLIST_KEY, [])
export const isWishlisted = (id: string) => getWishlist().includes(id)

export function toggleWishlist(id: string): boolean {
  const list = getWishlist()
  const on = !list.includes(id)
  write(WISHLIST_KEY, on ? [id, ...list] : list.filter((x) => x !== id))
  return on
}

export const removeFromWishlist = (id: string) => write(WISHLIST_KEY, getWishlist().filter((x) => x !== id))
