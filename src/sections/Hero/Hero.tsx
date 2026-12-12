import { useRef } from 'react'
import { Emphasis } from '../../components/Emphasis'
import { FlowBackground } from '../../components/flow/FlowBackground'
import { hero, links } from '../../content'
import { GRADIENT_COLORS } from '../../theme/palette'
import styles from './Hero.module.css'

/**
 * The opening: a rounded "paper" holding the flowing gradient, inset from the
 * top and sides by the same --frame and running off the bottom of the screen.
 */
export function Hero() {
  const paperRef = useRef<HTMLDivElement>(null)

  return (
    <section id="top" className={styles.hero} aria-labelledby="hero-title">
      <div ref={paperRef} className={styles.paper}>
        <FlowBackground area={paperRef} colors={GRADIENT_COLORS} />
        <div className={`container ${styles.content}`}>
          <h1 id="hero-title" className={styles.title}>
            <Emphasis text={hero.title} />
          </h1>
          <p className={styles.subtitle}>{hero.subtitle}</p>
          <div className={styles.actions}>
            <a className={styles.primary} href="#case-study">
              See my work
            </a>
            <a className={styles.secondary} href={`mailto:${links.email}`}>
              Get in touch
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
