import type { StatusTone } from '@/common/components/data'
import type { Payment } from '@/features/payments/types/payment.types'
import { getPurchasePaidAmount } from '@/features/payments/utils/payment-selectors'
import type { Supplier } from '@/features/suppliers/types/supplier.types'

import type { Purchase, PurchaseView } from '../types/purchase.types'
import { calculateDocument, roundTo2 } from '@/features/billing/utils/gst-calculations'

export const PURCHASE_PAYMENT_STATUS_LABELS: Record<PurchaseView['paymentStatus'], string> = {
  draft: 'Draft',
  unpaid: 'Unpaid',
  'partially-paid': 'Partially Paid',
  paid: 'Paid',
  cancelled: 'Cancelled',
}

export const PURCHASE_PAYMENT_STATUS_TONES: Record<PurchaseView['paymentStatus'], StatusTone> = {
  draft: 'neutral',
  unpaid: 'info',
  'partially-paid': 'warning',
  paid: 'success',
  cancelled: 'neutral',
}

export function buildPurchaseView(
  purchase: Purchase,
  suppliers: readonly Supplier[],
  payments: readonly Payment[],
): PurchaseView {
  const supplier = suppliers.find((item) => item.id === purchase.supplierId)
  const totals = calculateDocument(purchase.items, {
    supplyType: purchase.supplyType,
    invoiceDiscountPercent: purchase.invoiceDiscountPercent,
  })
  const paidAmount = roundTo2(getPurchasePaidAmount(payments, purchase.id))
  const balanceAmount =
    purchase.status === 'cancelled'
      ? 0
      : Math.max(0, roundTo2(totals.grandTotal - paidAmount))

  const paymentStatus: PurchaseView['paymentStatus'] =
    purchase.status === 'draft'
      ? 'draft'
      : purchase.status === 'cancelled'
        ? 'cancelled'
        : balanceAmount <= 0
          ? 'paid'
          : paidAmount > 0
            ? 'partially-paid'
            : 'unpaid'

  return {
    ...purchase,
    supplierName: supplier?.name ?? 'Unknown supplier',
    totals,
    paidAmount,
    balanceAmount,
    paymentStatus,
  }
}

export function buildPurchaseViews(
  purchases: readonly Purchase[],
  suppliers: readonly Supplier[],
  payments: readonly Payment[],
): PurchaseView[] {
  return purchases.map((purchase) => buildPurchaseView(purchase, suppliers, payments))
}
