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
      <h4>{feature.title}</h4>
      <p>{feature.description}</p>
      <TagList tags={feature.tags} />
    </article>
  )
}

export function CaseStudy() {
  const { highlight } = caseStudy
  return (
    <section id="work" className={styles.section} aria-labelledby="work-title">
      <div className="container">
        <p className={styles.eyebrow}>
          Case study · {caseStudy.product} at {caseStudy.company} · {caseStudy.period}
        </p>
        <h2 id="work-title" className={styles.title}>
          {caseStudy.title}
        </h2>
        <p className={styles.meta}>{caseStudy.role}</p>
        <TagList tags={caseStudy.stack} />

        <div className={styles.intro}>
          <p>{caseStudy.summary}</p>
          <div>
            <h3>The problem</h3>
            <p>{caseStudy.problem}</p>
          </div>
        </div>

        <h3 className={styles.subhead}>What I built</h3>
        <div className={styles.grid}>
          {caseStudy.features.map((feature) => (
            <FeatureCard key={feature.title} feature={feature} />
          ))}
        </div>

        <aside className={styles.highlight}>
          <h3>{highlight.title}</h3>
          <div className={styles.highlightBody}>
            <div>
              <h4>Problem</h4>
              <p>{highlight.problem}</p>
            </div>
            <div>
              <h4>Fix</h4>
              <p>{highlight.solution}</p>
            </div>
          </div>
          <TagList tags={highlight.tags} />
        </aside>
      </div>
    </section>
  )
}
