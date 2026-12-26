import type { Invoice } from '@/features/billing/types/billing.types'
import { calculateDocument, roundTo2 } from '@/features/billing/utils/gst-calculations'
import type { Customer } from '@/features/customers/types/customer.types'
import type { InventoryLot } from '@/features/inventory/types/inventory.types'
import { formatStockQuantity, getAvailableQuantity, getStockStatus } from '@/features/inventory/utils/stock-units'
import type { Payment } from '@/features/payments/types/payment.types'
import {
  getInvoicePaidAmount,
  getPurchasePaidAmount,
} from '@/features/payments/utils/payment-selectors'
import type { Product } from '@/features/products/types/product.types'
import type { Purchase } from '@/features/purchases/types/purchase.types'
import type { Supplier } from '@/features/suppliers/types/supplier.types'

export interface SalesReport {
  invoiceCount: number
  taxable: number
  totalTax: number
  total: number
  collected: number
  outstanding: number
  overdue: number
}

/** Sales report from issued GST invoices and recorded receipts. */
export function buildSalesReport(
  invoices: readonly Invoice[],
  payments: readonly Payment[],
  todayISO: string,
): SalesReport {
  const report: SalesReport = {
    invoiceCount: 0,
    taxable: 0,
    totalTax: 0,
    total: 0,
    collected: 0,
    outstanding: 0,
    overdue: 0,
  }

  for (const invoice of invoices) {
    if (invoice.status !== 'issued') continue
    const totals = calculateDocument(invoice.items, {
      supplyType: invoice.supplyType,
      invoiceDiscountPercent: invoice.invoiceDiscountPercent,
    })
    const paid = getInvoicePaidAmount(payments, invoice.id)
    const balance = Math.max(0, roundTo2(totals.grandTotal - paid))
    report.invoiceCount += 1
    report.taxable = roundTo2(report.taxable + totals.taxableAmount)
    report.totalTax = roundTo2(report.totalTax + totals.totalTax)
    report.total = roundTo2(report.total + totals.grandTotal)
    report.collected = roundTo2(report.collected + paid)
    report.outstanding = roundTo2(report.outstanding + balance)
    if (balance > 0 && invoice.dueDate < todayISO) {
      report.overdue = roundTo2(report.overdue + balance)
    }
  }
  return report
}

export interface PurchaseReport {
  purchaseCount: number
  taxable: number
  totalTax: number
  total: number
  paid: number
  payable: number
}

export function buildPurchaseReport(
  purchases: readonly Purchase[],
  payments: readonly Payment[],
): PurchaseReport {
  const report: PurchaseReport = {
    purchaseCount: 0,
    taxable: 0,
    totalTax: 0,
    total: 0,
    paid: 0,
    payable: 0,
  }
  for (const purchase of purchases) {
    if (purchase.status !== 'confirmed') continue
    const totals = calculateDocument(purchase.items, {
      supplyType: purchase.supplyType,
      invoiceDiscountPercent: purchase.invoiceDiscountPercent,
    })
    const paid = getPurchasePaidAmount(payments, purchase.id)
    report.purchaseCount += 1
    report.taxable = roundTo2(report.taxable + totals.taxableAmount)
    report.totalTax = roundTo2(report.totalTax + totals.totalTax)
    report.total = roundTo2(report.total + totals.grandTotal)
    report.paid = roundTo2(report.paid + paid)
    report.payable = roundTo2(report.payable + Math.max(0, totals.grandTotal - paid))
  }
  return report
}

export interface GstHead {
  cgst: number
  sgst: number
  igst: number
  total: number
}

export interface GstSummaryReport {
  output: GstHead
  input: GstHead
  net: GstHead
}

