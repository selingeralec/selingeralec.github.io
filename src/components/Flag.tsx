import { useId } from 'react'

export type FlagCode = 'gb' | 'us' | 'es' | 'de'

/**
 * A small round flag. Drawn as SVG rather than emoji, which Windows shows as
 * plain letters. Simplified for icon sizes (no coats of arms or stars).
 */
export function Flag({ code, size = 18 }: { code: FlagCode; size?: number }) {
  const id = useId()
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 60 30"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      style={{ borderRadius: '50%', flexShrink: 0 }}
    >
      {code === 'gb' && (
        <>
          <clipPath id={`${id}-x`}>
            <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
          </clipPath>
          <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
          <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
          <path d="M0,0 L60,30 M60,0 L0,30" clipPath={`url(#${id}-x)`} stroke="#C8102E" strokeWidth="4" />
          <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
          <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
        </>
      )}
      {code === 'us' && (
        <>
          <rect width="60" height="30" fill="#fff" />
          {[0, 2, 4, 6, 8, 10, 12].map((i) => (
            <rect key={i} y={(i * 30) / 13} width="60" height={30 / 13} fill="#B22234" />
          ))}
          <rect width="30" height={(7 * 30) / 13} fill="#3C3B6E" />
        </>
      )}
      {code === 'es' && (
        <>
          <rect width="60" height="30" fill="#AA151B" />
          <rect y="7.5" width="60" height="15" fill="#F1BF00" />
        </>
      )}
      {code === 'de' && (
        <>
          <rect width="60" height="10" fill="#000" />
          <rect y="10" width="60" height="10" fill="#DD0000" />
          <rect y="20" width="60" height="10" fill="#FFCE00" />
        </>
      )}
    </svg>
  )
}
