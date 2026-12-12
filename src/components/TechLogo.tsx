import type { TechLogo as Logo } from '../content'

export function TechLogo({ logo, size = 20 }: { logo: Logo; size?: number }) {
  const color = `#${logo.hex}`

  if ('monogram' in logo) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <rect x="1" y="1" width="22" height="22" rx="5" fill="none" stroke={color} strokeWidth="2" />
        <text
          x="12"
          y="16.5"
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          fontFamily="system-ui, sans-serif"
          fill={color}
        >
          {logo.monogram}
        </text>
      </svg>
    )
  }

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={logo.path} fill={color} />
    </svg>
  )
}
