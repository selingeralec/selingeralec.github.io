import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { createTimelapse, type TimelapseSource } from './createTimelapse'
import { frames } from './frames.generated'
import styles from './ScrollTimelapse.module.css'

/** The frames scripts/build-frames.mjs wrote to public/timelapse/. */
const source: TimelapseSource = {
  ...frames,
  url: (index, format) => `${import.meta.env.BASE_URL}timelapse/${String(index + 1).padStart(3, '0')}.${format}`,
}

type Props = {
  /** Describes the shot for screen readers. */
  alt: string
  /** Small print under the image, e.g. a copyright line. */
  credit?: string
  /** Pinned beside the timelapse on wide screens; above it, scrolling normally, on narrow ones. */
  children?: ReactNode
  /** Frame shown with reduced motion. Defaults to the last. */
  stillFrame?: number
}

/**
 * A timelapse that plays as you scroll: it pins in place and the frames scrub
 * forwards scrolling down, backwards scrolling up. With reduced motion it's a
 * single still and nothing pins.
 */
export function ScrollTimelapse({ alt, credit, children, stillFrame = frames.count - 1 }: Props) {
  const trackRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const track = trackRef.current
    const canvas = canvasRef.current
    if (!track || !canvas) return
    const timelapse = createTimelapse(canvas, source)
    if (!timelapse) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      timelapse.showStill(stillFrame)
      return () => timelapse.destroy()
    }

    let frame = 0
    const update = () => {
      frame = 0
      const { top, height } = track.getBoundingClientRect()
      const distance = height - window.innerHeight
      const progress = distance > 0 ? Math.min(1, Math.max(0, -top / distance)) : 0
      track.style.setProperty('--progress', progress.toFixed(4))
      timelapse.setProgress(progress)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    // Start fetching about a screen before it scrolls into view.
    const nearby = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        timelapse.load()
        nearby.disconnect()
      },
      { rootMargin: '100% 0px' },
    )
    nearby.observe(track)

    // Only animate while it's on screen.
    const visibility = new IntersectionObserver(([entry]) => timelapse.setRunning(entry.isIntersecting))
    visibility.observe(track)

    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      nearby.disconnect()
      visibility.disconnect()
      timelapse.destroy()
    }
  }, [stillFrame])

  return (
    <div
      className={styles.layout}
      style={{ '--aspect': frames.width / frames.height, '--frames': frames.count } as CSSProperties}
    >
      {children && <div className={styles.aside}>{children}</div>}
      <div ref={trackRef} className={styles.track}>
        <figure className={styles.stage}>
          <div className={styles.media}>
            <canvas ref={canvasRef} className={styles.canvas} role="img" aria-label={alt} />
            <div className={styles.rail} aria-hidden="true" />
            {credit && <figcaption className={styles.credit}>{credit}</figcaption>}
          </div>
        </figure>
      </div>
    </div>
  )
}
