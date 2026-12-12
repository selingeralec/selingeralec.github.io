import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { TechLogo } from '../../components/TechLogo'
import { skills, tools } from '../../content'
import styles from './SkillsMarquee.module.css'

/** -1 drifts left, 1 drifts right (while scrolling down; scrolling up flips both). */
type Direction = -1 | 1

type RowSpec = {
  label: string
  direction: Direction
  /** Resting speed in CSS pixels per second. */
  speed: number
}

const ROWS = {
  tools: { label: 'Tools I use', direction: -1, speed: 38 },
  skills: { label: 'Skills', direction: 1, speed: 30 },
} satisfies Record<string, RowSpec>
const SPECS = [ROWS.tools, ROWS.skills]

/** Extra speed per px/s of scrolling, and the most it can add (1.5 = up to 2.5x). */
const BOOST_PER_SCROLL_SPEED = 1 / 900
const MAX_BOOST = 1.5
/** Exponential easing rates (per second): boost rises fast and settles back slowly. */
const BOOST_RISE = 12
const BOOST_FALL = 2.5
/** How quickly a row's velocity follows its target: also smooths the turn-around. */
const STEER = 5

/**
 * An endless row: the list is rendered twice, side by side, on one belt that
 * slides by one list's width before looping. The copy is hidden from assistive
 * tech and search.
 */
function Row({ spec, beltRef, children }: { spec: RowSpec; beltRef: (el: HTMLDivElement | null) => void; children: ReactNode }) {
  return (
    <div className={styles.row}>
      <div ref={beltRef} className={styles.belt}>
        <ul className={styles.track} aria-label={spec.label}>
          {children}
        </ul>
        <ul className={styles.track} aria-hidden="true">
          {children}
        </ul>
      </div>
    </div>
  )
}

/**
 * Drives the belts: each drifts at its resting speed, reverses when the page is
 * scrolled up, speeds up with scroll velocity, eases back to rest when scrolling
 * stops, and slows to a halt under a hovering pointer.
 */
function useMarquee(sectionRef: RefObject<HTMLElement | null>, beltRefs: RefObject<(HTMLDivElement | null)[]>, specs: RowSpec[]) {
  useEffect(() => {
    const section = sectionRef.current
    if (!section || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const rows = beltRefs.current.flatMap((belt, i) => (belt ? [{ belt, spec: specs[i], offset: 0, velocity: 0, period: 0 }] : []))
    const canHover = window.matchMedia('(hover: hover)').matches

    // One loop is the width of a track plus the gap after it.
    const measure = () => {
      for (const row of rows) {
        const track = row.belt.firstElementChild as HTMLElement
        row.period = track.offsetWidth + parseFloat(getComputedStyle(row.belt).columnGap || '0')
      }
    }
    const resize = new ResizeObserver(measure)
    rows.forEach((row) => resize.observe(row.belt.firstElementChild!))
    measure()

    let scrollDirection: 1 | -1 = 1
    let lastScrollY = window.scrollY
    let scrolledSinceFrame = 0
    let boost = 0
    const onScroll = () => {
      const delta = window.scrollY - lastScrollY
      lastScrollY = window.scrollY
      if (delta === 0) return
      scrollDirection = delta > 0 ? 1 : -1
      scrolledSinceFrame += Math.abs(delta)
    }

    let frame = 0
    let lastTime = 0
    const tick = (now: number) => {
      // Clamp the step so a backgrounded tab doesn't jump on return.
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 1 / 60
      lastTime = now

      const scrollSpeed = scrolledSinceFrame / dt
      scrolledSinceFrame = 0
      const targetBoost = Math.min(MAX_BOOST, scrollSpeed * BOOST_PER_SCROLL_SPEED)
      boost += (targetBoost - boost) * (1 - Math.exp(-dt * (targetBoost > boost ? BOOST_RISE : BOOST_FALL)))

      for (const row of rows) {
        if (!row.period) continue
        const hovered = canHover && row.belt.parentElement!.matches(':hover')
        const target = hovered ? 0 : row.spec.speed * row.spec.direction * scrollDirection * (1 + boost)
        row.velocity += (target - row.velocity) * (1 - Math.exp(-dt * STEER))
        // Keep the offset within (-period, 0] so the copy always fills the gap.
        row.offset = (((row.offset + row.velocity * dt) % row.period) - row.period) % row.period
        row.belt.style.transform = `translate3d(${row.offset}px, 0, 0)`
      }
      frame = requestAnimationFrame(tick)
    }

    const start = () => {
      if (frame) return
      lastTime = 0
      lastScrollY = window.scrollY
      frame = requestAnimationFrame(tick)
    }
    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
    }

    // Only run while the rows are on screen.
    const visibility = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()))
    visibility.observe(section)
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      stop()
      visibility.disconnect()
      resize.disconnect()
      window.removeEventListener('scroll', onScroll)
    }
  }, [sectionRef, beltRefs, specs])
}

export function SkillsMarquee() {
  const sectionRef = useRef<HTMLElement>(null)
  const beltRefs = useRef<(HTMLDivElement | null)[]>([])
  useMarquee(sectionRef, beltRefs, SPECS)

  return (
    <section ref={sectionRef} className={styles.section} aria-labelledby="skills-title">
      <h2 id="skills-title" className="visually-hidden">
        Tools and skills
      </h2>
      <Row spec={ROWS.tools} beltRef={(el) => void (beltRefs.current[0] = el)}>
        {tools.map((tool) => (
          <li
            key={tool.name}
            className={`glass glass-hover ${styles.chip}`}
            style={{ '--glow': `#${tool.logo.hex}` } as CSSProperties}
          >
            <TechLogo logo={tool.logo} />
            {tool.name}
          </li>
        ))}
      </Row>
      <Row spec={ROWS.skills} beltRef={(el) => void (beltRefs.current[1] = el)}>
        {skills.map((skill, i) => (
          <li
            key={skill}
            className={`glass glass-hover ${styles.chip} ${styles.skill}`}
            style={{ '--glow': i % 2 ? 'var(--teal)' : 'var(--violet)' } as CSSProperties}
          >
            {skill}
          </li>
        ))}
      </Row>
    </section>
  )
}
