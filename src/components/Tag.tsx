import styles from './Tag.module.css'

export function TagList({ tags }: { tags: string[] }) {
  return (
    <ul className={styles.list} aria-label="Tags">
      {tags.map((tag) => (
        <li key={tag} className={styles.tag}>
          {tag}
        </li>
      ))}
    </ul>
  )
}
