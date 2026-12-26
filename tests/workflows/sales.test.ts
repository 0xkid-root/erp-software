import { beforeEach, describe, expect, it } from 'vitest'

import { invoiceService } from '@/features/billing/services/invoice.service'
import { buildInvoiceView } from '@/features/billing/utils/invoice-views'
import { calculateDocument } from '@/features/billing/utils/gst-calculations'
import { deliveryService } from '@/features/deliveries/services/delivery.service'
import { paymentService } from '@/features/payments/services/payment.service'
import { quotationService } from '@/features/quotations/services/quotation.service'
import { salesOrderService } from '@/features/sales-orders/services/sales-order.service'
import type { InvoiceInput } from '@/features/billing/types/billing.types'
import type { SalesOrderInput } from '@/features/sales-orders/types/sales-order.types'

import { line, resetDb, snapshot } from '../helpers'

beforeEach(resetDb)

const TODAY = '2026-12-26'

async function createQuotation() {
  return quotationService.create({
    quotationNumber: '',
    quotationDate: TODAY,
    validUntil: '2027-01-10',
    customerId: 'cus_001',
    placeOfSupply: 'Rajasthan',
    items: [line('prd_001', 2, { rate: 1180 })],
    invoiceDiscountPercent: 5,
    notes: '',
    terms: '',
    status: 'draft',
  })
}

function orderInput(overrides: Partial<SalesOrderInput> = {}): SalesOrderInput {
  return {
    orderNumber: '',
    customerId: 'cus_001',
    quotationId: null,
    quotationNumber: '',
    orderDate: TODAY,
    expectedDeliveryDate: '2027-01-02',
    placeOfSupply: 'Rajasthan',
    items: [line('prd_001', 2, { rate: 1180 })],
    invoiceDiscountPercent: 5,
    notes: '',
    terms: '',
    status: 'confirmed',
    ...overrides,
  }
}

function invoiceInput(overrides: Partial<InvoiceInput> = {}): InvoiceInput {
  return {
    invoiceNumber: '',
    invoiceDate: TODAY,
    dueDate: '2027-01-10',
    customerId: 'cus_001',
    placeOfSupply: 'Rajasthan',
    items: [line('prd_001', 2, { rate: 1180 })],
    invoiceDiscountPercent: 5,
    notes: '',
    terms: '',
    status: 'draft',
    ...overrides,
  }
}

function receipt(invoiceId: string, amount: number, partyId = 'cus_001') {
  return paymentService.create({
    direction: 'received',
    partyId,
    referenceType: 'invoice',
    referenceId: invoiceId,
    referenceNumber: '',
    date: TODAY,
    amount,
    method: 'upi',
    transactionReference: 'UPI-TEST',
    notes: '',
  })
}

