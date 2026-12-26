import { addDaysISO, todayISO } from '@/common/utils/date'
import { roundTo2 } from '@/common/utils/money'
import { getDefaultPaymentAccountId } from '@/config/payment-accounts'
import type { Invoice } from '@/features/billing/types/billing.types'
import type { SalesOrder } from '@/features/sales-orders/types/sales-order.types'
import { calculateDocument, resolveSupplyType } from '@/features/billing/utils/gst-calculations'
import type { Payment } from '@/features/payments/types/payment.types'
import { mockDb } from '@/mocks/db'
import { formatDocumentNumber, takeDocumentNumber } from '@/mocks/numbering'
import { createMockId } from '@/services/mock-store'

import {
  canTransitionQuotation,
  type Quotation,
  type QuotationAdvance,
  type QuotationInput,
  type QuotationStatus,
} from '../types/quotation.types'

function validateItems(items: Quotation['items']) {
  if (items.length === 0) {
    throw new Error('Add at least one product line to the quotation.')
  }
  for (const line of items) {
    if (!line.productId) {
      throw new Error('Every quotation line must reference a product.')
    }
    if (!Number.isFinite(line.quantity) || line.quantity <= 0) {
      throw new Error(`Enter a quantity greater than zero for ${line.productName || 'each line'}.`)
    }
    if (!Number.isFinite(line.rate) || line.rate < 0) {
      throw new Error(`Rate cannot be negative for ${line.productName || 'a line'}.`)
    }
  }
}

function normalizeAdvance(advance: QuotationAdvance | undefined): QuotationAdvance | undefined {
  if (!advance) return undefined
  const amount = Number(advance.amount) || 0
  if (amount <= 0) {
    return undefined
  }
  return {
    amount: roundTo2(amount),
    date: advance.date,
    method: advance.method,
    accountId: advance.accountId || getDefaultPaymentAccountId(advance.method),
    transactionReference: (advance.transactionReference || '').trim(),
    notes: (advance.notes || '').trim(),
    paymentId: advance.paymentId,
  }
}

function validateAdvance(
  advance: QuotationAdvance | undefined,
  quotationTotal: number,
  quotationDate: string,
) {
  if (!advance || advance.amount <= 0) return
  if (!Number.isFinite(advance.amount) || advance.amount < 0) {
    throw new Error('Advance amount cannot be negative.')
  }
  if (advance.amount > quotationTotal + 0.001) {
    throw new Error(
      `Advance amount cannot exceed the quotation total of Rs ${roundTo2(quotationTotal).toFixed(2)}.`,
    )
  }
  if (!advance.date) {
    throw new Error('Advance payment date is required when an advance is recorded.')
  }
  if (advance.date < quotationDate) {
    // Allow same-day or later; do not hard-block earlier dates but keep sane? We'll allow.
  }
}

function upsertQuotationAdvancePayment(
  draft: Parameters<Parameters<typeof mockDb.mutate>[0]>[0],
  quotation: Quotation,
  advance: QuotationAdvance,
): string {
  const idempotencyKey = `quotation-advance:${quotation.id}`
  const existing =
    draft.payments.find((payment) => payment.idempotencyKey === idempotencyKey) ??
    (advance.paymentId
      ? draft.payments.find((payment) => payment.id === advance.paymentId)
      : undefined)

  const totals = calculateDocument(quotation.items, {
    supplyType: quotation.supplyType,
    invoiceDiscountPercent: quotation.invoiceDiscountPercent,
  })
  validateAdvance(advance, totals.grandTotal, quotation.quotationDate)

  if (existing) {
    // Do not mutate a payment that was already allocated to an invoice.
    if (existing.referenceType === 'invoice') {
      return existing.id
    }
    existing.amount = roundTo2(advance.amount)
    existing.date = advance.date
    existing.method = advance.method
    existing.accountId = advance.accountId || getDefaultPaymentAccountId(advance.method)
    existing.transactionReference = advance.transactionReference || ''
    existing.notes = advance.notes || `Advance received against ${quotation.quotationNumber}.`
    existing.partyId = quotation.customerId
    existing.referenceType = 'quotation'
    existing.referenceId = quotation.id
    existing.referenceNumber = quotation.quotationNumber
    existing.quotationId = quotation.id
    return existing.id
  }

  const now = new Date().toISOString()
  const payment: Payment = {
    id: createMockId('pay'),
    paymentNumber: takeDocumentNumber(
      draft,
      'payment',
      draft.settings.numbering.paymentPrefix,
      advance.date,
    ),
    status: 'COMPLETED',
    direction: 'received',
    partyType: 'customer',
    partyId: quotation.customerId,
    referenceType: 'quotation',
    referenceId: quotation.id,
    referenceNumber: quotation.quotationNumber,
    date: advance.date,
    amount: roundTo2(advance.amount),
    method: advance.method,
    accountId: advance.accountId || getDefaultPaymentAccountId(advance.method),
    transactionReference: advance.transactionReference || '',
    notes: advance.notes || `Advance received against ${quotation.quotationNumber}.`,
    quotationId: quotation.id,
    idempotencyKey,
    createdAt: now,
  }
  draft.payments.push(payment)
  return payment.id
}

