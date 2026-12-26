import { paymentService } from '@/features/payments/services/payment.service'
import type { Payment, StagedInvoicePayment } from '@/features/payments/types/payment.types'

export interface PostInvoicePaymentsInput {
  invoiceId: string
  customerId: string
  payments: readonly StagedInvoicePayment[]
}

/**
 * Posts staged invoice receipts to the shared payment ledger after the invoice
 * has been issued. Each receipt reuses its form entry id as the idempotency
 * key, so retrying after a partial failure returns already-posted entries
 * instead of creating duplicate payments.
 */
export async function postInvoicePayments({
  invoiceId,
  customerId,
  payments,
}: PostInvoicePaymentsInput): Promise<Payment[]> {
  const posted: Payment[] = []
  for (const payment of payments) {
    posted.push(
      await paymentService.create({
        direction: 'received',
        partyId: customerId,
        referenceType: 'invoice',
        referenceId: invoiceId,
        referenceNumber: '',
        date: payment.date,
        amount: payment.amount,
        method: payment.method,
        accountId: payment.accountId,
        transactionReference: payment.transactionReference,
        notes: payment.notes,
        idempotencyKey: payment.idempotencyKey,
      }),
    )
  }
  return posted
}
