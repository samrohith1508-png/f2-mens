import { Heart } from 'lucide-react'
import { useToast } from '../../context/ToastContext'
import { useWishlist } from '../../hooks/useStore'
import { toggleWishlist } from '../../services/wishlist.service'
import { cn } from '../../utils/format'

export function WishlistButton({ productId, name, className, withLabel = false }: { productId: string; name: string; className?: string; withLabel?: boolean }) {
  const list = useWishlist()
  const on = list.includes(productId)
  const toast = useToast()
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from wishlist` : `Add ${name} to wishlist`}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        const added = toggleWishlist(productId)
        toast.show(added ? 'Saved to wishlist' : 'Removed from wishlist', 'success', added ? { label: 'View', to: '/wishlist' } : undefined)
      }}
      className={cn('inline-flex items-center justify-center gap-2 transition-all duration-300', className)}
    >
      <Heart className={cn('size-[18px] transition-transform duration-300', on ? 'scale-110 fill-danger text-danger' : 'text-ink')} />
      {withLabel && <span>{on ? 'Wishlisted' : 'Wishlist'}</span>}
    </button>
  )
}