function allocateQuotationAdvanceToInvoice(
  draft: Parameters<Parameters<typeof mockDb.mutate>[0]>[0],
  quotation: Quotation,
  invoice: Invoice,
) {
  const paymentId = quotation.advance?.paymentId
  if (!paymentId) return
  const payment = draft.payments.find((item) => item.id === paymentId)
  if (!payment) return
  if (payment.referenceType === 'invoice' && payment.referenceId === invoice.id) return

  // Validate allocation against invoice total.
  const invoiceTotals = calculateDocument(invoice.items, {
    supplyType: invoice.supplyType,
    invoiceDiscountPercent: invoice.invoiceDiscountPercent,
  })
  if (payment.amount > invoiceTotals.grandTotal + 0.001) {
    throw new Error(
      `The quotation advance of Rs ${payment.amount.toFixed(2)} exceeds the invoice total of Rs ${invoiceTotals.grandTotal.toFixed(2)}. Adjust the advance before conversion.`,
    )
  }

  const alreadyAllocated = draft.payments.some(
    (item) =>
      item.id !== payment.id &&
      (item.status ?? 'COMPLETED') === 'COMPLETED' &&
      item.referenceType === 'invoice' &&
      item.referenceId === invoice.id &&
      item.quotationId === quotation.id,
  )
  if (alreadyAllocated) {
    throw new Error('This quotation advance has already been allocated to the invoice.')
  }

  payment.referenceType = 'invoice'
  payment.referenceId = invoice.id
  payment.referenceNumber = invoice.invoiceNumber
  payment.quotationId = quotation.id
  const allocationNote = `Allocated from quotation ${quotation.quotationNumber} to ${invoice.invoiceNumber}.`
  payment.notes = payment.notes ? `${payment.notes} ${allocationNote}` : allocationNote
}

export function previewQuotationNumber(quotationDate: string): string {
  const state = mockDb.getSnapshot()
  return formatDocumentNumber(
    state.settings.numbering.quotationPrefix,
    quotationDate,
    state.sequences.quotation,
  )
}

