export const spacingScale = {
  0: '0px',
  1: '0.25rem',
  2: '0.5rem',
  3: '0.75rem',
  4: '1rem',
  5: '1.25rem',
  6: '1.5rem',
  8: '2rem',
  10: '2.5rem',
  12: '3rem',
  16: '4rem',
  20: '5rem',
} as const

export const layoutSpacing = {
  pageGutterMobile: '1rem',
  pageGutterTablet: '1.5rem',
  pageGutterDesktop: '2rem',
  sectionGap: '1.5rem',
  cardPadding: '1rem',
  fieldGap: '1rem',
  inlineGap: '0.5rem',
} as const

export type SpacingStep = keyof typeof spacingScale
