import { addDaysISO, todayISO } from '@/common/utils/date'
import type { Invoice } from '@/features/billing/types/billing.types'
import { calculateDocument, resolveSupplyType } from '@/features/billing/utils/gst-calculations'
import {
  QUOTATION_CONVERTIBLE_STATUSES,
} from '@/features/quotations/types/quotation.types'
import { mockDb } from '@/mocks/db'
import { formatDocumentNumber, takeDocumentNumber } from '@/mocks/numbering'
import { createMockId } from '@/services/mock-store'

import {
  canTransitionSalesOrder,
  type SalesOrder,
  type SalesOrderInput,
  type SalesOrderStatus,
} from '../types/sales-order.types'

function validateItems(items: SalesOrder['items']) {
  if (items.length === 0) {
    throw new Error('Add at least one product line to the sales order.')
  }
  for (const line of items) {
    if (!line.productId) {
      throw new Error('Every sales order line must reference a product.')
    }
    if (!Number.isFinite(line.quantity) || line.quantity <= 0) {
      throw new Error(`Enter a quantity greater than zero for ${line.productName || 'each line'}.`)
    }
  }
}

export function previewSalesOrderNumber(orderDate: string): string {
  const state = mockDb.getSnapshot()
  return formatDocumentNumber(
    state.settings.numbering.salesOrderPrefix,
    orderDate,
    state.sequences.salesOrder,
  )
}

/**
 * Sales order service with an explicit status state machine. Also owns the
 * quotation → sales order → invoice conversion steps so both documents are
 * updated atomically in the mock database.
 */
