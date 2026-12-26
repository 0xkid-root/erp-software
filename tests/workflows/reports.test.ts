import { beforeEach, describe, expect, it } from 'vitest'

import { calculateDocument, roundTo2 } from '@/features/billing/utils/gst-calculations'
import { invoiceService } from '@/features/billing/services/invoice.service'
import { paymentService } from '@/features/payments/services/payment.service'
import { getInvoicePaidAmount, getPurchasePaidAmount, getSalesOrderAdvance } from '@/features/payments/utils/payment-selectors'
import { purchaseService } from '@/features/purchases/services/purchase.service'
import {
  buildBrandSales,
  buildGstReport,
  buildInventoryReport,
  buildPayables,
  buildProductPerformance,
  buildPurchaseReport,
  buildReceivables,
  buildSalesReport,
} from '@/features/reports/utils/report-builders'
import type { Payment } from '@/features/payments/types/payment.types'

import { line, resetDb, snapshot } from '../helpers'

beforeEach(resetDb)

const TODAY = '2026-12-26'

function invoiceInput(items = [line('prd_001', 2, { rate: 1180 })]) {
  return {
    invoiceNumber: '',
    invoiceDate: TODAY,
    dueDate: '2027-01-10',
    customerId: 'cus_001',
    placeOfSupply: 'Rajasthan',
    items,
    invoiceDiscountPercent: 5,
    notes: '',
    terms: '',
    status: 'draft' as const,
  }
}

describe('payment selectors', () => {
  it('adds rupee amounts exactly through integer paise', () => {
    const payments = [
      { amount: 0.1, direction: 'received', referenceType: 'invoice', referenceId: 'inv_x', partyId: 'cus_001' },
      { amount: 0.2, direction: 'received', referenceType: 'invoice', referenceId: 'inv_x', partyId: 'cus_001' },
    ] as unknown as Payment[]
    expect(getInvoicePaidAmount(payments, 'inv_x')).toBe(0.3)
    expect(getPurchasePaidAmount(payments, 'inv_x')).toBe(0)
    expect(getSalesOrderAdvance(payments, 'inv_x')).toBe(0)
  })
})

describe('sales, GST and receivables reports', () => {
  it('keeps report totals equal to the sum of document totals and receipts', async () => {
    const before = buildSalesReport(snapshot().invoices, snapshot().payments, TODAY)
    const beforeGst = buildGstReport(snapshot().invoices, snapshot().purchases)
    const beforeReceivables = buildReceivables(
      snapshot().customers,
      snapshot().invoices,
      snapshot().payments,
      TODAY,
    )

    const invoice = await invoiceService.create(invoiceInput())
    await invoiceService.setStatus(invoice.id, 'issued')
    const totals = calculateDocument(invoice.items, {
      supplyType: 'intra-state',
      invoiceDiscountPercent: 5,
    })
    await paymentService.create({
      direction: 'received',
      partyId: 'cus_001',
      referenceType: 'invoice',
      referenceId: invoice.id,
      referenceNumber: '',
      date: TODAY,
      amount: 1000,
      method: 'upi',
      transactionReference: 'UPI-REPORT',
      notes: '',
    })

    const db = snapshot()
    const after = buildSalesReport(db.invoices, db.payments, TODAY)
    expect(after.invoiceCount).toBe(before.invoiceCount + 1)
    expect(after.taxable).toBe(roundTo2(before.taxable + totals.taxableAmount))
    expect(after.totalTax).toBe(roundTo2(before.totalTax + totals.totalTax))
    expect(after.total).toBe(roundTo2(before.total + totals.grandTotal))
    expect(after.collected).toBe(roundTo2(before.collected + 1000))
    expect(after.outstanding).toBe(roundTo2(before.outstanding + totals.grandTotal - 1000))
    expect(roundTo2(after.collected + after.outstanding)).toBe(after.total)

    const afterGst = buildGstReport(db.invoices, db.purchases)
    expect(afterGst.output.total).toBe(roundTo2(beforeGst.output.total + totals.totalTax))
    expect(afterGst.output.cgst + afterGst.output.sgst + afterGst.output.igst).toBe(
      afterGst.output.total,
    )
    expect(roundTo2(afterGst.output.total - afterGst.input.total)).toBe(afterGst.net.total)

    const afterReceivables = buildReceivables(db.customers, db.invoices, db.payments, TODAY)
    expect(afterReceivables.total).toBe(roundTo2(beforeReceivables.total + totals.grandTotal - 1000))
    const row = afterReceivables.rows.find((item) => item.customerId === 'cus_001')
    expect(row?.outstanding).toBeGreaterThan(0)
    expect(afterReceivables.rows.reduce((sum, item) => sum + item.outstanding, 0)).toBeCloseTo(
      afterReceivables.total,
      6,
    )
  })

  it('excludes drafts, cancelled invoices and cancelled purchases', async () => {
    const draft = await invoiceService.create(invoiceInput())
    const before = buildSalesReport(snapshot().invoices, snapshot().payments, TODAY)
    const draftTotals = calculateDocument(draft.items, {
      supplyType: draft.supplyType,
      invoiceDiscountPercent: 5,
    })
    expect(draftTotals.grandTotal).toBeGreaterThan(0)
    expect(buildSalesReport(snapshot().invoices, snapshot().payments, TODAY)).toEqual(before)

    const issued = await invoiceService.create(invoiceInput())
    await invoiceService.setStatus(issued.id, 'issued')
    const withIssued = buildSalesReport(snapshot().invoices, snapshot().payments, TODAY)
    expect(withIssued.invoiceCount).toBe(before.invoiceCount + 1)
    await invoiceService.setStatus(issued.id, 'cancelled')
    expect(buildSalesReport(snapshot().invoices, snapshot().payments, TODAY)).toEqual(before)
  })

  it('reuses the same GST calculations for product and brand performance', async () => {
    const performanceBefore = buildProductPerformance(snapshot().invoices, snapshot().products)
    const brandsBefore = buildBrandSales(performanceBefore)

    const invoice = await invoiceService.create(
      invoiceInput([line('prd_001', 3, { rate: 1180 }), line('prd_005', 1, { rate: 1320 })]),
    )
    await invoiceService.setStatus(invoice.id, 'issued')
    const totals = calculateDocument(invoice.items, {
      supplyType: 'intra-state',
      invoiceDiscountPercent: 5,
    })

    const db = snapshot()
    const performance = buildProductPerformance(db.invoices, db.products)
    const tileRow = performance.find((row) => row.productId === 'prd_001')!
    const previous = performanceBefore.find((row) => row.productId === 'prd_001')
    expect(tileRow.netSales).toBe(
      roundTo2((previous?.netSales ?? 0) + totals.lines[0].taxableAmount),
    )
    expect(tileRow.quantity).toBe((previous?.quantity ?? 0) + 3)
    expect(tileRow.marginPercent).toBe(
      roundTo2((tileRow.grossMargin / tileRow.netSales) * 100),
    )
    expect(tileRow.estimatedCost).toBe(roundTo2(tileRow.quantity * 930))

    const brands = buildBrandSales(performance)
    expect(brands.reduce((sum, row) => sum + row.netSales, 0)).toBe(
      roundTo2(performance.reduce((sum, row) => sum + row.netSales, 0)),
    )
    const shareTotal = brands.reduce((sum, row) => sum + row.sharePercent, 0)
    expect(shareTotal).toBeGreaterThan(99)
    expect(shareTotal).toBeLessThan(101)
    expect(brandsBefore.length).toBeGreaterThan(0)
  })
})

