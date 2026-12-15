import { useState } from 'react'
import { cn } from '../../utils/format'
import { img } from '../../utils/image'

/**
 * Responsive product photo with a branded fallback, so a missing/blocked
 * image never leaves a broken icon on screen.
 */
export function ProductImage({
  src, alt, width = 800, className, imgClassName, eager = false,
}: { src?: string; alt: string; width?: number; className?: string; imgClassName?: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const showFallback = !src || failed
  return (
    <div className={cn('relative overflow-hidden bg-mist', className)}>
      {!showFallback && (
        <img
          src={img(src!, width)}
          srcSet={src!.startsWith('data:') || src!.startsWith('http') ? undefined : `${img(src!, Math.round(width / 2))} ${Math.round(width / 2)}w, ${img(src!, width)} ${width}w, ${img(src!, width * 2)} ${width * 2}w`}
          sizes={`(max-width: 640px) 50vw, ${width}px`}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn('absolute inset-0 h-full w-full object-cover transition-opacity duration-500', loaded ? 'opacity-100' : 'opacity-0', imgClassName)}
        />
      )}
      {(showFallback || !loaded) && (
        <div className={cn('absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-mist to-gold-soft/60', !showFallback && 'animate-pulse')}>
          <span className="font-display text-4xl font-bold text-gold/70">F2</span>
          {showFallback && <span className="px-4 text-center text-[10px] font-semibold tracking-[0.2em] text-muted uppercase">{alt}</span>}
        </div>
      )}
    </div>
  )
}
