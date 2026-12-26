import type {
  DocumentLine,
  DocumentTotals,
  SupplyType,
} from '@/features/billing/types/billing.types'

export type PurchaseStatus = 'draft' | 'confirmed' | 'cancelled'

export interface Purchase {
  id: string
  purchaseNumber: string
  supplierId: string
  purchaseDate: string
  supplierInvoiceNumber: string
  placeOfSupply: string
  supplyType: SupplyType
  items: DocumentLine[]
  invoiceDiscountPercent: number
  notes: string
  status: PurchaseStatus
  /** Set when a confirmed purchase has been applied to mock inventory lots. */
  stockApplied: boolean
  createdAt: string
  updatedAt: string
}

export interface PurchaseView extends Purchase {
  supplierName: string
  totals: DocumentTotals
  paidAmount: number
  balanceAmount: number
  paymentStatus: 'draft' | 'unpaid' | 'partially-paid' | 'paid' | 'cancelled'
}

export type PurchaseInput = Omit<
  Purchase,
  'id' | 'createdAt' | 'updatedAt' | 'stockApplied' | 'supplyType'
>

export const PURCHASE_STATUS_LABELS: Record<PurchaseStatus, string> = {
  draft: 'Draft',
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
}
