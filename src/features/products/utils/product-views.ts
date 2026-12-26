import type { Category } from '@/features/categories/types/category.types'
import type { InventoryLot } from '@/features/inventory/types/inventory.types'
import {
  formatStockQuantity,
  getAvailableQuantity,
  getStockStatus,
  getStockUnitLabel,
  type StockStatus,
} from '@/features/inventory/utils/stock-units'

import type { Product, ProductStatus, ProductType, ProductUnit } from '../types/product.types'

export const PRODUCT_TYPE_LABELS: Record<ProductType, string> = {
  tile: 'Tile',
  sanitaryware: 'Sanitaryware',
  'bath-fitting': 'Bath Fitting',
  adhesive: 'Adhesive & Consumable',
}

export const PRODUCT_UNIT_LABELS: Record<ProductUnit, string> = {
  box: 'BOX',
  piece: 'PCS',
  sqft: 'SQFT',
  sqm: 'SQM',
  set: 'SET',
}

export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  active: 'Active',
  inactive: 'Inactive',
  discontinued: 'Discontinued',
}

export const PRODUCT_TYPE_OPTIONS: readonly ProductType[] = [
  'tile',
  'sanitaryware',
  'bath-fitting',
  'adhesive',
]

export const PRODUCT_UNIT_OPTIONS: readonly ProductUnit[] = [
  'box',
  'piece',
  'sqft',
  'sqm',
  'set',
]

export const PRODUCT_STATUS_OPTIONS: readonly ProductStatus[] = [
  'active',
  'inactive',
  'discontinued',
]

export const GST_RATE_OPTIONS = [0, 5, 12, 18, 28] as const

export interface ProductView extends Product {
  categoryName: string
  availableQuantity: number
  stockLabel: string
  stockUnit: string
  stockStatus: StockStatus
}

export function buildProductView(
  product: Product,
  categories: readonly Category[],
  lots: readonly InventoryLot[],
): ProductView {
  const availableQuantity = getAvailableQuantity(lots, product.id)

  return {
    ...product,
    categoryName:
      categories.find((category) => category.id === product.categoryId)?.name ??
      'Uncategorised',
    availableQuantity,
    stockLabel: formatStockQuantity(product, availableQuantity),
    stockUnit: getStockUnitLabel(product),
    stockStatus: getStockStatus(availableQuantity, product.reorderLevel),
  }
}

export function buildProductViews(
  products: readonly Product[],
  categories: readonly Category[],
  lots: readonly InventoryLot[],
): ProductView[] {
  return products.map((product) => buildProductView(product, categories, lots))
}

export function getDefaultProductImage(productType: ProductType): string {
  switch (productType) {
    case 'tile':
      return '/images/products/vitrified-floor-tile.png'
    case 'sanitaryware':
      return '/images/products/wash-basin.png'
    case 'bath-fitting':
      return '/images/products/basin-mixer.png'
    case 'adhesive':
      return '/images/products/tile-adhesive.png'
  }
}
