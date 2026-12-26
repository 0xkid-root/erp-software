/**
 * Subtle elevation for custom surfaces that cannot use Tailwind shadow
 * utilities, such as data visualisation tooltips.
 */
export const shadows = {
  xs: '0 1px 2px 0 rgb(15 23 42 / 0.04)',
  sm: '0 1px 3px 0 rgb(15 23 42 / 0.06), 0 1px 2px -1px rgb(15 23 42 / 0.06)',
  md: '0 4px 12px -2px rgb(15 23 42 / 0.08)',
  lg: '0 12px 24px -8px rgb(15 23 42 / 0.12)',
} as const

export type ShadowToken = keyof typeof shadows
