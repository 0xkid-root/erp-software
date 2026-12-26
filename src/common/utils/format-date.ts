import { APP_LOCALE } from '@/common/constants'

type DateInput = Date | string | number

const dateFormatter = new Intl.DateTimeFormat(APP_LOCALE, {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const longDateFormatter = new Intl.DateTimeFormat(APP_LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const dateTimeFormatter = new Intl.DateTimeFormat(APP_LOCALE, {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

function toValidDate(value: DateInput): Date | null {
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDate(value: DateInput, fallback = '—'): string {
  const date = toValidDate(value)
  return date ? dateFormatter.format(date) : fallback
}

/** e.g. "Saturday, 26 December 2026". */
export function formatLongDate(value: DateInput, fallback = '—'): string {
  const date = toValidDate(value)
  return date ? longDateFormatter.format(date) : fallback
}

export function formatDateTime(value: DateInput, fallback = '—'): string {
  const date = toValidDate(value)
  return date ? dateTimeFormatter.format(date) : fallback
}