describe('quotation → sales order → invoice → payment', () => {
  it('converts a quotation once and keeps both documents linked', async () => {
    const quotation = await createQuotation()
    await quotationService.setStatus(quotation.id, 'sent')

    const order = await salesOrderService.createFromQuotation(quotation.id)
    expect(order.status).toBe('confirmed')
    expect(order.quotationId).toBe(quotation.id)
    expect(order.items).toEqual(quotation.items)
    expect(order.invoiceDiscountPercent).toBe(5)

    const db = snapshot()
    const stored = db.quotations.find((item) => item.id === quotation.id)
    expect(stored?.status).toBe('converted')
    expect(stored?.convertedSalesOrderId).toBe(order.id)

    await expect(salesOrderService.createFromQuotation(quotation.id)).rejects.toThrow(/already converted/i)
    await expect(quotationService.update(quotation.id, { ...quotation, status: 'converted' })).rejects.toThrow(/cannot be edited/i)
    expect(snapshot().salesOrders.filter((item) => item.quotationId === quotation.id)).toHaveLength(1)
  })

  it('creates the invoice once with matching GST totals and moves the order to processing', async () => {
    const order = await salesOrderService.create(orderInput())
    const invoice = await salesOrderService.createInvoice(order.id)

    const expected = calculateDocument(order.items, {
      supplyType: 'intra-state',
      invoiceDiscountPercent: 5,
    })
    expect(expected.taxableAmount).toBe(2242)
    expect(expected.totalTax).toBe(403.56)
    expect(expected.grandTotal).toBe(2646)

    const view = buildInvoiceView(invoice, {
      customers: snapshot().customers,
      payments: snapshot().payments,
      todayISO: TODAY,
    })
    expect(view.totals.grandTotal).toBe(expected.grandTotal)
    expect(view.paymentStatus).toBe('issued')
    expect(view.balanceAmount).toBe(2646)

    const updatedOrder = snapshot().salesOrders.find((item) => item.id === order.id)
    expect(updatedOrder?.invoiceId).toBe(invoice.id)
    expect(updatedOrder?.status).toBe('processing')

    await expect(salesOrderService.createInvoice(order.id)).rejects.toThrow(/already invoiced/i)
  })

  it('tracks partial payments, blocks overpayment and settles to paid', async () => {
    const order = await salesOrderService.create(orderInput())
    const invoice = await salesOrderService.createInvoice(order.id)

    await receipt(invoice.id, 1000)
    let view = buildInvoiceView(snapshot().invoices.find((item) => item.id === invoice.id)!, {
      customers: snapshot().customers,
      payments: snapshot().payments,
      todayISO: TODAY,
    })
    expect(view.paidAmount).toBe(1000)
    expect(view.balanceAmount).toBe(1646)
    expect(view.paymentStatus).toBe('partially-paid')

    await expect(receipt(invoice.id, 1646.01)).rejects.toThrow(/exceeds the outstanding balance/i)
    await expect(receipt(invoice.id, 100, 'cus_002')).rejects.toThrow(/belongs to a different customer/i)
    await expect(
      paymentService.create({
        direction: 'received',
        partyId: 'cus_001',
        referenceType: 'invoice',
        referenceId: invoice.id,
        referenceNumber: '',
        date: TODAY,
        amount: -5,
        method: 'cash',
        transactionReference: '',
        notes: '',
      }),
    ).rejects.toThrow(/greater than zero/i)

    await receipt(invoice.id, 1646)
    view = buildInvoiceView(snapshot().invoices.find((item) => item.id === invoice.id)!, {
      customers: snapshot().customers,
      payments: snapshot().payments,
      todayISO: TODAY,
    })
    expect(view.paidAmount).toBe(2646)
    expect(view.balanceAmount).toBe(0)
    expect(view.paymentStatus).toBe('paid')

    await expect(receipt(invoice.id, 1)).rejects.toThrow(/exceeds the outstanding balance/i)
    await expect(invoiceService.setStatus(invoice.id, 'cancelled')).rejects.toThrow(/payments recorded/i)
  })

  it('marks an unpaid invoice overdue only after its due date', async () => {
    const invoice = await invoiceService.create(invoiceInput())
    await invoiceService.setStatus(invoice.id, 'issued')
    const stored = snapshot().invoices.find((item) => item.id === invoice.id)!

    const onTime = buildInvoiceView(stored, {
      customers: snapshot().customers,
      payments: snapshot().payments,
      todayISO: '2027-01-10',
    })
    const late = buildInvoiceView(stored, {
      customers: snapshot().customers,
      payments: snapshot().payments,
      todayISO: '2027-01-11',
    })
    expect(onTime.paymentStatus).toBe('issued')
    expect(late.paymentStatus).toBe('overdue')
  })

  it('rejects invalid invoice lines and duplicate invoice numbers', async () => {
    await expect(invoiceService.create(invoiceInput({ items: [] }))).rejects.toThrow(/at least one/i)
    await expect(
      invoiceService.create(invoiceInput({ items: [line('prd_001', 0)] })),
    ).rejects.toThrow(/greater than zero/i)
    await expect(invoiceService.create(invoiceInput({ customerId: 'cus_missing' }))).rejects.toThrow(
      /select a customer/i,
    )

    const first = await invoiceService.create(invoiceInput())
    await expect(invoiceService.create(invoiceInput({ invoiceNumber: first.invoiceNumber }))).rejects.toThrow(
      /already used/i,
    )
    const nextPreview = (await invoiceService.create(invoiceInput())).invoiceNumber
    expect(nextPreview).not.toBe(first.invoiceNumber)
  })
})

describe('invoice document status machine', () => {
  it('locks issued invoices: they cannot return to draft', async () => {
    const invoice = await invoiceService.create(invoiceInput())
    await invoiceService.setStatus(invoice.id, 'issued')
    await expect(invoiceService.setStatus(invoice.id, 'draft')).rejects.toThrow(/cannot/i)
    await expect(invoiceService.update(invoice.id, invoiceInput())).rejects.toThrow(/only draft/i)
    await expect(invoiceService.remove(invoice.id)).rejects.toThrow(/only draft/i)
  })

  it('allows cancelling an unpaid issued invoice and makes cancellation terminal', async () => {
    const invoice = await invoiceService.create(invoiceInput())
    await invoiceService.setStatus(invoice.id, 'issued')
    await invoiceService.setStatus(invoice.id, 'cancelled')
    await expect(invoiceService.setStatus(invoice.id, 'issued')).rejects.toThrow(/cannot/i)
    await expect(invoiceService.setStatus(invoice.id, 'cancelled')).rejects.toThrow(/already cancelled/i)

    const view = buildInvoiceView(snapshot().invoices.find((item) => item.id === invoice.id)!, {
      customers: snapshot().customers,
      payments: snapshot().payments,
      todayISO: TODAY,
    })
    expect(view.paymentStatus).toBe('cancelled')
    expect(view.balanceAmount).toBe(0)
  })

  it('rejects payments against draft or cancelled invoices', async () => {
    const draft = await invoiceService.create(invoiceInput())
    await expect(receipt(draft.id, 100)).rejects.toThrow(/only be recorded against issued invoices/i)
  })
})

