export const fontFamilies = {
  sans: 'var(--font-inter)',
  mono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
} as const

export const fontWeight = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
} as const

export const typographyScale = {
  pageTitle: {
    fontSize: '1.875rem',
    lineHeight: '2.25rem',
    fontWeight: fontWeight.bold,
    letterSpacing: '-0.02em',
  },
  sectionHeading: {
    fontSize: '1.25rem',
    lineHeight: '1.75rem',
    fontWeight: fontWeight.semibold,
    letterSpacing: '-0.01em',
  },
  cardTitle: {
    fontSize: '1rem',
    lineHeight: '1.5rem',
    fontWeight: fontWeight.semibold,
    letterSpacing: '0',
  },
  body: {
    fontSize: '0.875rem',
    lineHeight: '1.5rem',
    fontWeight: fontWeight.regular,
    letterSpacing: '0',
  },
  supporting: {
    fontSize: '0.875rem',
    lineHeight: '1.375rem',
    fontWeight: fontWeight.regular,
    letterSpacing: '0',
  },
  label: {
    fontSize: '0.875rem',
    lineHeight: '1.25rem',
    fontWeight: fontWeight.medium,
    letterSpacing: '0',
  },
  helper: {
    fontSize: '0.75rem',
    lineHeight: '1.125rem',
    fontWeight: fontWeight.regular,
    letterSpacing: '0',
  },
} as const

export type TypographyToken = keyof typeof typographyScale
