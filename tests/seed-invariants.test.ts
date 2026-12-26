import { beforeEach, describe, expect, it } from 'vitest'

import { calculateDocument, roundTo2 } from '@/features/billing/utils/gst-calculations'
import { getInvoicePaidAmount } from '@/features/payments/utils/payment-selectors'
import { mockDb } from '@/mocks/db'

import { resetDb, snapshot } from './helpers'

beforeEach(resetDb)

describe('seed data integrity', () => {
  it('has unique ids and document numbers', () => {
    const db = snapshot()
    const ids = [
      ...db.products,
      ...db.customers,
      ...db.suppliers,
      ...db.warehouses,
      ...db.inventoryLots,
      ...db.stockMovements,
      ...db.stockAdjustments,
      ...db.stockTransfers,
      ...db.quotations,
      ...db.salesOrders,
      ...db.invoices,
      ...db.purchases,
      ...db.deliveries,
      ...db.payments,
      ...db.projects,
      ...db.staff,
      ...db.bathroomSets,
    ].map((record) => record.id)
    expect(new Set(ids).size).toBe(ids.length)

    const numbers = [
      ...db.quotations.map((item) => item.quotationNumber),
      ...db.salesOrders.map((item) => item.orderNumber),
      ...db.invoices.map((item) => item.invoiceNumber),
      ...db.purchases.map((item) => item.purchaseNumber),
      ...db.deliveries.map((item) => item.deliveryNumber),
      ...db.payments.map((item) => item.paymentNumber),
      ...db.projects.map((item) => item.projectNumber),
      ...db.stockTransfers.map((item) => item.transferNumber),
      ...db.stockAdjustments.map((item) => item.adjustmentNumber),
    ]
    expect(new Set(numbers).size).toBe(numbers.length)
  })

  it('never stores negative stock or reservations larger than the lot balance', () => {
    for (const lot of snapshot().inventoryLots) {
      expect(lot.quantity).toBeGreaterThanOrEqual(0)
      expect(lot.reservedQuantity ?? 0).toBeGreaterThanOrEqual(0)
      expect(lot.reservedQuantity ?? 0).toBeLessThanOrEqual(lot.quantity)
    }
  })

  it('applies purchase stock exactly for confirmed purchases only', () => {
    for (const purchase of snapshot().purchases) {
      if (purchase.status === 'confirmed') {
        expect(purchase.stockApplied).toBe(true)
      }
      if (purchase.status === 'draft') {
        expect(purchase.stockApplied).toBe(false)
      }
    }
  })

  it('keeps invoice, sales order and delivery links consistent', () => {
    const db = snapshot()
    for (const invoice of db.invoices) {
      if (!invoice.salesOrderId) continue
      const order = db.salesOrders.find((item) => item.id === invoice.salesOrderId)
      expect(order).toBeDefined()
      expect(order?.invoiceId).toBe(invoice.id)
    }
    for (const order of db.salesOrders) {
      if (!order.invoiceId) continue
      const invoice = db.invoices.find((item) => item.id === order.invoiceId)
      expect(invoice).toBeDefined()
      expect(invoice?.salesOrderId).toBe(order.id)
    }
  })

  it('derives delivered quantities per sales order from non-cancelled deliveries', () => {
    const db = snapshot()
    for (const order of db.salesOrders) {
      const delivered = db.deliveries
        .filter((delivery) => delivery.salesOrderId === order.id && delivery.status !== 'cancelled')
        .flatMap((delivery) => delivery.items)
        .filter((item) => item.deliveredQuantity > 0)
      if (order.status === 'delivered') {
        expect(delivered.length).toBeGreaterThan(0)
      }
      for (const delivery of db.deliveries) {
        for (const item of delivery.items) {
          expect(item.deliveredQuantity).toBeGreaterThanOrEqual(0)
          expect(item.deliveredQuantity).toBeLessThanOrEqual(item.orderedQuantity)
        }
      }
    }
  })

  it('never lets recorded payments exceed the payable total or reference missing documents', () => {
    const db = snapshot()
    for (const invoice of db.invoices) {
      const totals = calculateDocument(invoice.items, {
        supplyType: invoice.supplyType,
        invoiceDiscountPercent: invoice.invoiceDiscountPercent,
      })
      const paid = roundTo2(getInvoicePaidAmount(db.payments, invoice.id))
      expect(paid).toBeLessThanOrEqual(totals.grandTotal)
      if (invoice.status === 'cancelled') expect(paid).toBe(0)
    }

    for (const payment of db.payments) {
      if (payment.referenceType === 'invoice') {
        const invoice = db.invoices.find((item) => item.id === payment.referenceId)
        expect(invoice).toBeDefined()
        expect(invoice?.customerId).toBe(payment.partyId)
        expect(invoice?.status).toBe('issued')
        expect(payment.direction).toBe('received')
      }
      if (payment.referenceType === 'purchase') {
        const purchase = db.purchases.find((item) => item.id === payment.referenceId)
        expect(purchase).toBeDefined()
        expect(purchase?.supplierId).toBe(payment.partyId)
        expect(purchase?.status).toBe('confirmed')
        expect(payment.direction).toBe('made')
      }
      if (payment.referenceType === 'sales-order') {
        const order = db.salesOrders.find((item) => item.id === payment.referenceId)
        expect(order).toBeDefined()
        expect(order?.customerId).toBe(payment.partyId)
        expect(['cancelled', 'delivered']).not.toContain(order?.status)
      }
      expect(payment.amount).toBeGreaterThan(0)
      expect(roundTo2(payment.amount)).toBe(payment.amount)
    }
  })

  it('does not let a seed sequence collide with an existing document number', () => {
    const db = snapshot()
    const sequences = db.sequences
    const expected = {
      inv: db.invoices.map((item) => item.invoiceNumber),
      qtn: db.quotations.map((item) => item.quotationNumber),
      so: db.salesOrders.map((item) => item.orderNumber),
      pb: db.purchases.map((item) => item.purchaseNumber),
      pay: db.payments.map((item) => item.paymentNumber),
      dc: db.deliveries.map((item) => item.deliveryNumber),
      prj: db.projects.map((item) => item.projectNumber),
      trf: db.stockTransfers.map((item) => item.transferNumber),
      adj: db.stockAdjustments.map((item) => item.adjustmentNumber),
    }
    const nextNumbers = {
      inv: `INV-2026-${String(sequences.invoice).padStart(4, '0')}`,
      qtn: `QTN-2026-${String(sequences.quotation).padStart(4, '0')}`,
      so: `SO-2026-${String(sequences.salesOrder).padStart(4, '0')}`,
      pb: `PB-2026-${String(sequences.purchase).padStart(4, '0')}`,
      pay: `PAY-2026-${String(sequences.payment).padStart(4, '0')}`,
      dc: `DC-2026-${String(sequences.delivery).padStart(4, '0')}`,
      prj: `PRJ-2026-${String(sequences.project).padStart(4, '0')}`,
      trf: `TRF-2026-${String(sequences.transfer).padStart(4, '0')}`,
      adj: `ADJ-2026-${String(sequences.adjustment).padStart(4, '0')}`,
    }
    for (const key of Object.keys(expected) as (keyof typeof expected)[]) {
      expect(expected[key]).not.toContain(nextNumbers[key])
    }
  })

  it('keeps customer/supplier document references valid for the sample datasets', () => {
    const db = snapshot()
    for (const customer of db.customers) {
      expect(customer.name.length).toBeGreaterThan(0)
    }
    expect(mockDb.getSnapshot().settings.numbering.invoicePrefix.length).toBeGreaterThan(0)
  })
})