/** Output GST from issued invoices vs input GST from confirmed purchases. */
export function buildGstReport(
  invoices: readonly Invoice[],
  purchases: readonly Purchase[],
): GstSummaryReport {
  const output: GstHead = { cgst: 0, sgst: 0, igst: 0, total: 0 }
  const input: GstHead = { cgst: 0, sgst: 0, igst: 0, total: 0 }

  for (const invoice of invoices) {
    if (invoice.status !== 'issued') continue
    const totals = calculateDocument(invoice.items, {
      supplyType: invoice.supplyType,
      invoiceDiscountPercent: invoice.invoiceDiscountPercent,
    })
    output.cgst = roundTo2(output.cgst + totals.cgstAmount)
    output.sgst = roundTo2(output.sgst + totals.sgstAmount)
    output.igst = roundTo2(output.igst + totals.igstAmount)
    output.total = roundTo2(output.total + totals.totalTax)
  }

  for (const purchase of purchases) {
    if (purchase.status !== 'confirmed') continue
    const totals = calculateDocument(purchase.items, {
      supplyType: purchase.supplyType,
      invoiceDiscountPercent: purchase.invoiceDiscountPercent,
    })
    input.cgst = roundTo2(input.cgst + totals.cgstAmount)
    input.sgst = roundTo2(input.sgst + totals.sgstAmount)
    input.igst = roundTo2(input.igst + totals.igstAmount)
    input.total = roundTo2(input.total + totals.totalTax)
  }

  return {
    output,
    input,
    net: {
      cgst: roundTo2(output.cgst - input.cgst),
      sgst: roundTo2(output.sgst - input.sgst),
      igst: roundTo2(output.igst - input.igst),
      total: roundTo2(output.total - input.total),
    },
  }
}

export interface ReceivableRow {
  customerId: string
  customerName: string
  invoiceCount: number
  outstanding: number
  overdue: number
}

export function buildReceivables(
  customers: readonly Customer[],
  invoices: readonly Invoice[],
  payments: readonly Payment[],
  todayISO: string,
): { rows: ReceivableRow[]; total: number } {
  const byCustomer = new Map<string, ReceivableRow>()

  for (const invoice of invoices) {
    if (invoice.status !== 'issued') continue
    const totals = calculateDocument(invoice.items, {
      supplyType: invoice.supplyType,
      invoiceDiscountPercent: invoice.invoiceDiscountPercent,
    })
    const paid = getInvoicePaidAmount(payments, invoice.id)
    const balance = Math.max(0, roundTo2(totals.grandTotal - paid))
    if (balance <= 0) continue

    const customer = customers.find((item) => item.id === invoice.customerId)
    const entry =
      byCustomer.get(invoice.customerId) ?? {
        customerId: invoice.customerId,
        customerName: customer?.businessName || customer?.name || 'Unknown customer',
        invoiceCount: 0,
        outstanding: 0,
        overdue: 0,
      }
    entry.invoiceCount += 1
    entry.outstanding = roundTo2(entry.outstanding + balance)
    if (invoice.dueDate < todayISO) {
      entry.overdue = roundTo2(entry.overdue + balance)
    }
    byCustomer.set(invoice.customerId, entry)
  }

  const rows = [...byCustomer.values()].sort((a, b) => b.outstanding - a.outstanding)
  return {
    rows,
    total: roundTo2(rows.reduce((sum, row) => sum + row.outstanding, 0)),
  }
}

export interface PayableRow {
  supplierId: string
  supplierName: string
  purchaseCount: number
  openingBalance: number
  payable: number
}

export function buildPayables(
  suppliers: readonly Supplier[],
  purchases: readonly Purchase[],
  payments: readonly Payment[],
): { rows: PayableRow[]; total: number } {
  const rows: PayableRow[] = []

  for (const supplier of suppliers) {
    let payable = supplier.openingBalance
    let purchaseCount = 0
    for (const purchase of purchases) {
      if (purchase.supplierId !== supplier.id || purchase.status !== 'confirmed') continue
      const totals = calculateDocument(purchase.items, {
        supplyType: purchase.supplyType,
        invoiceDiscountPercent: purchase.invoiceDiscountPercent,
      })
      const paid = getPurchasePaidAmount(payments, purchase.id)
      payable = roundTo2(payable + Math.max(0, totals.grandTotal - paid))
      purchaseCount += 1
    }
    if (payable > 0) {
      rows.push({
        supplierId: supplier.id,
        supplierName: supplier.name,
        purchaseCount,
        openingBalance: supplier.openingBalance,
        payable,
      })
    }
  }

  rows.sort((a, b) => b.payable - a.payable)
  return { rows, total: roundTo2(rows.reduce((sum, row) => sum + row.payable, 0)) }
}

export interface LowStockRow {
  productId: string
  name: string
  sku: string
  brand: string
  availableLabel: string
  reorderLabel: string
  status: 'low' | 'out-of-stock'
}

