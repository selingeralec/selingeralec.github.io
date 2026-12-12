// Brand palette. The same values are mirrored as CSS custom properties in index.css
// (--ink, --indigo, --violet, --teal): keep the two in step.
export const palette = {
  ink: '#05060d',
  indigo: '#22318f',
  violet: '#6a47ee',
  teal: '#1fae9a',
} as const

export const GRADIENT_COLORS: [string, string, string, string] = [
  palette.ink,
  palette.indigo,
  palette.violet,
  palette.teal,
]