/** Quotation service - mock-backed, replace bodies with API calls later. */
export const quotationService = {
  async create(input: QuotationInput): Promise<Quotation> {
    const now = new Date().toISOString()
    let created: Quotation | undefined

    mockDb.mutate((draft) => {
      validateItems(input.items)
      if (!draft.customers.some((customer) => customer.id === input.customerId)) {
        throw new Error('Select a customer for this quotation.')
      }
      const quotationNumber =
        input.quotationNumber.trim() ||
        takeDocumentNumber(
          draft,
          'quotation',
          draft.settings.numbering.quotationPrefix,
          input.quotationDate,
        )
      if (draft.quotations.some((item) => item.quotationNumber === quotationNumber)) {
        throw new Error(`Quotation number ${quotationNumber} is already used.`)
      }
      if (input.quotationNumber.trim()) {
        draft.sequences.quotation += 1
      }
      if (input.validUntil < input.quotationDate) {
        throw new Error('Valid until date cannot be before the quotation date.')
      }

      const supplyType = resolveSupplyType(draft.settings.state, input.placeOfSupply)
      const normalizedAdvance = normalizeAdvance(input.advance)
      const totals = calculateDocument(input.items, {
        supplyType,
        invoiceDiscountPercent: input.invoiceDiscountPercent,
      })
      validateAdvance(normalizedAdvance, totals.grandTotal, input.quotationDate)

      const quotation: Quotation = {
        ...input,
        id: createMockId('qtn'),
        quotationNumber,
        supplyType,
        advance: normalizedAdvance,
        createdAt: now,
        updatedAt: now,
      }
      delete quotation.convertedSalesOrderId

      if (quotation.advance && quotation.advance.amount > 0) {
        const paymentId = upsertQuotationAdvancePayment(draft, quotation, quotation.advance)
        quotation.advance = { ...quotation.advance, paymentId }
      }

      draft.quotations.push(quotation)
      created = quotation
    })

    if (!created) {
      throw new Error('Quotation could not be saved.')
    }
    return created
  },

  async update(id: string, input: QuotationInput): Promise<Quotation> {
    let updated: Quotation | undefined

    mockDb.mutate((draft) => {
      const index = draft.quotations.findIndex((item) => item.id === id)
      if (index === -1) {
        throw new Error('Quotation not found.')
      }
      const current = draft.quotations[index]
      if (current.status === 'converted') {
        throw new Error('Converted quotations cannot be edited.')
      }
      if (current.status === 'rejected' || current.status === 'expired') {
        throw new Error('Rejected or expired quotations cannot be edited.')
      }
      validateItems(input.items)
      if (!draft.customers.some((customer) => customer.id === input.customerId)) {
        throw new Error('Select a customer for this quotation.')
      }
      if (input.validUntil < input.quotationDate) {
        throw new Error('Valid until date cannot be before the quotation date.')
      }
      const quotationNumber = input.quotationNumber.trim() || current.quotationNumber
      if (
        draft.quotations.some(
          (item) => item.id !== id && item.quotationNumber === quotationNumber,
        )
      ) {
        throw new Error(`Quotation number ${quotationNumber} is already used.`)
      }

      const supplyType = resolveSupplyType(draft.settings.state, input.placeOfSupply)
      const normalizedAdvance = normalizeAdvance(input.advance)
      const totals = calculateDocument(input.items, {
        supplyType,
        invoiceDiscountPercent: input.invoiceDiscountPercent,
      })
      validateAdvance(normalizedAdvance, totals.grandTotal, input.quotationDate)

      const existingAdvancePaymentId = current.advance?.paymentId
      if (existingAdvancePaymentId && (!normalizedAdvance || normalizedAdvance.amount <= 0)) {
        throw new Error(
          'A recorded quotation advance cannot be removed silently. Refund or reassign it through an explicit controlled process.',
        )
      }

      const next: Quotation = {
        ...current,
        ...input,
        quotationNumber,
        supplyType,
        updatedAt: new Date().toISOString(),
      }

      if (normalizedAdvance && normalizedAdvance.amount > 0) {
        const advanceWithId = {
          ...normalizedAdvance,
          paymentId: existingAdvancePaymentId ?? normalizedAdvance.paymentId,
        }
        const paymentId = upsertQuotationAdvancePayment(draft, next, advanceWithId)
        next.advance = { ...advanceWithId, paymentId }
      } else {
        delete next.advance
      }

      draft.quotations[index] = next
      updated = draft.quotations[index]
    })

    if (!updated) {
      throw new Error('Quotation update failed.')
    }
    return updated
  },

  async setStatus(id: string, status: QuotationStatus): Promise<Quotation> {
    let updated: Quotation | undefined

    mockDb.mutate((draft) => {
      const index = draft.quotations.findIndex((item) => item.id === id)
      if (index === -1) {
        throw new Error('Quotation not found.')
      }
      const current = draft.quotations[index]
      if (!canTransitionQuotation(current.status, status)) {
        throw new Error(
          `A ${current.status} quotation cannot be marked ${status}.`,
        )
      }
      // Preserve advance/payment records on status changes (including cancel/reject/expire).
      draft.quotations[index] = {
        ...current,
        status,
        updatedAt: new Date().toISOString(),
      }
      updated = draft.quotations[index]
    })

    if (!updated) {
      throw new Error('Quotation status update failed.')
    }
    return updated
  },

  async remove(id: string): Promise<void> {
    mockDb.mutate((draft) => {
      const quotation = draft.quotations.find((item) => item.id === id)
      if (!quotation) {
        throw new Error('Quotation not found.')
      }
      if (quotation.status !== 'draft') {
        throw new Error('Only draft quotations can be deleted. Mark others rejected instead.')
      }
      if (quotation.advance?.paymentId) {
        throw new Error(
          'This draft quotation has a recorded advance. Refund or reassign the advance before deleting it.',
        )
      }
      draft.quotations = draft.quotations.filter((item) => item.id !== id)
    })
  },

  /**
   * Convert a quotation directly into an invoice (creates the confirmed sales
   * order internally, then issues an invoice) and allocates any recorded
   * quotation advance to that invoice without creating a duplicate payment.
   */
  async convertToInvoice(id: string): Promise<{ invoice: Invoice; salesOrderId: string }> {
    const now = new Date().toISOString()
    const today = todayISO()
    let result: { invoice: Invoice; salesOrderId: string } | undefined

    mockDb.mutate((draft) => {
      const quotationIndex = draft.quotations.findIndex((item) => item.id === id)
      if (quotationIndex === -1) {
        throw new Error('Quotation not found.')
      }
      const quotation = draft.quotations[quotationIndex]
      if (quotation.status === 'converted') {
        throw new Error('This quotation has already been converted.')
      }
      if (!['draft', 'sent', 'accepted'].includes(quotation.status)) {
        throw new Error(`A ${quotation.status} quotation cannot be converted to an invoice.`)
      }
      validateItems(quotation.items)
      if (!draft.customers.some((customer) => customer.id === quotation.customerId)) {
        throw new Error('The quotation customer no longer exists.')
      }

      const totals = calculateDocument(quotation.items, {
        supplyType: resolveSupplyType(draft.settings.state, quotation.placeOfSupply),
        invoiceDiscountPercent: quotation.invoiceDiscountPercent,
      })
      const advancePayment = quotation.advance?.paymentId
        ? draft.payments.find((payment) => payment.id === quotation.advance?.paymentId)
        : undefined
      if (advancePayment && advancePayment.amount > totals.grandTotal + 0.001) {
        throw new Error(
          'The recorded quotation advance exceeds the quotation total and cannot be allocated. Adjust the advance before conversion.',
        )
      }

      const order: SalesOrder = {
        id: createMockId('so'),
        orderNumber: takeDocumentNumber(
          draft,
          'salesOrder',
          draft.settings.numbering.salesOrderPrefix,
          today,
        ),
        customerId: quotation.customerId,
        quotationId: quotation.id,
        quotationNumber: quotation.quotationNumber,
        orderDate: today,
        expectedDeliveryDate: addDaysISO(today, 7),
        placeOfSupply: quotation.placeOfSupply,
        supplyType: resolveSupplyType(draft.settings.state, quotation.placeOfSupply),
        items: structuredClone(quotation.items),
        invoiceDiscountPercent: quotation.invoiceDiscountPercent,
        notes: quotation.notes,
        terms: quotation.terms,
        status: 'processing',
        createdAt: now,
        updatedAt: now,
      }

      const invoice: Invoice = {
        id: createMockId('inv'),
        invoiceNumber: takeDocumentNumber(
          draft,
          'invoice',
          draft.settings.numbering.invoicePrefix,
          today,
        ),
        invoiceDate: today,
        dueDate: addDaysISO(today, 15),
        customerId: quotation.customerId,
        placeOfSupply: quotation.placeOfSupply,
        supplyType: resolveSupplyType(draft.settings.state, quotation.placeOfSupply),
        items: structuredClone(quotation.items),
        invoiceDiscountPercent: quotation.invoiceDiscountPercent,
        status: 'issued',
        salesOrderId: order.id,
        notes: `Billed against ${order.orderNumber} (quotation ${quotation.quotationNumber}).`,
        terms: draft.settings.invoiceTerms,
        createdAt: now,
        updatedAt: now,
      }

      // Allocate advance BEFORE pushing invoice in a way that would be confusing? no, just mutate.
      allocateQuotationAdvanceToInvoice(draft, quotation, invoice)

      order.invoiceId = invoice.id
      draft.salesOrders.push(order)
      draft.invoices.push(invoice)
      draft.quotations[quotationIndex] = {
        ...quotation,
        status: 'converted',
        convertedSalesOrderId: order.id,
        updatedAt: now,
      }

      result = { invoice, salesOrderId: order.id }
    })

    if (!result) {
      throw new Error('Quotation could not be converted to an invoice.')
    }
    return result
  },
}