export interface InventoryReport {
  productCount: number
  lotCount: number
  stockValue: number
  lowStockCount: number
  outOfStockCount: number
  lowStock: LowStockRow[]
}

export function buildInventoryReport(
  products: readonly Product[],
  lots: readonly InventoryLot[],
): InventoryReport {
  const stockValue = roundTo2(
    lots.reduce((sum, lot) => {
      const product = products.find((item) => item.id === lot.productId)
      return sum + lot.quantity * (product?.purchasePrice ?? 0)
    }, 0),
  )

  const lowStock: LowStockRow[] = []
  let outOfStockCount = 0
  for (const product of products) {
    if (product.status === 'discontinued') continue
    const available = getAvailableQuantity(lots, product.id)
    const status = getStockStatus(available, product.reorderLevel)
    if (status === 'out-of-stock') outOfStockCount += 1
    if (status !== 'in-stock') {
      lowStock.push({
        productId: product.id,
        name: product.name,
        sku: product.sku,
        brand: product.brand,
        availableLabel: formatStockQuantity(product, available),
        reorderLabel: `${product.reorderLevel} ${product.productType === 'tile' ? 'PCS' : product.unit.toUpperCase()}`,
        status,
      })
    }
  }
  lowStock.sort((a, b) => a.name.localeCompare(b.name))

  return {
    productCount: products.length,
    lotCount: lots.length,
    stockValue,
    lowStockCount: lowStock.filter((row) => row.status === 'low').length,
    outOfStockCount,
    lowStock,
  }
}

export interface ProductPerformanceRow {
  productId: string
  name: string
  sku: string
  brand: string
  unitLabel: string
  quantity: number
  netSales: number
  estimatedCost: number
  grossMargin: number
  marginPercent: number
}

/**
 * Product performance from issued invoice lines. Estimated cost uses each
 * product's current purchase price per selling unit — see the profit
 * assumption note on the reports page.
 */
export function buildProductPerformance(
  invoices: readonly Invoice[],
  products: readonly Product[],
): ProductPerformanceRow[] {
  const byProduct = new Map<
    string,
    { quantity: number; netSales: number; unitLabel: string }
  >()

  for (const invoice of invoices) {
    if (invoice.status !== 'issued') continue
    const totals = calculateDocument(invoice.items, {
      supplyType: invoice.supplyType,
      invoiceDiscountPercent: invoice.invoiceDiscountPercent,
    })
    for (const computation of totals.lines) {
      const { line } = computation
      const entry = byProduct.get(line.productId) ?? {
        quantity: 0,
        netSales: 0,
        unitLabel: line.unit.toUpperCase(),
      }
      entry.quantity = roundTo2(entry.quantity + line.quantity)
      entry.netSales = roundTo2(entry.netSales + computation.taxableAmount)
      byProduct.set(line.productId, entry)
    }
  }

  const rows: ProductPerformanceRow[] = []
  for (const [productId, entry] of byProduct) {
    const product = products.find((item) => item.id === productId)
    const estimatedCost = roundTo2(entry.quantity * (product?.purchasePrice ?? 0))
    const grossMargin = roundTo2(entry.netSales - estimatedCost)
    rows.push({
      productId,
      name: product?.name ?? 'Deleted product',
      sku: product?.sku ?? '—',
      brand: product?.brand ?? '—',
      unitLabel: entry.unitLabel,
      quantity: entry.quantity,
      netSales: entry.netSales,
      estimatedCost,
      grossMargin,
      marginPercent: entry.netSales > 0 ? roundTo2((grossMargin / entry.netSales) * 100) : 0,
    })
  }

  return rows.sort((a, b) => b.netSales - a.netSales)
}

export interface BrandSalesRow {
  brand: string
  netSales: number
  sharePercent: number
}

export function buildBrandSales(
  performance: readonly ProductPerformanceRow[],
): BrandSalesRow[] {
  const byBrand = new Map<string, number>()
  for (const row of performance) {
    byBrand.set(row.brand, roundTo2((byBrand.get(row.brand) ?? 0) + row.netSales))
  }
  const total = [...byBrand.values()].reduce((sum, value) => sum + value, 0)
  return [...byBrand.entries()]
    .map(([brand, netSales]) => ({
      brand,
      netSales,
      sharePercent: total > 0 ? roundTo2((netSales / total) * 100) : 0,
    }))
    .sort((a, b) => b.netSales - a.netSales)
}
