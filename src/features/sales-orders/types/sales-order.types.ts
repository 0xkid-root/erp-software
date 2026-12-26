import type {
  DocumentLine,
  DocumentTotals,
  SupplyType,
} from '@/features/billing/types/billing.types'

export type SalesOrderStatus =
  | 'draft'
  | 'confirmed'
  | 'processing'
  | 'partially-delivered'
  | 'delivered'
  | 'cancelled'

export interface SalesOrder {
  id: string
  orderNumber: string
  customerId: string
  quotationId: string | null
  quotationNumber: string
  orderDate: string
  expectedDeliveryDate: string
  placeOfSupply: string
  supplyType: SupplyType
  items: DocumentLine[]
  invoiceDiscountPercent: number
  notes: string
  terms: string
  status: SalesOrderStatus
  invoiceId?: string
  createdAt: string
  updatedAt: string
}

export interface SalesOrderView extends SalesOrder {
  customerName: string
  totals: DocumentTotals
  advanceReceived: number
  invoiceNumber?: string
  invoiced: boolean
}

export type SalesOrderInput = Omit<
  SalesOrder,
  'id' | 'createdAt' | 'updatedAt' | 'invoiceId' | 'supplyType'
>

export const SALES_ORDER_STATUS_LABELS: Record<SalesOrderStatus, string> = {
  draft: 'Draft',
  confirmed: 'Confirmed',
  processing: 'Processing',
  'partially-delivered': 'Partially Delivered',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

/** Explicit state machine — invalid jumps are rejected by the service. */
export const SALES_ORDER_TRANSITIONS: Record<SalesOrderStatus, readonly SalesOrderStatus[]> = {
  draft: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['partially-delivered', 'delivered', 'cancelled'],
  'partially-delivered': ['delivered'],
  delivered: [],
  cancelled: [],
}

export function canTransitionSalesOrder(
  from: SalesOrderStatus,
  to: SalesOrderStatus,
): boolean {
  return SALES_ORDER_TRANSITIONS[from].includes(to)
}
