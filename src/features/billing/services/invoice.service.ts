import { getInvoicePaidAmount } from '@/features/payments/utils/payment-selectors'
import { mockDb } from '@/mocks/db'
import {
  formatDocumentNumber,
  takeDocumentNumber,
} from '@/mocks/numbering'
import { createMockId } from '@/services/mock-store'

import {
  INVOICE_DOCUMENT_TRANSITIONS,
  type Invoice,
  type InvoiceDocumentStatus,
  type InvoiceInput,
} from '../types/billing.types'
import { resolveSupplyType } from '../utils/gst-calculations'

function validateItems(items: Invoice['items']) {
  if (items.length === 0) {
    throw new Error('Add at least one product line to the invoice.')
  }
  for (const line of items) {
    if (!line.productId) {
      throw new Error('Every invoice line must reference a product.')
    }
    if (!Number.isFinite(line.quantity) || line.quantity <= 0) {
      throw new Error(`Enter a quantity greater than zero for ${line.productName || 'each line'}.`)
    }
    if (!Number.isFinite(line.rate) || line.rate < 0) {
      throw new Error(`Rate cannot be negative for ${line.productName || 'a line'}.`)
    }
  }
}

/** Preview the next invoice number without consuming the sequence. */
export function previewInvoiceNumber(invoiceDate: string): string {
  const state = mockDb.getSnapshot()
  return formatDocumentNumber(
    state.settings.numbering.invoicePrefix,
    invoiceDate,
    state.sequences.invoice,
  )
}

/**
 * GST invoice service. All financial figures are recalculated from raw line
 * inputs (quantity, rate, discount, GST rate) by the billing calculation
 * utilities; a real backend must independently re-validate these values.
 */
export const invoiceService = {
  async create(input: InvoiceInput): Promise<Invoice> {
    const now = new Date().toISOString()
    let created: Invoice | undefined

    mockDb.mutate((draft) => {
      validateItems(input.items)
      if (!draft.customers.some((customer) => customer.id === input.customerId)) {
        throw new Error('Select a customer for this invoice.')
      }

      const invoiceNumber =
        input.invoiceNumber.trim() ||
        takeDocumentNumber(
          draft,
          'invoice',
          draft.settings.numbering.invoicePrefix,
          input.invoiceDate,
        )
      if (draft.invoices.some((invoice) => invoice.invoiceNumber === invoiceNumber)) {
        throw new Error(`Invoice number ${invoiceNumber} is already used.`)
      }
      if (input.invoiceNumber.trim()) {
        // Keep the sequence ahead when the user accepted the suggested number.
        draft.sequences.invoice += 1
      }

      const invoice: Invoice = {
        id: createMockId('inv'),
        invoiceNumber,
        invoiceDate: input.invoiceDate,
        dueDate: input.dueDate,
        customerId: input.customerId,
        placeOfSupply: input.placeOfSupply,
        supplyType: resolveSupplyType(draft.settings.state, input.placeOfSupply),
        items: input.items,
        invoiceDiscountPercent: input.invoiceDiscountPercent,
        status: input.status,
        salesOrderId: input.salesOrderId,
        notes: input.notes,
        terms: input.terms,
        createdAt: now,
        updatedAt: now,
      }
      draft.invoices.push(invoice)
      created = invoice
    })

    if (!created) {
      throw new Error('Invoice could not be saved.')
    }
    return created
  },

  async update(id: string, input: InvoiceInput): Promise<Invoice> {
    let updated: Invoice | undefined

    mockDb.mutate((draft) => {
      const index = draft.invoices.findIndex((invoice) => invoice.id === id)
      if (index === -1) {
        throw new Error('Invoice not found.')
      }
      const current = draft.invoices[index]
      if (current.status !== 'draft') {
        throw new Error('Only draft invoices can be edited. Issued invoices are locked.')
      }
      validateItems(input.items)
      if (!draft.customers.some((customer) => customer.id === input.customerId)) {
        throw new Error('Select a customer for this invoice.')
      }
      const invoiceNumber = input.invoiceNumber.trim() || current.invoiceNumber
      if (
        draft.invoices.some(
          (invoice) => invoice.id !== id && invoice.invoiceNumber === invoiceNumber,
        )
      ) {
        throw new Error(`Invoice number ${invoiceNumber} is already used.`)
      }

      draft.invoices[index] = {
        ...current,
        invoiceNumber,
        invoiceDate: input.invoiceDate,
        dueDate: input.dueDate,
        customerId: input.customerId,
        placeOfSupply: input.placeOfSupply,
        supplyType: resolveSupplyType(draft.settings.state, input.placeOfSupply),
        items: input.items,
        invoiceDiscountPercent: input.invoiceDiscountPercent,
        notes: input.notes,
        terms: input.terms,
        updatedAt: new Date().toISOString(),
      }
      updated = draft.invoices[index]
    })

    if (!updated) {
      throw new Error('Invoice update failed.')
    }
    return updated
  },

  async setStatus(id: string, status: InvoiceDocumentStatus): Promise<Invoice> {
    let updated: Invoice | undefined

    mockDb.mutate((draft) => {
      const index = draft.invoices.findIndex((invoice) => invoice.id === id)
      if (index === -1) {
        throw new Error('Invoice not found.')
      }
      const invoice = draft.invoices[index]

      if (invoice.status === 'cancelled') {
        throw new Error(
          status === 'cancelled'
            ? 'This invoice is already cancelled.'
            : 'Cancelled invoices cannot change status.',
        )
      }
      if (!INVOICE_DOCUMENT_TRANSITIONS[invoice.status].includes(status)) {
        throw new Error(
          status === 'draft'
            ? 'Issued invoices cannot be moved back to draft.'
            : status === 'issued'
              ? 'Only draft invoices can be issued.'
              : `A ${invoice.status} invoice cannot be marked ${status}.`,
        )
      }

      if (status === 'issued') {
        validateItems(invoice.items)
      }

      if (status === 'cancelled' && getInvoicePaidAmount(draft.payments, invoice.id) > 0) {
        throw new Error(
          'This invoice has payments recorded against it. It cannot be cancelled in this prototype — issue a credit note later.',
        )
      }

      draft.invoices[index] = {
        ...invoice,
        status,
        updatedAt: new Date().toISOString(),
      }
      updated = draft.invoices[index]
    })

    if (!updated) {
      throw new Error('Invoice status update failed.')
    }
    return updated
  },

  async remove(id: string): Promise<void> {
    mockDb.mutate((draft) => {
      const invoice = draft.invoices.find((item) => item.id === id)
      if (!invoice) {
        throw new Error('Invoice not found.')
      }
      if (invoice.status !== 'draft') {
        throw new Error('Only draft invoices can be deleted.')
      }
      draft.invoices = draft.invoices.filter((item) => item.id !== id)
      if (invoice.salesOrderId) {
        const orderIndex = draft.salesOrders.findIndex(
          (order) => order.id === invoice.salesOrderId,
        )
        if (orderIndex !== -1) {
          const next = { ...draft.salesOrders[orderIndex] }
          delete next.invoiceId
          draft.salesOrders[orderIndex] = next
        }
      }
    })
  },
}
