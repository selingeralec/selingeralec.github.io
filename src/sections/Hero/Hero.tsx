import { links, profile } from '../../content'
import styles from './Hero.module.css'

export function Hero() {
  return (
    <header className={styles.hero}>
      <div className="container">
        <p className={styles.eyebrow}>
          {profile.name} · {profile.role} · {profile.location}
        </p>
        <h1 className={styles.headline}>{profile.headline}</h1>
        <p className={styles.intro}>{profile.intro}</p>
        <div className={styles.actions}>
          <a className={styles.primary} href="#work">
            See my work
          </a>
          <a className={styles.secondary} href={`mailto:${links.email}`}>
            Get in touch
          </a>
        </div>
      </div>
    </header>
  )
}
