import { calculateDocument, roundTo2 } from '@/features/billing/utils/gst-calculations'
import type { Invoice } from '@/features/billing/types/billing.types'
import type { Payment } from '@/features/payments/types/payment.types'
import { getInvoicePaidAmount } from '@/features/payments/utils/payment-selectors'

import type { Customer, CustomerView } from '../types/customer.types'

export function getCustomerDisplayName(customer: Pick<Customer, 'name' | 'businessName'>): string {
  return customer.businessName.trim() || customer.name
}

/**
 * Derives total sales and outstanding balance for each customer from issued
 * invoices and the payment ledger, so the customer module never stores a
 * second copy of financial data.
 */
export function buildCustomerViews(
  customers: readonly Customer[],
  invoices: readonly Invoice[],
  payments: readonly Payment[],
): CustomerView[] {
  const totalsByCustomer = new Map<
    string,
    { totalSales: number; outstandingAmount: number; invoiceCount: number }
  >()

  for (const invoice of invoices) {
    if (invoice.status !== 'issued') continue
    const totals = calculateDocument(invoice.items, {
      supplyType: invoice.supplyType,
      invoiceDiscountPercent: invoice.invoiceDiscountPercent,
    })
    const paid = getInvoicePaidAmount(payments, invoice.id)
    const balance = Math.max(0, roundTo2(totals.grandTotal - paid))
    const entry = totalsByCustomer.get(invoice.customerId) ?? {
      totalSales: 0,
      outstandingAmount: 0,
      invoiceCount: 0,
    }
    entry.totalSales = roundTo2(entry.totalSales + totals.grandTotal)
    entry.outstandingAmount = roundTo2(entry.outstandingAmount + balance)
    entry.invoiceCount += 1
    totalsByCustomer.set(invoice.customerId, entry)
  }

  return customers.map((customer) => {
    const entry = totalsByCustomer.get(customer.id)
    return {
      ...customer,
      totalSales: entry?.totalSales ?? 0,
      outstandingAmount: entry?.outstandingAmount ?? 0,
      invoiceCount: entry?.invoiceCount ?? 0,
    }
  })
}

