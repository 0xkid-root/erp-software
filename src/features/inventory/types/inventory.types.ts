import type { Identifier } from '@/common/types'
import type { ProductUnit } from '@/features/products/types/product.types'

export type StockMovementType =
  | 'opening'
  | 'purchase'
  | 'sale'
  | 'adjustment-increase'
  | 'adjustment-decrease'
  | 'damage'
  | 'transfer-out'
  | 'transfer-in'
  | 'return'

/**
 * A stock balance for one product + warehouse + shade + caliber + batch.
 * Tiles and other tiles-like stock is never merged across shades or calibers,
 * so each incompatible combination stays in its own lot.
 *
 * `quantity` is always in stock base units: PCS for tiles (converted with the
 * tile's own pieces-per-box / sqft-per-box configuration), otherwise the
 * product's configured selling unit (PCS, SET, ...).
 */
export interface InventoryLot {
  id: Identifier
  productId: Identifier
  warehouseId: Identifier
  shadeCode: string | null
  caliberCode: string | null
  batchNumber: string | null
  quantity: number
  /** Quantity held for confirmed orders; not available for counter sale. */
  reservedQuantity?: number
  reorderLevel: number
  updatedAt: string
}

export interface StockMovement {
  id: Identifier
  date: string
  type: StockMovementType
  productId: Identifier
  productName: string
  sku: string
  warehouseId: Identifier
  quantity: number
  unitLabel: string
  shadeCode: string | null
  caliberCode: string | null
  batchNumber: string | null
  reference: string
  notes: string
  createdAt: string
}

export type StockAdjustmentType = 'increase' | 'decrease' | 'damage'

export interface StockAdjustment {
  id: Identifier
  adjustmentNumber: string
  date: string
  warehouseId: Identifier
  productId: Identifier
  lotId: Identifier | null
  adjustmentType: StockAdjustmentType
  /** Quantity as entered by the user, in `inputUnit`. */
  quantity: number
  inputUnit: ProductUnit
  /** Quantity actually applied to stock base units (pieces for tiles). */
  baseQuantity: number
  shadeCode: string | null
  caliberCode: string | null
  batchNumber: string | null
  reason: string
  notes: string
  createdAt: string
}

export interface StockAdjustmentInput {
  date: string
  warehouseId: Identifier
  productId: Identifier
  lotId: Identifier | null
  adjustmentType: StockAdjustmentType
  quantity: number
  inputUnit: ProductUnit
  shadeCode: string
  caliberCode: string
  batchNumber: string
  reason: string
  notes: string
}

export const STOCK_MOVEMENT_LABELS: Record<StockMovementType, string> = {
  opening: 'Opening stock',
  purchase: 'Purchase received',
  sale: 'Sale / delivery',
  'adjustment-increase': 'Adjustment increase',
  'adjustment-decrease': 'Adjustment decrease',
  damage: 'Damaged stock',
  'transfer-out': 'Transfer out',
  'transfer-in': 'Transfer in',
  return: 'Customer return',
}
