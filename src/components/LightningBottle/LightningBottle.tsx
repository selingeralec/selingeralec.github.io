import { useEffect, useRef } from 'react'
import { createBottle } from './createBottle'
import styles from './LightningBottle.module.css'

/** Lightning in a bottle, in ASCII. Decorative. */
export function LightningBottle({ className = '' }: { className?: string }) {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const bottle = createBottle(root)
    if (!bottle) return

    const resize = new ResizeObserver(() => bottle.resize())
    resize.observe(root)

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      bottle.renderStill()
      return () => {
        resize.disconnect()
        bottle.destroy()
      }
    }

    // Only animate while it's on screen.
    const visibility = new IntersectionObserver(([entry]) => bottle.setRunning(entry.isIntersecting))
    visibility.observe(root)
    return () => {
      visibility.disconnect()
      resize.disconnect()
      bottle.destroy()
    }
  }, [])

  return <div ref={rootRef} className={`${styles.root} ${className}`} aria-hidden="true" />
}
