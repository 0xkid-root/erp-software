import { isValidISODate } from '@/common/utils/date'
import {
  getDefaultPaymentAccountId,
  getPaymentAccount,
} from '@/config/payment-accounts'
import { calculateDocument, roundTo2 } from '@/features/billing/utils/gst-calculations'
import { mockDb } from '@/mocks/db'
import { takeDocumentNumber } from '@/mocks/numbering'
import { createMockId } from '@/services/mock-store'

import {
  PAYMENT_METHOD_LABELS,
  type Payment,
  type PaymentInput,
} from '../types/payment.types'
import {
  getInvoicePaidAmount,
  getPurchasePaidAmount,
  getSalesOrderAdvance,
} from '../utils/payment-selectors'
import { calculatePaymentSettlement } from '../utils/payment-settlement'

const ADVANCE_ELIGIBLE_ORDER_STATUSES = ['confirmed', 'processing', 'partially-delivered']

function findPaymentByKey(
  payments: readonly Payment[],
  idempotencyKey: string | undefined,
): Payment | undefined {
  if (!idempotencyKey) return undefined
  return payments.find((payment) => payment.idempotencyKey === idempotencyKey)
}

/**
 * Payment service — the single ledger for customer receipts and supplier
 * payments. Invoice balances, purchase payables and sales order advances are
 * derived from these entries, so recording a payment immediately updates every
 * module that reads them.
 */