export const salesOrderService = {
  async create(input: SalesOrderInput): Promise<SalesOrder> {
    const now = new Date().toISOString()
    let created: SalesOrder | undefined

    mockDb.mutate((draft) => {
      validateItems(input.items)
      if (!draft.customers.some((customer) => customer.id === input.customerId)) {
        throw new Error('Select a customer for this order.')
      }
      if (input.status !== 'draft' && input.status !== 'confirmed') {
        throw new Error('New sales orders start as draft or confirmed.')
      }

      const orderNumber =
        input.orderNumber.trim() ||
        takeDocumentNumber(
          draft,
          'salesOrder',
          draft.settings.numbering.salesOrderPrefix,
          input.orderDate,
        )
      if (draft.salesOrders.some((order) => order.orderNumber === orderNumber)) {
        throw new Error(`Sales order number ${orderNumber} is already used.`)
      }
      if (input.orderNumber.trim()) {
        draft.sequences.salesOrder += 1
      }

      const order: SalesOrder = {
        ...input,
        id: createMockId('so'),
        orderNumber,
        supplyType: resolveSupplyType(draft.settings.state, input.placeOfSupply),
        createdAt: now,
        updatedAt: now,
      }
      delete order.invoiceId
      draft.salesOrders.push(order)
      created = order
    })

    if (!created) {
      throw new Error('Sales order could not be saved.')
    }
    return created
  },

  async update(id: string, input: SalesOrderInput): Promise<SalesOrder> {
    let updated: SalesOrder | undefined

    mockDb.mutate((draft) => {
      const index = draft.salesOrders.findIndex((order) => order.id === id)
      if (index === -1) {
        throw new Error('Sales order not found.')
      }
      const current = draft.salesOrders[index]
      if (current.status !== 'draft' && current.status !== 'confirmed') {
        throw new Error('Only draft or confirmed sales orders can be edited.')
      }
      validateItems(input.items)
      if (!draft.customers.some((customer) => customer.id === input.customerId)) {
        throw new Error('Select a customer for this order.')
      }
      if (input.status !== 'draft' && input.status !== 'confirmed') {
        throw new Error('Use the status actions to move an order through fulfilment.')
      }
      if (current.status === 'confirmed') {
        if (input.status === 'draft') {
          throw new Error('A confirmed sales order cannot move back to draft.')
        }
        if (
          current.invoiceId ||
          draft.invoices.some((invoice) => invoice.salesOrderId === current.id)
        ) {
          throw new Error('This sales order is invoiced and can no longer be edited.')
        }
        if (
          draft.deliveries.some(
            (delivery) => delivery.salesOrderId === current.id && delivery.status !== 'cancelled',
          )
        ) {
          throw new Error('This sales order has a delivery and can no longer be edited.')
        }
        if (
          draft.payments.some(
            (payment) =>
              payment.direction === 'received' &&
              payment.referenceType === 'sales-order' &&
              payment.referenceId === current.id,
          )
        ) {
          throw new Error('This sales order has an advance recorded and can no longer be edited.')
        }
      }
      const orderNumber = input.orderNumber.trim() || current.orderNumber
      if (
        draft.salesOrders.some(
          (order) => order.id !== id && order.orderNumber === orderNumber,
        )
      ) {
        throw new Error(`Sales order number ${orderNumber} is already used.`)
      }
      draft.salesOrders[index] = {
        ...current,
        ...input,
        orderNumber,
        supplyType: resolveSupplyType(draft.settings.state, input.placeOfSupply),
        updatedAt: new Date().toISOString(),
      }
      updated = draft.salesOrders[index]
    })

    if (!updated) {
      throw new Error('Sales order update failed.')
    }
    return updated
  },

  async setStatus(id: string, status: SalesOrderStatus): Promise<SalesOrder> {
    let updated: SalesOrder | undefined

    mockDb.mutate((draft) => {
      const index = draft.salesOrders.findIndex((order) => order.id === id)
      if (index === -1) {
        throw new Error('Sales order not found.')
      }
      const current = draft.salesOrders[index]
      if (!canTransitionSalesOrder(current.status, status)) {
        throw new Error(
          `A ${current.status.replace('-', ' ')} order cannot move to ${status.replace('-', ' ')}.`,
        )
      }
      if (status === 'cancelled') {
        if (
          current.invoiceId ||
          draft.invoices.some((invoice) => invoice.salesOrderId === current.id)
        ) {
          throw new Error(
            'This sales order has an invoice. Cancel the invoice first or leave the order open.',
          )
        }
        if (
          draft.deliveries.some(
            (delivery) => delivery.salesOrderId === current.id && delivery.status !== 'cancelled',
          )
        ) {
          throw new Error('This sales order has an active delivery. Cancel the delivery first.')
        }
        if (
          draft.payments.some(
            (payment) =>
              payment.direction === 'received' &&
              payment.referenceType === 'sales-order' &&
              payment.referenceId === current.id,
          )
        ) {
          throw new Error(
            'This sales order has an advance recorded. Refund or adjust the advance before cancelling.',
          )
        }
      }
      draft.salesOrders[index] = {
        ...current,
        status,
        updatedAt: new Date().toISOString(),
      }
      updated = draft.salesOrders[index]
    })

    if (!updated) {
      throw new Error('Sales order status update failed.')
    }
    return updated
  },

  async remove(id: string): Promise<void> {
    mockDb.mutate((draft) => {
      const order = draft.salesOrders.find((item) => item.id === id)
      if (!order) {
        throw new Error('Sales order not found.')
      }
      if (order.status !== 'draft') {
        throw new Error('Only draft sales orders can be deleted. Cancel confirmed orders instead.')
      }
      draft.salesOrders = draft.salesOrders.filter((item) => item.id !== id)
    })
  },

  /** Quotation → Sales Order conversion. */
  async createFromQuotation(quotationId: string): Promise<SalesOrder> {
    const now = new Date().toISOString()
    const today = todayISO()
    let created: SalesOrder | undefined

    mockDb.mutate((draft) => {
      const quotation = draft.quotations.find((item) => item.id === quotationId)
      if (!quotation) {
        throw new Error('Quotation not found.')
      }
      if (!QUOTATION_CONVERTIBLE_STATUSES.includes(quotation.status)) {
        throw new Error(
          quotation.status === 'converted'
            ? `This quotation was already converted to ${quotation.convertedSalesOrderId ? 'a sales order' : 'an order'}.`
            : `A ${quotation.status} quotation cannot be converted to a sales order.`,
        )
      }
      validateItems(quotation.items)
      if (!draft.customers.some((customer) => customer.id === quotation.customerId)) {
        throw new Error('The quotation customer no longer exists.')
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
        status: 'confirmed',
        createdAt: now,
        updatedAt: now,
      }

      draft.salesOrders.push(order)
      const quotationIndex = draft.quotations.findIndex((item) => item.id === quotationId)
      draft.quotations[quotationIndex] = {
        ...draft.quotations[quotationIndex],
        status: 'converted',
        convertedSalesOrderId: order.id,
        updatedAt: now,
      }
      created = order
    })

    if (!created) {
      throw new Error('Sales order could not be created from the quotation.')
    }
    return created
  },

  /** Sales order → GST invoice conversion. */
  async createInvoice(salesOrderId: string): Promise<Invoice> {
    const now = new Date().toISOString()
    const today = todayISO()
    let created: Invoice | undefined

    mockDb.mutate((draft) => {
      const orderIndex = draft.salesOrders.findIndex((item) => item.id === salesOrderId)
      if (orderIndex === -1) {
        throw new Error('Sales order not found.')
      }
      const order = draft.salesOrders[orderIndex]
      if (order.invoiceId) {
        throw new Error(`This sales order is already invoiced (${order.invoiceId}).`)
      }
      if (order.status === 'draft' || order.status === 'cancelled') {
        throw new Error('Confirm the sales order before creating an invoice.')
      }
      validateItems(order.items)
      if (!draft.customers.some((customer) => customer.id === order.customerId)) {
        throw new Error('The order customer no longer exists.')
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
        customerId: order.customerId,
        placeOfSupply: order.placeOfSupply,
        supplyType: resolveSupplyType(draft.settings.state, order.placeOfSupply),
        items: structuredClone(order.items),
        invoiceDiscountPercent: order.invoiceDiscountPercent,
        status: 'issued',
        salesOrderId: order.id,
        notes: `Billed against ${order.orderNumber}.`,
        terms: draft.settings.invoiceTerms,
        createdAt: now,
        updatedAt: now,
      }

      // Allocate any recorded quotation advance to this invoice (no duplicate payment).
      if (order.quotationId) {
        const quotation = draft.quotations.find((item) => item.id === order.quotationId)
        const paymentId = quotation?.advance?.paymentId
        const payment = paymentId ? draft.payments.find((item) => item.id === paymentId) : undefined
        if (quotation && payment && !(payment.referenceType === 'invoice' && payment.referenceId === invoice.id)) {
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
          const invoiceTotals = calculateDocument(invoice.items, {
            supplyType: invoice.supplyType,
            invoiceDiscountPercent: invoice.invoiceDiscountPercent,
          })
          if (payment.amount > invoiceTotals.grandTotal + 0.001) {
            throw new Error(
              `The quotation advance of Rs ${payment.amount.toFixed(2)} exceeds the invoice total of Rs ${invoiceTotals.grandTotal.toFixed(2)}. Adjust the advance before conversion.`,
            )
          }
          payment.referenceType = 'invoice'
          payment.referenceId = invoice.id
          payment.referenceNumber = invoice.invoiceNumber
          payment.quotationId = quotation.id
          const allocationNote = `Allocated from quotation ${quotation.quotationNumber} to ${invoice.invoiceNumber}.`
          payment.notes = payment.notes ? `${payment.notes} ${allocationNote}` : allocationNote
        }
      }

      draft.invoices.push(invoice)

      draft.salesOrders[orderIndex] = {
        ...order,
        invoiceId: invoice.id,
        status: order.status === 'confirmed' ? 'processing' : order.status,
        updatedAt: now,
      }
      created = invoice
    })

    if (!created) {
      throw new Error('Invoice could not be created from the sales order.')
    }
    return created
  },
}
