// Temporary stand-in until each design style is defined.
export function StylePlaceholder({ id, label }: { id: string; label: string }) {
  return (
    <section
      id={id}
      style={{
        minHeight: '80svh',
        display: 'grid',
        placeItems: 'center',
        borderTop: '1px solid var(--border)',
        color: 'var(--text-muted)',
      }}
    >
      <p>{label}: design style to be defined</p>
    </section>
  )
}
