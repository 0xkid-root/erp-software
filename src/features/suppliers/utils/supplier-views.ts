import type { Purchase } from '@/features/purchases/types/purchase.types'
import { calculateDocument } from '@/features/billing/utils/gst-calculations'
import type { Payment } from '@/features/payments/types/payment.types'
import { getPurchasePaidAmount } from '@/features/payments/utils/payment-selectors'

import type { Supplier, SupplierView } from '../types/supplier.types'

/**
 * Total purchases and outstanding payable are derived from confirmed purchase
 * bills and supplier payments; opening balance is carried forward once.
 */
export function buildSupplierViews(
  suppliers: readonly Supplier[],
  purchases: readonly Purchase[],
  payments: readonly Payment[],
): SupplierView[] {
  const totalsBySupplier = new Map<
    string,
    { totalPurchases: number; outstandingPayable: number; purchaseCount: number }
  >()

  for (const purchase of purchases) {
    if (purchase.status !== 'confirmed') continue
    const totals = calculateDocument(purchase.items, {
      supplyType: purchase.supplyType,
      invoiceDiscountPercent: purchase.invoiceDiscountPercent,
    })
    const paid = getPurchasePaidAmount(payments, purchase.id)
    const balance = Math.max(0, totals.grandTotal - paid)
    const entry = totalsBySupplier.get(purchase.supplierId) ?? {
      totalPurchases: 0,
      outstandingPayable: 0,
      purchaseCount: 0,
    }
    entry.totalPurchases = Math.round((entry.totalPurchases + totals.grandTotal) * 100) / 100
    entry.outstandingPayable = Math.round((entry.outstandingPayable + balance) * 100) / 100
    entry.purchaseCount += 1
    totalsBySupplier.set(purchase.supplierId, entry)
  }

  return suppliers.map((supplier) => {
    const entry = totalsBySupplier.get(supplier.id)
    return {
      ...supplier,
      totalPurchases: entry?.totalPurchases ?? 0,
      outstandingPayable:
        Math.round(((entry?.outstandingPayable ?? 0) + supplier.openingBalance) * 100) / 100,
      purchaseCount: entry?.purchaseCount ?? 0,
    }
  })
}
