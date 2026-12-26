import type { MockDatabase } from '@/mocks/db'
import type { Purchase } from '@/features/purchases/types/purchase.types'
import type { Product } from '@/features/products/types/product.types'
import { createMockId } from '@/services/mock-store'

import type {
  InventoryLot,
  StockMovement,
  StockMovementType,
} from '../types/inventory.types'
import {
  getStockUnitLabel,
  isTileProduct,
  toBaseQuantity,
} from '../utils/stock-units'

/**
 * Stock ledger helpers that run inside a mock database mutation recipe. They
 * are the single integration point every module uses to move stock, so
 * inventory balances, lot separation and movement history stay consistent.
 */

export interface LotIdentity {
  productId: string
  warehouseId: string
  shadeCode: string | null
  caliberCode: string | null
  batchNumber: string | null
}

function roundQty(value: number): number {
  return Math.round(value * 100) / 100
}

export function getPrimaryWarehouseId(draft: MockDatabase): string {
  const primary =
    draft.warehouses.find((warehouse) => warehouse.isPrimary && warehouse.status === 'active') ??
    draft.warehouses.find((warehouse) => warehouse.status === 'active') ??
    draft.warehouses[0]
  if (!primary) {
    throw new Error('No active warehouse is configured. Add a warehouse before moving stock.')
  }
  return primary.id
}

export function findLot(draft: MockDatabase, identity: LotIdentity): InventoryLot | undefined {
  return draft.inventoryLots.find(
    (lot) =>
      lot.productId === identity.productId &&
      lot.warehouseId === identity.warehouseId &&
      (lot.shadeCode ?? null) === identity.shadeCode &&
      (lot.caliberCode ?? null) === identity.caliberCode &&
      (lot.batchNumber ?? null) === identity.batchNumber,
  )
}

export function addStockToLot(
  draft: MockDatabase,
  identity: LotIdentity,
  quantity: number,
  reorderLevel: number,
): InventoryLot {
  const now = new Date().toISOString()
  const existing = findLot(draft, identity)

  if (existing) {
    existing.quantity = roundQty(existing.quantity + quantity)
    existing.updatedAt = now
    return existing
  }

  const lot: InventoryLot = {
    id: createMockId('lot'),
    ...identity,
    quantity: roundQty(quantity),
    reorderLevel,
    updatedAt: now,
  }
  draft.inventoryLots.push(lot)
  return lot
}

export function recordStockMovement(
  draft: MockDatabase,
  input: {
    date: string
    type: StockMovementType
    product: Product
    warehouseId: string
    quantity: number
    shadeCode: string | null
    caliberCode: string | null
    batchNumber: string | null
    reference: string
    notes: string
  },
): StockMovement {
  const movement: StockMovement = {
    id: createMockId('mv'),
    date: input.date,
    type: input.type,
    productId: input.product.id,
    productName: input.product.name,
    sku: input.product.sku,
    warehouseId: input.warehouseId,
    quantity: roundQty(input.quantity),
    unitLabel: getStockUnitLabel(input.product),
    shadeCode: input.shadeCode,
    caliberCode: input.caliberCode,
    batchNumber: input.batchNumber,
    reference: input.reference,
    notes: input.notes,
    createdAt: new Date().toISOString(),
  }
  draft.stockMovements.unshift(movement)
  return movement
}

/**
 * Confirmed purchases add stock to the primary warehouse. Tile lots are
 * created as an `UNASSIGNED` shade/caliber lot per batch so they are never
 * merged with shade-tagged lots — a putaway adjustment can tag them later.
 */
export function receivePurchaseIntoStock(draft: MockDatabase, purchase: Purchase): void {
  if (purchase.stockApplied) return

  const warehouseId = getPrimaryWarehouseId(draft)
  const batchNumber = purchase.supplierInvoiceNumber.trim() || purchase.purchaseNumber

  for (const line of purchase.items) {
    const product = draft.products.find((item) => item.id === line.productId)
    if (!product) {
      throw new Error(`Product ${line.productName || line.productId} no longer exists in the catalogue.`)
    }

    const baseQuantity = toBaseQuantity(product, line.quantity, line.unit)
    const tile = isTileProduct(product)
    const identity: LotIdentity = {
      productId: product.id,
      warehouseId,
      shadeCode: tile ? 'UNASSIGNED' : null,
      caliberCode: tile ? 'UNASSIGNED' : null,
      batchNumber,
    }

    addStockToLot(draft, identity, baseQuantity, product.reorderLevel)
    recordStockMovement(draft, {
      date: purchase.purchaseDate,
      type: 'purchase',
      product,
      warehouseId,
      quantity: baseQuantity,
      shadeCode: identity.shadeCode,
      caliberCode: identity.caliberCode,
      batchNumber,
      reference: purchase.purchaseNumber,
      notes: `Purchase received from ${purchase.supplierInvoiceNumber || 'supplier bill'} · stock applied in mock inventory`,
    })
  }

  purchase.stockApplied = true
}

/**
 * Issues stock for a sale from the primary warehouse, consuming lots in a
 * deterministic order and recording one movement per lot consumed.
 */
export function issueStockForSale(
  draft: MockDatabase,
  input: {
    product: Product
    quantityBase: number
    reference: string
    date: string
    notes: string
  },
): void {
  const warehouseId = getPrimaryWarehouseId(draft)
  const { product } = input
  let remaining = roundQty(input.quantityBase)

  if (remaining <= 0) return

  // Reserved lots (customer holds / counter reservations) are never issued to a sale.
  const sellableQuantity = (lot: InventoryLot) => roundQty(lot.quantity - (lot.reservedQuantity ?? 0))
  const lots = draft.inventoryLots
    .filter(
      (lot) =>
        lot.productId === product.id && lot.warehouseId === warehouseId && sellableQuantity(lot) > 0,
    )
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt) || a.id.localeCompare(b.id))

  const available = roundQty(lots.reduce((sum, lot) => sum + sellableQuantity(lot), 0))
  if (available + 0.0001 < remaining) {
    const warehouseName =
      draft.warehouses.find((warehouse) => warehouse.id === warehouseId)?.name ?? 'primary warehouse'
    const reserved = roundQty(
      lots.reduce((sum, lot) => sum + (lot.reservedQuantity ?? 0), 0),
    )
    throw new Error(
      `Insufficient stock for ${product.name} at ${warehouseName}. Available ${available} ${getStockUnitLabel(product)}${reserved > 0 ? ` (${reserved} reserved)` : ''}, required ${remaining}.`,
    )
  }

  const now = new Date().toISOString()
  for (const lot of lots) {
    if (remaining <= 0) break
    const take = roundQty(Math.min(sellableQuantity(lot), remaining))
    lot.quantity = roundQty(lot.quantity - take)
    lot.updatedAt = now
    remaining = roundQty(remaining - take)

    recordStockMovement(draft, {
      type: 'sale',
      date: input.date,
      product,
      warehouseId,
      quantity: take,
      shadeCode: lot.shadeCode,
      caliberCode: lot.caliberCode,
      batchNumber: lot.batchNumber,
      reference: input.reference,
      notes: input.notes,
    })
  }
}
