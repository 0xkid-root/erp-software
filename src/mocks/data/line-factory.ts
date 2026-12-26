import type { DocumentLine } from '@/features/billing/types/billing.types'

import { mockProducts } from './products'

export type SeedLineEntry = readonly [
  productId: string,
  quantity: number,
  rate: number,
  discountPercent?: number,
]

/**
 * Builds a trade document line snapshot from the seeded product catalogue so
 * quotation, order, invoice and purchase seeds always reference real products
 * with consistent HSN codes, units and GST rates.
 */
export function buildSeedLine(
  id: string,
  [productId, quantity, rate, discountPercent = 0]: SeedLineEntry,
): DocumentLine {
  const product = mockProducts.find((item) => item.id === productId)
  if (!product) {
    throw new Error(`Seed line references unknown product: ${productId}`)
  }

  return {
    id,
    productId: product.id,
    productName: product.name,
    sku: product.sku,
    hsnCode: product.hsnCode,
    unit: product.unit,
    quantity,
    rate,
    discountPercent,
    gstRate: product.gstRate,
  }
}

export function buildSeedLines(prefix: string, entries: readonly SeedLineEntry[]): DocumentLine[] {
  return entries.map((entry, index) => buildSeedLine(`${prefix}_${index + 1}`, entry))
}
