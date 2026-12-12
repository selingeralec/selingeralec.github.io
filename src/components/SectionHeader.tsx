import type { ReactNode } from 'react'
import { Emphasis } from './Emphasis'
import styles from './SectionHeader.module.css'

type Props = {
  id: string
  /** Words in *asterisks* get the gradient serif emphasis. */
  title: string
  intro?: string
  /** A link or action under the title. */
  children?: ReactNode
}

/** The centred title that opens each section of the page. */
export function SectionHeader({ id, title, intro, children }: Props) {
  return (
    <header className={styles.header}>
      <h2 id={id} className={styles.title}>
        <Emphasis text={title} />
      </h2>
      {intro && <p className={styles.intro}>{intro}</p>}
      {children}
    </header>
  )
}
