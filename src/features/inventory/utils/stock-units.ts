import { UNIT_LABELS, type UnitCode } from '@/common/constants'
import { formatNumber } from '@/common/utils/format-number'
import type { Product } from '@/features/products/types/product.types'
import type { ProductUnit } from '@/features/products/types/product.types'
import {
  formatTileStock,
  fromPieces,
  getTileConversion,
  splitPiecesIntoBoxes,
  toPieces,
} from '@/industries/tiles-sanitaryware/tiles'

import type { InventoryLot } from '../types/inventory.types'

export type StockStatus = 'in-stock' | 'low' | 'out-of-stock'

export function isTileProduct(product: Product): boolean {
  return product.productType === 'tile' && Boolean(product.tileSpec)
}

export function getUnitLabel(unit: ProductUnit): string {
  return UNIT_LABELS[unit]
}

/** Unit label of the stock base quantity: PCS for tiles, product unit otherwise. */
export function getStockUnitLabel(product: Product): string {
  return isTileProduct(product) ? 'PCS' : UNIT_LABELS[product.unit]
}

/** Units a user can enter when adjusting or selling this product. */
export function getAllowedStockUnits(product: Product): ProductUnit[] {
  if (isTileProduct(product)) {
    return ['box', 'piece', 'sqft', 'sqm']
  }
  return [product.unit]
}

/**
 * Converts a quantity entered in `unit` into stock base units. Tiles use the
 * product's own pieces-per-box and sqft-per-box conversion, never a global one.
 */
export function toBaseQuantity(
  product: Product,
  quantity: number,
  unit: ProductUnit,
): number {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error('Quantity must be greater than zero.')
  }

  if (isTileProduct(product) && product.tileSpec) {
    const config = getTileConversion(product.tileSpec)
    const tileUnit =
      unit === 'sqm' || unit === 'sqft' || unit === 'piece' ? unit : 'box'
    return Number(toPieces(quantity, tileUnit, config).toFixed(2))
  }

  if (unit !== product.unit) {
    throw new Error(
      `This product is stocked in ${UNIT_LABELS[product.unit]}. Enter the quantity in ${UNIT_LABELS[product.unit]}.`,
    )
  }
  return Number(quantity.toFixed(2))
}

/** Converts a base stock quantity into another allowed unit. */
export function fromBaseQuantity(
  product: Product,
  baseQuantity: number,
  unit: ProductUnit,
): number {
  if (isTileProduct(product) && product.tileSpec) {
    const config = getTileConversion(product.tileSpec)
    const tileUnit =
      unit === 'sqm' || unit === 'sqft' || unit === 'piece' ? unit : 'box'
    return Number(fromPieces(baseQuantity, tileUnit, config).toFixed(2))
  }
  return baseQuantity
}

/** Human stock label, e.g. "120 BOX + 2 PCS" for tiles or "64 PCS" otherwise. */
export function formatStockQuantity(product: Product, baseQuantity: number): string {
  if (isTileProduct(product) && product.tileSpec) {
    return formatTileStock(baseQuantity, getTileConversion(product.tileSpec))
  }
  return `${formatNumber(baseQuantity)} ${UNIT_LABELS[product.unit]}`
}

export function getTileStockBreakdown(product: Product, baseQuantity: number) {
  if (!isTileProduct(product) || !product.tileSpec) {
    return null
  }
  return splitPiecesIntoBoxes(baseQuantity, getTileConversion(product.tileSpec))
}

export function getAvailableQuantity(
  lots: readonly InventoryLot[],
  productId: string,
): number {
  return lots
    .filter((lot) => lot.productId === productId)
    .reduce((total, lot) => total + lot.quantity, 0)
}

export function getStockStatus(available: number, reorderLevel: number): StockStatus {
  if (available <= 0) return 'out-of-stock'
  if (available <= reorderLevel) return 'low'
  return 'in-stock'
}

export function getStockStatusLabel(status: StockStatus): string {
  switch (status) {
    case 'in-stock':
      return 'In stock'
    case 'low':
      return 'Low stock'
    case 'out-of-stock':
      return 'Out of stock'
  }
}

export type { UnitCode }
