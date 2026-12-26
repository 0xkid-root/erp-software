import type { StatusTone } from '@/common/components/data'

import type { SalesOrderStatus } from '../types/sales-order.types'

export const SALES_ORDER_STATUS_TONES: Record<SalesOrderStatus, StatusTone> = {
  draft: 'neutral',
  confirmed: 'info',
  processing: 'info',
  'partially-delivered': 'warning',
  delivered: 'success',
  cancelled: 'danger',
}

/** Linear fulfilment flow shown on the order detail page. */
export const SALES_ORDER_FLOW: readonly SalesOrderStatus[] = [
  'draft',
  'confirmed',
  'processing',
  'partially-delivered',
  'delivered',
]
