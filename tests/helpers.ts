import type { DocumentLine } from '@/features/billing/types/billing.types'
import type { Product } from '@/features/products/types/product.types'
import { mockDb } from '@/mocks/db'

export function resetDb() {
  mockDb.reset()
}

export function snapshot() {
  return mockDb.getSnapshot()
}

export function product(id: string): Product {
  const found = mockDb.getSnapshot().products.find((item) => item.id === id)
  if (!found) throw new Error(`Test fixture product ${id} is missing`)
  return found
}

export function line(
  productId: string,
  quantity: number,
  overrides: Partial<DocumentLine> = {},
): DocumentLine {
  const item = product(productId)
  return {
    id: `line-${productId}-${Math.random().toString(36).slice(2, 8)}`,
    productId: item.id,
    productName: item.name,
    sku: item.sku,
    hsnCode: item.hsnCode,
    unit: overrides.unit ?? item.unit,
    quantity,
    rate: overrides.rate ?? item.sellingPrice,
    discountPercent: overrides.discountPercent ?? 0,
    gstRate: overrides.gstRate ?? item.gstRate,
    ...overrides,
  }
}

export function lotBalance(lotId: string): number {
  return mockDb.getSnapshot().inventoryLots.find((lot) => lot.id === lotId)?.quantity ?? -1
}

export function productStock(productId: string): number {
  return mockDb
    .getSnapshot()
    .inventoryLots.filter((lot) => lot.productId === productId)
    .reduce((sum, lot) => sum + lot.quantity, 0)
}

export function movementCount(reference?: string): number {
  const movements = mockDb.getSnapshot().stockMovements
  return reference
    ? movements.filter((movement) => movement.reference === reference).length
    : movements.length
}
