import type { Identifier } from '@/common/types'

export type PaymentDirection = 'received' | 'made'

export type PaymentPartyType = 'customer' | 'supplier'

export type PaymentMethod = 'cash' | 'upi' | 'bank-transfer' | 'cheque' | 'card' | 'other'

export type PaymentReferenceType = 'invoice' | 'purchase' | 'sales-order' | 'quotation' | 'advance'

/** Receiving account type: cash in hand or a business bank account. */
export type PaymentAccountType = 'cash' | 'bank'

/** Settlement state of a ledger entry. Only COMPLETED entries reduce balances. */
export type PaymentStatus = 'COMPLETED' | 'PENDING' | 'REVERSED'

/** A receiving account configured in the mock account master. */
export interface PaymentAccount {
  id: string
  name: string
  type: PaymentAccountType
}

/**
 * Single ledger entry for money received from customers and paid to suppliers.
 * Invoice / purchase paid amounts, customer outstanding and supplier payable
 * are all derived from this collection — it is the source of truth.
 */
export interface Payment {
  id: Identifier
  paymentNumber: string
  /** Ledger settlement state; seeded and newly recorded receipts are COMPLETED. */
  status: PaymentStatus
  direction: PaymentDirection
  partyType: PaymentPartyType
  partyId: Identifier
  referenceType: PaymentReferenceType
  referenceId: Identifier | null
  referenceNumber: string
  date: string
  amount: number
  method: PaymentMethod
  /** Receiving account, kept separate from the payment method. */
  accountId: string
  transactionReference: string
  notes: string
  /** Source quotation when an advance was collected before invoicing. */
  quotationId?: Identifier
  /** Stable key used to make retries idempotent and avoid duplicate records. */
  idempotencyKey?: string
  createdAt: string
}

export interface PaymentInput {
  direction: PaymentDirection
  partyId: Identifier
  referenceType: PaymentReferenceType
  referenceId: Identifier | null
  referenceNumber: string
  date: string
  amount: number
  method: PaymentMethod
  /** Optional: the service falls back to the configured default for the method. */
  accountId?: string
  transactionReference: string
  notes: string
  /** Optional: re-submitting the same key returns the existing payment. */
  idempotencyKey?: string
}

/** Payment captured in the invoice form and posted once the invoice is issued. */
export interface StagedInvoicePayment {
  id: string
  idempotencyKey: string
  amount: number
  method: PaymentMethod
  date: string
  transactionReference: string
  accountId: string
  notes: string
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  upi: 'UPI',
  'bank-transfer': 'Bank Transfer',
  cheque: 'Cheque',
  card: 'Card',
  other: 'Other',
}

export const PAYMENT_REFERENCE_LABELS: Record<PaymentReferenceType, string> = {
  invoice: 'Invoice',
  purchase: 'Purchase bill',
  'sales-order': 'Sales order advance',
  quotation: 'Quotation advance',
  advance: 'On-account advance',
}
