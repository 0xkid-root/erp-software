import { APP_CURRENCY, APP_LOCALE } from '@/common/constants'

export interface CurrencyFormatOptions {
  fractionDigits?: number
}

const currencyFormatters = new Map<number, Intl.NumberFormat>()

function getCurrencyFormatter(fractionDigits: number): Intl.NumberFormat {
  let formatter = currencyFormatters.get(fractionDigits)
  if (!formatter) {
    formatter = new Intl.NumberFormat(APP_LOCALE, {
      style: 'currency',
      currency: APP_CURRENCY,
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    })
    currencyFormatters.set(fractionDigits, formatter)
  }
  return formatter
}

const compactCurrencyFormatter = new Intl.NumberFormat(APP_LOCALE, {
  style: 'currency',
  currency: APP_CURRENCY,
  notation: 'compact',
  maximumFractionDigits: 1,
})

/** Formats an INR amount with Indian digit grouping, e.g. ₹1,25,000.00. */
export function formatCurrency(
  amount: number,
  { fractionDigits = 2 }: CurrencyFormatOptions = {},
): string {
  return getCurrencyFormatter(fractionDigits).format(amount)
}

/** Compact Indian currency for chart axes and dense labels, e.g. ₹1.2L, ₹3.1Cr. */
export function formatCompactCurrency(amount: number): string {
  return compactCurrencyFormatter.format(amount)
}
