import { links, profile } from '../content'
import styles from './Footer.module.css'

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className="container">
        <h2 className={styles.title}>Let’s talk.</h2>
        <ul className={styles.links}>
          <li>
            <a href={`mailto:${links.email}`}>Email</a>
          </li>
          <li>
            <a href={links.linkedin} target="_blank" rel="noreferrer">
              LinkedIn
            </a>
          </li>
          <li>
            <a href={links.github} target="_blank" rel="noreferrer">
              GitHub
            </a>
          </li>
          <li>
            <a href={links.cv} download>
              Download CV
            </a>
          </li>
        </ul>
        <p className={styles.small}>
          {profile.location} · {profile.languages.join(' · ')}
        </p>
      </div>
    </footer>
  )
}