export const paymentService = {
  async create(input: PaymentInput): Promise<Payment> {
    // A repeated submission with the same key returns the original record, so a
    // double click or retried request can never post the payment twice.
    const duplicate = findPaymentByKey(mockDb.getSnapshot().payments, input.idempotencyKey)
    if (duplicate) return duplicate

    const now = new Date().toISOString()
    let created: Payment | undefined

    mockDb.mutate((draft) => {
      const existing = findPaymentByKey(draft.payments, input.idempotencyKey)
      if (existing) {
        created = existing
        return
      }
      if (!Number.isFinite(input.amount) || input.amount <= 0) {
        throw new Error('Payment amount must be greater than zero.')
      }
      if (!input.date) {
        throw new Error('Payment date is required.')
      }
      if (!isValidISODate(input.date)) {
        throw new Error('Payment date is invalid.')
      }
      if (!(input.method in PAYMENT_METHOD_LABELS)) {
        throw new Error('Select a valid payment method.')
      }
      const accountId = input.accountId?.trim() || getDefaultPaymentAccountId(input.method)
      if (!getPaymentAccount(accountId)) {
        throw new Error('Select a valid receiving account for this payment.')
      }

      const isReceipt = input.direction === 'received'
      const partyType = isReceipt ? 'customer' : 'supplier'

      if (isReceipt) {
        if (!draft.customers.some((customer) => customer.id === input.partyId)) {
          throw new Error('Select a customer for this receipt.')
        }
      } else if (!draft.suppliers.some((supplier) => supplier.id === input.partyId)) {
        throw new Error('Select a supplier for this payment.')
      }

      let referenceNumber = ''

      if (input.referenceType === 'invoice') {
        const invoice = draft.invoices.find((item) => item.id === input.referenceId)
        if (!invoice) {
          throw new Error('Select an invoice to receive payment against.')
        }
        if (!isReceipt) {
          throw new Error('Invoice payments must be recorded as customer receipts.')
        }
        if (invoice.status !== 'issued') {
          throw new Error('Payments can only be recorded against issued invoices.')
        }
        if (invoice.customerId !== input.partyId) {
          throw new Error('The selected invoice belongs to a different customer.')
        }
        const totals = calculateDocument(invoice.items, {
          supplyType: invoice.supplyType,
          invoiceDiscountPercent: invoice.invoiceDiscountPercent,
        })
        const alreadyPaid = getInvoicePaidAmount(draft.payments, invoice.id)
        const balance = calculatePaymentSettlement(totals.grandTotal, alreadyPaid).remainingBalance
        if (input.amount > balance + 0.001) {
          throw new Error(
            `Amount exceeds the outstanding balance of ₹${balance.toFixed(2)} on ${invoice.invoiceNumber}.`,
          )
        }
        referenceNumber = invoice.invoiceNumber
      } else if (input.referenceType === 'sales-order') {
        const order = draft.salesOrders.find((item) => item.id === input.referenceId)
        if (!order) {
          throw new Error('Select a sales order for this advance.')
        }
        if (!isReceipt) {
          throw new Error('Sales order advances are customer receipts.')
        }
        if (order.customerId !== input.partyId) {
          throw new Error('The selected sales order belongs to a different customer.')
        }
        if (!ADVANCE_ELIGIBLE_ORDER_STATUSES.includes(order.status)) {
          throw new Error(
            'Advances can only be recorded on confirmed, processing or partially delivered sales orders.',
          )
        }
        const orderTotals = calculateDocument(order.items, {
          supplyType: order.supplyType,
          invoiceDiscountPercent: order.invoiceDiscountPercent,
        })
        const alreadyAdvanced = getSalesOrderAdvance(draft.payments, order.id)
        const remainingOrderValue = calculatePaymentSettlement(
          orderTotals.grandTotal,
          alreadyAdvanced,
        ).remainingBalance
        if (input.amount > remainingOrderValue + 0.001) {
          throw new Error(
            `Amount exceeds the remaining order value of ₹${remainingOrderValue.toFixed(2)} on ${order.orderNumber}.`,
          )
        }
        referenceNumber = order.orderNumber
      } else if (input.referenceType === 'quotation') {
        const quotation = draft.quotations.find((item) => item.id === input.referenceId)
        if (!quotation) {
          throw new Error('Select a quotation for this advance.')
        }
        if (!isReceipt) {
          throw new Error('Quotation advances are customer receipts.')
        }
        if (quotation.customerId !== input.partyId) {
          throw new Error('The selected quotation belongs to a different customer.')
        }
        if (quotation.status === 'rejected' || quotation.status === 'expired') {
          throw new Error('Advances cannot be recorded against a rejected or expired quotation.')
        }
        if (quotation.status === 'converted') {
          throw new Error(
            'This quotation has already been converted. Record further payments against the resulting invoice.',
          )
        }
        const quotationTotals = calculateDocument(quotation.items, {
          supplyType: quotation.supplyType,
          invoiceDiscountPercent: quotation.invoiceDiscountPercent,
        })
        const existingQuotationAdvance = input.idempotencyKey
          ? findPaymentByKey(draft.payments, input.idempotencyKey)
          : undefined
        const alreadyAdvanced = draft.payments
          .filter(
            (payment) =>
              (payment.status ?? 'COMPLETED') === 'COMPLETED' &&
              payment.direction === 'received' &&
              payment.referenceType === 'quotation' &&
              payment.referenceId === quotation.id &&
              payment.id !== existingQuotationAdvance?.id,
          )
          .reduce((sum, payment) => sum + payment.amount, 0)
        const remainingQuotationValue = calculatePaymentSettlement(
          quotationTotals.grandTotal,
          alreadyAdvanced,
        ).remainingBalance
        if (input.amount > remainingQuotationValue + 0.001) {
          throw new Error(
            `Amount exceeds the remaining quotation value of Rs ${remainingQuotationValue.toFixed(2)} on ${quotation.quotationNumber}.`,
          )
        }
        referenceNumber = quotation.quotationNumber
      } else if (input.referenceType === 'purchase') {
        const purchase = draft.purchases.find((item) => item.id === input.referenceId)
        if (!purchase) {
          throw new Error('Select a purchase bill to pay against.')
        }
        if (isReceipt) {
          throw new Error('Purchase bill payments must be recorded as supplier payments.')
        }
        if (purchase.status !== 'confirmed') {
          throw new Error('Payments can only be recorded against confirmed purchase bills.')
        }
        if (purchase.supplierId !== input.partyId) {
          throw new Error('The selected purchase bill belongs to a different supplier.')
        }
        const totals = calculateDocument(purchase.items, {
          supplyType: purchase.supplyType,
          invoiceDiscountPercent: purchase.invoiceDiscountPercent,
        })
        const alreadyPaid = getPurchasePaidAmount(draft.payments, purchase.id)
        const balance = calculatePaymentSettlement(totals.grandTotal, alreadyPaid).remainingBalance
        if (input.amount > balance + 0.001) {
          throw new Error(
            `Amount exceeds the outstanding payable of ₹${balance.toFixed(2)} on ${purchase.purchaseNumber}.`,
          )
        }
        referenceNumber = purchase.purchaseNumber
      } else if (!isReceipt) {
        throw new Error('On-account advances are only supported for customer receipts.')
      }

      const payment: Payment = {
        ...input,
        id: createMockId('pay'),
        paymentNumber: takeDocumentNumber(
          draft,
          'payment',
          draft.settings.numbering.paymentPrefix,
          input.date,
        ),
        status: 'COMPLETED',
        partyType,
        referenceNumber,
        accountId,
        amount: roundTo2(input.amount),
        createdAt: now,
      }
      draft.payments.push(payment)
      created = payment
    })

    if (!created) {
      throw new Error('Payment could not be recorded.')
    }
    return created
  },
}
