import type {
  DocumentLine,
  DocumentTotals,
  SupplyType,
} from '@/features/billing/types/billing.types'
import type { PaymentMethod } from '@/features/payments/types/payment.types'

export type QuotationStatus =
  | 'draft'
  | 'sent'
  | 'accepted'
  | 'rejected'
  | 'expired'
  | 'converted'

export interface QuotationAdvance {
  amount: number
  date: string
  method: PaymentMethod
  accountId: string
  transactionReference: string
  notes: string
  /** Ledger payment id once the advance has been recorded. */
  paymentId?: string
}

export interface Quotation {
  id: string
  quotationNumber: string
  quotationDate: string
  validUntil: string
  customerId: string
  placeOfSupply: string
  supplyType: SupplyType
  items: DocumentLine[]
  invoiceDiscountPercent: number
  notes: string
  terms: string
  status: QuotationStatus
  convertedSalesOrderId?: string
  /** Advance received against this quotation (estimate-stage receipt). */
  advance?: QuotationAdvance
  createdAt: string
  updatedAt: string
}

export interface QuotationView extends Quotation {
  customerName: string
  totals: DocumentTotals
  convertedSalesOrderNumber?: string
}

export type QuotationInput = Omit<
  Quotation,
  'id' | 'createdAt' | 'updatedAt' | 'convertedSalesOrderId' | 'supplyType'
>

export const QUOTATION_STATUS_LABELS: Record<QuotationStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  accepted: 'Accepted',
  rejected: 'Rejected',
  expired: 'Expired',
  converted: 'Converted',
}

/** Statuses from which a sales order can be created. */
export const QUOTATION_CONVERTIBLE_STATUSES: readonly QuotationStatus[] = [
  'draft',
  'sent',
  'accepted',
]

/** Allowed manual status changes; convert to order sets `converted` itself. */
export const QUOTATION_TRANSITIONS: Record<QuotationStatus, readonly QuotationStatus[]> = {
  draft: ['sent'],
  sent: ['accepted', 'rejected', 'expired'],
  accepted: [],
  rejected: [],
  expired: [],
  converted: [],
}

export function canTransitionQuotation(
  from: QuotationStatus,
  to: QuotationStatus,
): boolean {
  return QUOTATION_TRANSITIONS[from].includes(to)
}
