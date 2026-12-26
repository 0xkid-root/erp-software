/**
 * Must stay in sync with `--radius` in `src/app/globals.css`.
 * Tailwind derives sm/md/lg/xl/2xl/3xl/4xl from that variable.
 */
export const baseRadius = '0.625rem'

export const radius = {
  none: '0',
  sm: '0.375rem',
  md: '0.5rem',
  lg: baseRadius,
  xl: '0.875rem',
  '2xl': '1.125rem',
  '3xl': '1.375rem',
  '4xl': '1.625rem',
  full: '9999px',
} as const

export type RadiusToken = keyof typeof radius