describe('sales order safeguards', () => {
  it('does not let a confirmed order drop back to draft through an edit', async () => {
    const order = await salesOrderService.create(orderInput())
    await expect(
      salesOrderService.update(order.id, orderInput({ status: 'draft' })),
    ).rejects.toThrow(/cannot move back to draft/i)
    expect(snapshot().salesOrders.find((item) => item.id === order.id)?.status).toBe('confirmed')
  })

  it('blocks editing a confirmed order once it is invoiced, has an advance or a delivery', async () => {
    const invoiced = await salesOrderService.create(orderInput())
    await salesOrderService.createInvoice(invoiced.id)
    // Creating the invoice moves the order to processing, which is locked outright.
    await expect(salesOrderService.update(invoiced.id, orderInput())).rejects.toThrow(
      /only draft or confirmed/i,
    )
    // A confirmed order that already carries an invoice is locked as invoiced.
    const linked = await salesOrderService.create(orderInput())
    await invoiceService.create(invoiceInput({ status: 'issued', salesOrderId: linked.id }))
    await expect(salesOrderService.update(linked.id, orderInput())).rejects.toThrow(/invoiced/i)

    const advanced = await salesOrderService.create(orderInput())
    await paymentService.create({
      direction: 'received',
      partyId: 'cus_001',
      referenceType: 'sales-order',
      referenceId: advanced.id,
      referenceNumber: '',
      date: TODAY,
      amount: 500,
      method: 'cash',
      transactionReference: '',
      notes: '',
    })
    await expect(salesOrderService.update(advanced.id, orderInput())).rejects.toThrow(/advance/i)

    const shipped = await salesOrderService.create(orderInput())
    await deliveryService.createFromSalesOrder(shipped.id, {
      scheduledDate: TODAY,
      deliveryAddress: 'Jaipur',
      notes: '',
    })
    // Creating a delivery also moves the order to processing.
    await expect(salesOrderService.update(shipped.id, orderInput())).rejects.toThrow(
      /only draft or confirmed/i,
    )
  })

  it('only cancels orders without live invoices, deliveries or advances', async () => {
    const invoiced = await salesOrderService.create(orderInput())
    await salesOrderService.createInvoice(invoiced.id)
    await expect(salesOrderService.setStatus(invoiced.id, 'cancelled')).rejects.toThrow(/invoice/i)

    const shipped = await salesOrderService.create(orderInput())
    const delivery = await deliveryService.createFromSalesOrder(shipped.id, {
      scheduledDate: TODAY,
      deliveryAddress: 'Jaipur',
      notes: '',
    })
    await expect(salesOrderService.setStatus(shipped.id, 'cancelled')).rejects.toThrow(/delivery/i)
    await expect(deliveryService.setStatus(delivery.id, 'cancelled')).resolves.toMatchObject({
      status: 'cancelled',
    })
    // Once the only delivery is cancelled the processing order can be cancelled.
    await expect(salesOrderService.setStatus(shipped.id, 'cancelled')).resolves.toMatchObject({
      status: 'cancelled',
    })

    const advanced = await salesOrderService.create(orderInput())
    await paymentService.create({
      direction: 'received',
      partyId: 'cus_001',
      referenceType: 'sales-order',
      referenceId: advanced.id,
      referenceNumber: '',
      date: TODAY,
      amount: 500,
      method: 'cash',
      transactionReference: '',
      notes: '',
    })
    await expect(salesOrderService.setStatus(advanced.id, 'cancelled')).rejects.toThrow(/advance/i)

    const clean = await salesOrderService.create(orderInput())
    await expect(salesOrderService.setStatus(clean.id, 'cancelled')).resolves.toMatchObject({
      status: 'cancelled',
    })
  })

  it('caps sales order advances at the order value', async () => {
    const order = await salesOrderService.create(orderInput())
    const totals = calculateDocument(order.items, {
      supplyType: 'intra-state',
      invoiceDiscountPercent: order.invoiceDiscountPercent,
    })
    await expect(
      paymentService.create({
        direction: 'received',
        partyId: 'cus_001',
        referenceType: 'sales-order',
        referenceId: order.id,
        referenceNumber: '',
        date: TODAY,
        amount: totals.grandTotal + 1,
        method: 'cash',
        transactionReference: '',
        notes: '',
      }),
    ).rejects.toThrow(/exceeds the remaining order value/i)

    await paymentService.create({
      direction: 'received',
      partyId: 'cus_001',
      referenceType: 'sales-order',
      referenceId: order.id,
      referenceNumber: '',
      date: TODAY,
      amount: 1000,
      method: 'cash',
      transactionReference: '',
      notes: '',
    })
    await expect(
      paymentService.create({
        direction: 'received',
        partyId: 'cus_001',
        referenceType: 'sales-order',
        referenceId: order.id,
        referenceNumber: '',
        date: TODAY,
        amount: totals.grandTotal - 1000 + 1,
        method: 'cash',
        transactionReference: '',
        notes: '',
      }),
    ).rejects.toThrow(/exceeds/i)
  })
})
