import { useEffect, useState } from 'react'
import { profile } from '../content'
import styles from './Nav.module.css'

/** Sections of the page, in order; each id matches a <section id>. */
const sections = [
  { id: 'experience', label: 'Experience' },
  { id: 'case-study', label: 'Case study' },
  { id: 'about', label: 'About' },
]

const initials = profile.name
  .split(' ')
  .map((word) => word[0])
  .join('')

/** Which section crosses the middle of the screen, or null over the hero. */
function useCurrentSection() {
  const [current, setCurrent] = useState<string | null>(null)

  useEffect(() => {
    const visible = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id)
          else visible.delete(entry.target.id)
        }
        setCurrent(sections.find(({ id }) => visible.has(id))?.id ?? null)
      },
      { rootMargin: '-50% 0px -50% 0px' },
    )
    for (const { id } of sections) {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [])

  return current
}

export function Nav() {
  const current = useCurrentSection()

  return (
    <header className={styles.bar}>
      <nav className={`container ${styles.nav}`} aria-label="Main">
        <a className={`glass ${styles.name}`} href="#top" aria-label={profile.name}>
          <span className={styles.full}>{profile.name}</span>
          {/* Narrow phones: initials, so the name and links fit on one line. */}
          <span className={styles.initials}>{initials}</span>
        </a>
        <ul className={`glass ${styles.links}`}>
          {sections.map(({ id, label }) => (
            <li key={id}>
              <a href={`#${id}`} aria-current={id === current ? 'location' : undefined}>
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
