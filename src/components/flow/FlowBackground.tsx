import { useEffect, useRef, useState, type RefObject } from 'react'
import { createFlow, type FlowOptions } from './createFlow'
import styles from './FlowBackground.module.css'

type Props = FlowOptions & {
  /** Element whose pointer movement stirs the gradient (usually the whole section). */
  area: RefObject<HTMLElement | null>
}

/**
 * Flowing WebGL2 gradient that the cursor smears and stirs.
 * Falls back to a CSS gradient when WebGL2 is unavailable
 * and holds still under prefers-reduced-motion.
 */
export function FlowBackground({ area, colors }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [fallback, setFallback] = useState(false)
  const [c0, c1, c2, c3] = colors

  useEffect(() => {
    const canvas = canvasRef.current
    const areaEl = area.current
    if (!canvas || !areaEl) return

    const flow = createFlow(canvas, { colors: [c0, c1, c2, c3] })
    if (!flow) {
      setFallback(true)
      return
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const resize = new ResizeObserver(() => {
      flow.resize()
      if (reducedMotion) flow.renderStill()
    })
    resize.observe(canvas)

    if (reducedMotion) {
      flow.renderStill()
      return () => {
        resize.disconnect()
        flow.destroy()
      }
    }

    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      flow.pointerMove(event.clientX - rect.left, event.clientY - rect.top)
    }
    const onLeave = () => flow.pointerLeave()

    // Only animate while the section is on screen.
    const visibility = new IntersectionObserver(([entry]) => flow.setRunning(entry.isIntersecting))
    visibility.observe(areaEl)

    areaEl.addEventListener('pointermove', onMove)
    areaEl.addEventListener('pointerleave', onLeave)

    return () => {
      areaEl.removeEventListener('pointermove', onMove)
      areaEl.removeEventListener('pointerleave', onLeave)
      visibility.disconnect()
      resize.disconnect()
      flow.destroy()
    }
  }, [area, c0, c1, c2, c3])

  return (
    <div className={styles.root} data-fallback={fallback} aria-hidden="true">
      {!fallback && <canvas ref={canvasRef} className={styles.canvas} />}
    </div>
  )
}
