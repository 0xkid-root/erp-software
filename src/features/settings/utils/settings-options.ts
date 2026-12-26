import type { NumberingSettings, ThemePreference } from '../types/settings.types'

export const NUMBERING_FIELDS: readonly {
  key: keyof NumberingSettings
  label: string
  hint: string
}[] = [
  { key: 'invoicePrefix', label: 'Invoice prefix', hint: 'e.g. INV-2026-0151' },
  { key: 'quotationPrefix', label: 'Quotation prefix', hint: 'e.g. QTN-2026-1007' },
  { key: 'salesOrderPrefix', label: 'Sales order prefix', hint: 'e.g. SO-2026-0315' },
  { key: 'purchasePrefix', label: 'Purchase prefix', hint: 'e.g. PB-2026-0093' },
  { key: 'paymentPrefix', label: 'Payment prefix', hint: 'e.g. PAY-2026-0514' },
  { key: 'deliveryPrefix', label: 'Delivery challan prefix', hint: 'e.g. DC-2026-0106' },
  { key: 'projectPrefix', label: 'Project prefix', hint: 'e.g. PRJ-2026-0024' },
  { key: 'transferPrefix', label: 'Stock transfer prefix', hint: 'e.g. TRF-2026-0016' },
  { key: 'adjustmentPrefix', label: 'Stock adjustment prefix', hint: 'e.g. ADJ-2026-0004' },
]

export const THEME_PREFERENCE_LABELS: Record<ThemePreference, string> = {
  light: 'Light',
  dark: 'Dark',
  system: 'System',
}

export const DATE_FORMAT_OPTIONS = [
  'dd MMM yyyy',
  'dd/MM/yyyy',
  'yyyy-MM-dd',
] as const
