import type { StatusTone } from '@/common/components/data'

import type { InvoicePaymentStatus } from '../types/billing.types'

export const INVOICE_STATUS_TONES: Record<InvoicePaymentStatus, StatusTone> = {
  draft: 'neutral',
  issued: 'info',
  'partially-paid': 'warning',
  paid: 'success',
  overdue: 'danger',
  cancelled: 'neutral',
}
