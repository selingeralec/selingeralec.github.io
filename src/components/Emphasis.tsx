import { Fragment } from 'react'
import styles from './Emphasis.module.css'

/**
 * Renders copy where words wrapped in *asterisks* are emphasised:
 * italic serif with the brand gradient, e.g. "Complex systems, *simple interfaces*."
 */
export function Emphasis({ text }: { text: string }) {
  return text.split(/(\*[^*]+\*)/).map((part, i) =>
    part.startsWith('*') && part.endsWith('*') && part.length > 2 ? (
      <em key={i} className={styles.em}>
        {part.slice(1, -1)}
      </em>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  )
}
