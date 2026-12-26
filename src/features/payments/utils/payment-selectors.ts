import { sumMoney } from '@/common/utils/money'

import type { Payment, PaymentStatus } from '../types/payment.types'

/**
 * Only completed ledger entries count as received money. Legacy records
 * without a status are treated as completed.
 */
export function isCompletedPayment(payment: { status?: PaymentStatus }): boolean {
  return (payment.status ?? 'COMPLETED') === 'COMPLETED'
}

/** Payments received against one invoice. */
export function getInvoicePayments(
  payments: readonly Payment[],
  invoiceId: string,
): Payment[] {
  return payments.filter(
    (payment) =>
      isCompletedPayment(payment) &&
      payment.direction === 'received' &&
      payment.referenceType === 'invoice' &&
      payment.referenceId === invoiceId,
  )
}

export function getInvoicePaidAmount(
  payments: readonly Payment[],
  invoiceId: string,
): number {
  return sumMoney(getInvoicePayments(payments, invoiceId).map((payment) => payment.amount))
}

/** Payments made against one purchase bill. */
export function getPurchasePayments(
  payments: readonly Payment[],
  purchaseId: string,
): Payment[] {
  return payments.filter(
    (payment) =>
      isCompletedPayment(payment) &&
      payment.direction === 'made' &&
      payment.referenceType === 'purchase' &&
      payment.referenceId === purchaseId,
  )
}

export function getPurchasePaidAmount(
  payments: readonly Payment[],
  purchaseId: string,
): number {
  return sumMoney(getPurchasePayments(payments, purchaseId).map((payment) => payment.amount))
}

/** Advance payments received against a sales order. */
export function getSalesOrderAdvance(
  payments: readonly Payment[],
  salesOrderId: string,
): number {
  return sumMoney(
    payments
      .filter(
        (payment) =>
          isCompletedPayment(payment) &&
          payment.direction === 'received' &&
          payment.referenceType === 'sales-order' &&
          payment.referenceId === salesOrderId,
      )
      .map((payment) => payment.amount),
  )
}

export function getPartyPayments(
  payments: readonly Payment[],
  partyId: string,
): Payment[] {
  return payments.filter(
    (payment) => isCompletedPayment(payment) && payment.partyId === partyId,
  )
}
