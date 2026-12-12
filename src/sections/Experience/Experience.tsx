import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { SectionHeader } from '../../components/SectionHeader'
import { experience, links, type Role } from '../../content'
import styles from './Experience.module.css'

/**
 * Height of the reading line, as a fraction of the viewport down from the top.
 * An entry comes alive when its dot reaches it, and its years stick there.
 * Just below the middle, so the reveal plays out as the entry reaches the centre.
 */
const LINE = 0.6

const parse = (date: string) => {
  const [year, month] = date.split('-').map(Number)
  return { year, month }
}

const monthName = (month: number) => new Date(2000, month - 1).toLocaleString('en', { month: 'short' })

/** "7 yrs", "8 mos": only for dates with months; null otherwise. */
function duration(role: Role): string | null {
  const start = parse(role.start)
  const now = new Date()
  const end = role.end ? parse(role.end) : { year: now.getFullYear(), month: now.getMonth() + 1 }
  if (!start.month || !end.month) return null
  const months = (end.year - start.year) * 12 + end.month - start.month
  if (months < 12) return `${months} mo${months === 1 ? '' : 's'}`
  const years = Math.round(months / 12)
  return `${years} yr${years === 1 ? '' : 's'}`
}

/** Full range for screen readers: "Nov 2019 to present, 7 yrs". */
function spoken(role: Role) {
  const say = (date: string) => {
    const { year, month } = parse(date)
    return month ? `${monthName(month)} ${year}` : `${year}`
  }
  const span = duration(role)
  return `${say(role.start)} to ${role.end ? say(role.end) : 'present'}${span ? `, ${span}` : ''}`
}

type State = 'past' | 'active' | 'upcoming'

function Entry({ role, state }: { role: Role; state: State }) {
  const startYear = String(parse(role.start).year)
  const endLabel = role.end ? String(parse(role.end).year) : 'Now'
  const span = duration(role)

  return (
    <li className={styles.entry} data-state={state} data-kind={role.kind ?? 'work'}>
      <div className={styles.marker}>
        <p className={styles.years}>
          <span className="visually-hidden">{spoken(role)}</span>
          {/* Each digit rolls up into place when the entry is reached. */}
          <span className={styles.start} aria-hidden="true">
            {[...startYear].map((digit, i) => (
              <span key={i} className={styles.digit} style={{ '--i': i } as CSSProperties}>
                <span>{digit}</span>
              </span>
            ))}
          </span>
          <span className={styles.end} aria-hidden="true">
            <span className={styles.arrow}>→</span> {endLabel}
            {span && <span className={styles.span}> · {span}</span>}
          </span>
        </p>
        <span className={styles.dot} data-dot aria-hidden="true" />
      </div>

      <div className={styles.details}>
        <h3 className={styles.role}>{role.title}</h3>
        <p className={styles.org}>
          {role.org}
          {role.place && <span className={styles.place}> · {role.place}</span>}
        </p>
        {role.highlights.length > 0 && (
          <ul className={styles.highlights}>
            {role.highlights.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
        {role.stack && <p className={styles.stack}>{role.stack.join(' · ')}</p>}
      </div>
    </li>
  )
}

/**
 * The CV as a timeline: years on the left, the essentials on the right. A rail
 * fills with the brand gradient as you scroll; each entry's years stick to the
 * tip of the fill while you read it, and roll in as the fill reaches them.
 */
export function Experience() {
  const listRef = useRef<HTMLOListElement>(null)
  const [active, setActive] = useState(-1)

  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const dots = [...list.querySelectorAll<HTMLElement>('[data-dot]')]

    let frame = 0
    const update = () => {
      frame = 0
      const line = window.innerHeight * LINE
      // How far down the list the reading line has reached, in px.
      list.style.setProperty('--reach', `${(line - list.getBoundingClientRect().top).toFixed(1)}px`)
      // The current entry is the last whose dot is at or above the line.
      let reached = -1
      dots.forEach((dot, i) => {
        const { top, height } = dot.getBoundingClientRect()
        if (top + height / 2 <= line + 1) reached = i
      })
      setActive(reached)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])

  return (
    <section id="experience" className={styles.section} aria-labelledby="experience-title">
      <div className="container">
        <SectionHeader id="experience-title" title="*Experience*.">
          <a href={links.cv} download>
            Download full CV ↓
          </a>
        </SectionHeader>

        <ol ref={listRef} className={styles.timeline} style={{ '--line': `${LINE * 100}vh` } as CSSProperties}>
          {experience.map((role, i) => (
            <Entry
              key={`${role.org}-${role.start}`}
              role={role}
              state={i < active ? 'past' : i === active ? 'active' : 'upcoming'}
            />
          ))}
        </ol>
      </div>
    </section>
  )
}
