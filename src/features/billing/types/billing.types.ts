import type { ProductUnit } from '@/features/products/types/product.types'

/** A single trade document line shared by quotations, orders, invoices and purchases. */
export interface DocumentLine {
  id: string
  productId: string
  productName: string
  sku: string
  hsnCode: string
  unit: ProductUnit
  quantity: number
  rate: number
  discountPercent: number
  gstRate: number
}

export type SupplyType = 'intra-state' | 'inter-state'

export interface LineComputation {
  line: DocumentLine
  grossAmount: number
  discountAmount: number
  invoiceDiscountAmount: number
  taxableAmount: number
  gstRate: number
  cgstAmount: number
  sgstAmount: number
  igstAmount: number
  totalTax: number
  lineTotal: number
}

export interface DocumentTotals {
  supplyType: SupplyType
  subtotal: number
  itemDiscountTotal: number
  invoiceDiscountTotal: number
  taxableAmount: number
  cgstAmount: number
  sgstAmount: number
  igstAmount: number
  totalTax: number
  totalBeforeRoundOff: number
  roundOff: number
  grandTotal: number
  lines: LineComputation[]
}

export type InvoiceDocumentStatus = 'draft' | 'issued' | 'cancelled'

/** Draft → Issued → Cancelled. Issued invoices are locked for audit safety. */
export const INVOICE_DOCUMENT_TRANSITIONS: Record<
  InvoiceDocumentStatus,
  readonly InvoiceDocumentStatus[]
> = {
  draft: ['issued', 'cancelled'],
  issued: ['cancelled'],
  cancelled: [],
}

export type InvoicePaymentStatus =
  | 'draft'
  | 'issued'
  | 'partially-paid'
  | 'paid'
  | 'overdue'
  | 'cancelled'

export interface Invoice {
  id: string
  invoiceNumber: string
  invoiceDate: string
  dueDate: string
  customerId: string
  placeOfSupply: string
  supplyType: SupplyType
  items: DocumentLine[]
  invoiceDiscountPercent: number
  status: InvoiceDocumentStatus
  salesOrderId?: string
  notes: string
  terms: string
  createdAt: string
  updatedAt: string
}

/** Invoice joined with computed totals and live payment position. */
export interface InvoiceView extends Invoice {
  customerName: string
  customerGstin: string | null
  totals: DocumentTotals
  paidAmount: number
  balanceAmount: number
  paymentStatus: InvoicePaymentStatus
}

export interface InvoiceInput {
  invoiceNumber: string
  invoiceDate: string
  dueDate: string
  customerId: string
  placeOfSupply: string
  items: DocumentLine[]
  invoiceDiscountPercent: number
  notes: string
  terms: string
  status: InvoiceDocumentStatus
  salesOrderId?: string
}

export const SUPPLY_TYPE_LABELS: Record<SupplyType, string> = {
  'intra-state': 'Intra-state (CGST + SGST)',
  'inter-state': 'Inter-state (IGST)',
}
