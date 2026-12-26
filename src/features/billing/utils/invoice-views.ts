import type { Customer } from '@/features/customers/types/customer.types'
import type { Payment } from '@/features/payments/types/payment.types'
import { getInvoicePaidAmount } from '@/features/payments/utils/payment-selectors'
import { deriveSettlementStatus } from '@/features/payments/utils/payment-settlement'

import type {
  Invoice,
  InvoicePaymentStatus,
  InvoiceView,
} from '../types/billing.types'
import { calculateDocument, roundTo2 } from './gst-calculations'

export function getInvoiceTotals(invoice: Invoice) {
  return calculateDocument(invoice.items, {
    supplyType: invoice.supplyType,
    invoiceDiscountPercent: invoice.invoiceDiscountPercent,
  })
}

export function deriveInvoicePaymentStatus(
  invoice: Invoice,
  paidAmount: number,
  todayISO: string,
): InvoicePaymentStatus {
  if (invoice.status === 'cancelled') return 'cancelled'
  if (invoice.status === 'draft') return 'draft'

  const totals = getInvoiceTotals(invoice)
  const settlement = deriveSettlementStatus(totals.grandTotal, paidAmount)

  if (settlement === 'paid') return 'paid'
  if (invoice.dueDate < todayISO) return 'overdue'
  if (settlement === 'partially-paid') return 'partially-paid'
  return 'issued'
}

export function buildInvoiceView(
  invoice: Invoice,
  {
    customers,
    payments,
    todayISO,
  }: {
    customers: readonly Customer[]
    payments: readonly Payment[]
    todayISO: string
  },
): InvoiceView {
  const customer = customers.find((item) => item.id === invoice.customerId)
  const totals = getInvoiceTotals(invoice)
  const paidAmount = roundTo2(getInvoicePaidAmount(payments, invoice.id))
  const balanceAmount =
    invoice.status === 'cancelled' ? 0 : Math.max(0, roundTo2(totals.grandTotal - paidAmount))

  return {
    ...invoice,
    customerName: customer?.businessName || customer?.name || 'Unknown customer',
    customerGstin: customer?.gstin || null,
    totals,
    paidAmount,
    balanceAmount,
    paymentStatus: deriveInvoicePaymentStatus(invoice, paidAmount, todayISO),
  }
}

export const INVOICE_PAYMENT_STATUS_LABELS: Record<InvoicePaymentStatus, string> = {
  draft: 'Draft',
  issued: 'Unpaid',
  'partially-paid': 'Partially Paid',
  paid: 'Paid',
  overdue: 'Overdue',
  cancelled: 'Cancelled',
}
