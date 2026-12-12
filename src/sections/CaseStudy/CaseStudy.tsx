import { SectionHeader } from '../../components/SectionHeader'
import { TagList } from '../../components/Tag'
import { caseStudy, type Feature } from '../../content'
import styles from './CaseStudy.module.css'

function Screenshot({ src, alt }: { src?: string; alt: string }) {
  if (!src) {
    return (
      <div className={styles.shotPlaceholder} aria-hidden="true">
        Screenshot
      </div>
    )
  }
  return (
    <img
      className={styles.shot}
      src={`${import.meta.env.BASE_URL}${src}`}
      alt={alt}
      loading="lazy"
    />
  )
}

function FeatureCard({ feature }: { feature: Feature }) {
  return (
    <article className={styles.card}>
      <Screenshot src={feature.image} alt={feature.title} />
      <h5>{feature.title}</h5>
      <p>{feature.description}</p>
      <TagList tags={feature.tags} />
    </article>
  )
}

export function CaseStudy() {
  const { highlight } = caseStudy
  return (
    <section id="case-study" className={styles.section} aria-labelledby="case-study-title">
      <div className="container">
        <SectionHeader id="case-study-title" title="*Case study*." />

        <h3 className={styles.title}>{caseStudy.title}</h3>
        <p className={styles.meta}>
          {caseStudy.product} at {caseStudy.company} · {caseStudy.role} · {caseStudy.period}
        </p>
        <TagList tags={caseStudy.stack} />

        <div className={styles.intro}>
          <p>{caseStudy.summary}</p>
          <div>
            <h4>The problem</h4>
            <p>{caseStudy.problem}</p>
          </div>
        </div>

        <h4 className={styles.subhead}>What I built</h4>
        <div className={styles.grid}>
          {caseStudy.features.map((feature) => (
            <FeatureCard key={feature.title} feature={feature} />
          ))}
        </div>

        <aside className={styles.highlight}>
          <h4>{highlight.title}</h4>
          <div className={styles.highlightBody}>
            <div>
              <h5>Problem</h5>
              <p>{highlight.problem}</p>
            </div>
            <div>
              <h5>Fix</h5>
              <p>{highlight.solution}</p>
            </div>
          </div>
          <TagList tags={highlight.tags} />
        </aside>
      </div>
    </section>
  )
}
