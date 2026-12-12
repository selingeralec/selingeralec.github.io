import { Emphasis } from '../../components/Emphasis'
import { Flag } from '../../components/Flag'
import { Icon, type IconName } from '../../components/Icon'
import { ScrollTimelapse } from '../../components/ScrollTimelapse/ScrollTimelapse'
import { links, profile, timelapse } from '../../content'
import type { ReactNode } from 'react'
import styles from './About.module.css'

/** One fact: an icon standing in for the label (kept for screen readers), then the value. */
function Fact({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) {
  return (
    <div className={styles.fact}>
      <dt className={styles.icon}>
        <Icon name={icon} />
        <span className="visually-hidden">{label}</span>
      </dt>
      <dd>{children}</dd>
    </div>
  )
}

/** About me, pinned beside the astrophotography timelapse that scrubs as you scroll. */
export function About() {
  return (
    <section id="about" className={styles.section} aria-labelledby="about-title">
      <div className="container">
        <ScrollTimelapse alt={timelapse.alt} credit={timelapse.credit}>
          <h2 id="about-title" className={styles.title}>
            <Emphasis text="About *me*." />
          </h2>
          <p className={styles.intro}>{profile.intro}</p>

          <dl className={styles.facts}>
            <Fact icon="briefcase" label="Role">
              {profile.role}
            </Fact>
            <Fact icon="pin" label="Based in">
              {profile.location}
            </Fact>
            <Fact icon="speech" label="Languages">
              <ul className={styles.languages}>
                {profile.languages.map(({ name, flag }) => (
                  <li key={name} className={styles.bubble}>
                    <Flag code={flag} />
                    {name}
                  </li>
                ))}
              </ul>
            </Fact>
            <Fact icon="download" label="CV">
              <a href={links.cv} download>
                Download CV (PDF)
              </a>
            </Fact>
          </dl>
        </ScrollTimelapse>
      </div>
    </section>
  )
}
