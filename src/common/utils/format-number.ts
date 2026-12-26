import { APP_LOCALE } from '@/common/constants'

const numberFormatter = new Intl.NumberFormat(APP_LOCALE)

const percentFormatter = new Intl.NumberFormat(APP_LOCALE, {
  style: 'percent',
  maximumFractionDigits: 2,
})

export function formatNumber(value: number): string {
  return numberFormatter.format(value)
}

/** Formats a fraction as a percentage, e.g. 0.18 becomes "18%". */
export function formatPercent(fraction: number): string {
  return percentFormatter.format(fraction)
}
