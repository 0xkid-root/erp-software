import type { StatusTone } from '@/common/components/data'
import { isValidISODate, todayISO } from '@/common/utils/date'
import { formatCurrency } from '@/common/utils/format-currency'
import { roundTo2, toPaise } from '@/common/utils/money'
import {
  getDefaultPaymentAccountId,
  getPaymentAccount,
} from '@/config/payment-accounts'

import {
  PAYMENT_METHOD_LABELS,
  type PaymentMethod,
  type StagedInvoicePayment,
} from '../types/payment.types'

export type PaymentSettlementStatus = 'unpaid' | 'partially-paid' | 'paid'

export interface PaymentSettlement {
  invoiceTotal: number
  totalReceived: number
  remainingBalance: number
  status: PaymentSettlementStatus
}

export const PAYMENT_SETTLEMENT_LABELS: Record<PaymentSettlementStatus, string> = {
  unpaid: 'Unpaid',
  'partially-paid': 'Partially Paid',
  paid: 'Paid',
}

export const PAYMENT_SETTLEMENT_TONES: Record<PaymentSettlementStatus, StatusTone> = {
  unpaid: 'info',
  'partially-paid': 'warning',
  paid: 'success',
}

/**
 * Payment status rules shared by the invoice form, invoice views, preview and
 * tests. Payment totals never touch GST or taxable value — they only settle
 * the invoice grand total.
 */
export function deriveSettlementStatus(
  invoiceTotal: number,
  totalReceived: number,
): PaymentSettlementStatus {
  if (roundTo2(totalReceived) <= 0) return 'unpaid'
  if (roundTo2(invoiceTotal - totalReceived) <= 0) return 'paid'
  return 'partially-paid'
}

/** Outstanding balance is clamped at zero; callers detect overpayment separately. */
export function calculatePaymentSettlement(
  invoiceTotal: number,
  totalReceived: number,
): PaymentSettlement {
  const total = roundTo2(invoiceTotal)
  const received = roundTo2(totalReceived)
  return {
    invoiceTotal: total,
    totalReceived: received,
    remainingBalance: Math.max(0, roundTo2(total - received)),
    status: deriveSettlementStatus(total, received),
  }
}

/** Amount by which recorded payments exceed the invoice total (0 when settled). */
export function getPaymentExcess(invoiceTotal: number, totalReceived: number): number {
  return Math.max(0, roundTo2(totalReceived - invoiceTotal))
}

/** Raw payment form values captured in the invoice settlement section. */
export interface PaymentEntryValues {
  amount: string
  method: PaymentMethod
  date: string
  transactionReference: string
  accountId: string
  notes: string
}

export type PaymentEntryErrors = Partial<Record<keyof PaymentEntryValues, string>>

export function createPaymentEntry(method: PaymentMethod = 'cash'): PaymentEntryValues {
  return {
    amount: '0',
    method,
    date: todayISO(),
    transactionReference: '',
    accountId: getDefaultPaymentAccountId(method),
    notes: '',
  }
}

export function createPaymentKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `pay-entry-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

/** Parsed numeric amount, or null when the field is empty or not a number. */
export function parsePaymentEntryAmount(
  entry: Pick<PaymentEntryValues, 'amount'>,
): number | null {
  const text = entry.amount.trim()
  if (text === '') return null
  const amount = Number(text)
  return Number.isFinite(amount) ? amount : null
}

/**
 * True when the entry holds a value the merchant intends to pay. An untouched
 * default "0" or an empty field means no initial payment.
 */
export function hasPendingPaymentEntry(entry: Pick<PaymentEntryValues, 'amount'>): boolean {
  const text = entry.amount.trim()
  if (text === '') return false
  const amount = Number(text)
  return !Number.isFinite(amount) || amount !== 0
}

export function validatePaymentEntry(
  entry: PaymentEntryValues,
  settlement: PaymentSettlement,
): PaymentEntryErrors {
  const errors: PaymentEntryErrors = {}
  const amountText = entry.amount.trim()
  const amount = Number(amountText)

  if (amountText === '' || !Number.isFinite(amount)) {
    errors.amount = 'Enter the amount received.'
  } else if (amount < 0) {
    errors.amount = 'Amount cannot be negative.'
  } else if (amount <= 0) {
    errors.amount = 'Enter a payment amount greater than zero.'
  } else if (settlement.remainingBalance <= 0) {
    errors.amount = 'This invoice is already fully settled.'
  } else if (toPaise(amount) > toPaise(settlement.remainingBalance)) {
    errors.amount = `Amount cannot exceed the remaining balance of ${formatCurrency(settlement.remainingBalance)}.`
  }

  if (!entry.date) {
    errors.date = 'Payment date is required.'
  } else if (!isValidISODate(entry.date)) {
    errors.date = 'Enter a valid payment date.'
  }

  if (!(entry.method in PAYMENT_METHOD_LABELS)) {
    errors.method = 'Select a valid payment method.'
  }

  if (!getPaymentAccount(entry.accountId)) {
    errors.accountId = 'Select the receiving account.'
  }

  return errors
}

/** Converts a validated entry into a staged receipt ready for the ledger. */
export function createStagedPayment(
  entry: PaymentEntryValues,
  idempotencyKey: string,
): StagedInvoicePayment {
  return {
    id: idempotencyKey,
    idempotencyKey,
    amount: roundTo2(Number(entry.amount)),
    method: entry.method,
    date: entry.date,
    transactionReference: entry.transactionReference.trim(),
    accountId: entry.accountId,
    notes: entry.notes.trim(),
  }
}
