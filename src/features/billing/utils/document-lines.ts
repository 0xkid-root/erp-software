import { createMockId } from '@/services/mock-store'
import type { Product } from '@/features/products/types/product.types'

import type { DocumentLine } from '../types/billing.types'

export function createEmptyLine(defaultGstRate = 18): DocumentLine {
  return {
    id: createMockId('line'),
    productId: '',
    productName: '',
    sku: '',
    hsnCode: '',
    unit: 'piece',
    quantity: 1,
    rate: 0,
    discountPercent: 0,
    gstRate: defaultGstRate,
  }
}

/** Snapshot a product into a document line at the given price field. */
export function buildDocumentLineFromProduct(
  product: Product,
  priceField: 'sellingPrice' | 'purchasePrice' = 'sellingPrice',
  quantity = 1,
  discountPercent = 0,
): DocumentLine {
  return {
    id: createMockId('line'),
    productId: product.id,
    productName: product.name,
    sku: product.sku,
    hsnCode: product.hsnCode,
    unit: product.unit,
    quantity,
    rate: product[priceField],
    discountPercent,
    gstRate: product.gstRate,
  }
}