describe('purchase, payable and inventory reports', () => {
  it('tracks purchase totals and supplier payables through payments', async () => {
    const purchaseBefore = buildPurchaseReport(snapshot().purchases, snapshot().payments)
    const payablesBefore = buildPayables(snapshot().suppliers, snapshot().purchases, snapshot().payments)

    const purchase = await purchaseService.create({
      purchaseNumber: '',
      supplierId: 'sup_001',
      purchaseDate: TODAY,
      supplierInvoiceNumber: 'REPORT-INV-1',
      placeOfSupply: 'Rajasthan',
      items: [line('prd_001', 2, { rate: 930 })],
      invoiceDiscountPercent: 0,
      notes: '',
      status: 'confirmed',
    })
    const totals = calculateDocument(purchase.items, { supplyType: purchase.supplyType })

    let report = buildPurchaseReport(snapshot().purchases, snapshot().payments)
    expect(report.purchaseCount).toBe(purchaseBefore.purchaseCount + 1)
    expect(report.total).toBe(roundTo2(purchaseBefore.total + totals.grandTotal))
    expect(report.payable).toBe(roundTo2(purchaseBefore.payable + totals.grandTotal))

    let payables = buildPayables(snapshot().suppliers, snapshot().purchases, snapshot().payments)
    expect(payables.total).toBe(roundTo2(payablesBefore.total + totals.grandTotal))
    const supplierRow = payables.rows.find((row) => row.supplierId === 'sup_001')
    expect(supplierRow?.payable).toBeGreaterThanOrEqual(totals.grandTotal)

    await paymentService.create({
      direction: 'made',
      partyId: 'sup_001',
      referenceType: 'purchase',
      referenceId: purchase.id,
      referenceNumber: '',
      date: TODAY,
      amount: 1195,
      method: 'bank-transfer',
      transactionReference: 'NEFT-REPORT',
      notes: '',
    })
    report = buildPurchaseReport(snapshot().purchases, snapshot().payments)
    expect(report.paid).toBe(roundTo2(purchaseBefore.paid + 1195))
    expect(report.payable).toBe(roundTo2(purchaseBefore.payable + 1000))

    payables = buildPayables(snapshot().suppliers, snapshot().purchases, snapshot().payments)
    expect(payables.total).toBe(roundTo2(payablesBefore.total + 1000))
  })

  it('computes stock value from lots and lists low/out-of-stock products', () => {
    const db = snapshot()
    const report = buildInventoryReport(db.products, db.inventoryLots)
    const expectedValue = roundTo2(
      db.inventoryLots.reduce((sum, lot) => {
        const item = db.products.find((product) => product.id === lot.productId)
        return sum + lot.quantity * (item?.purchasePrice ?? 0)
      }, 0),
    )
    expect(report.stockValue).toBe(expectedValue)
    expect(report.productCount).toBe(db.products.length)
    expect(report.lotCount).toBe(db.inventoryLots.length)
    expect(report.lowStock.length).toBe(report.lowStockCount + report.outOfStockCount)
    for (const row of report.lowStock) {
      expect(['low', 'out-of-stock']).toContain(row.status)
      expect(row.availableLabel.length).toBeGreaterThan(0)
    }
  })
})
