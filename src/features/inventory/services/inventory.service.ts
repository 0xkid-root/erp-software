import { mockDb } from '@/mocks/db'
import { takeDocumentNumber } from '@/mocks/numbering'
import { createMockId } from '@/services/mock-store'

import type {
  InventoryLot,
  StockAdjustment,
  StockAdjustmentInput,
} from '../types/inventory.types'
import {
  addStockToLot,
  findLot,
  recordStockMovement,
  type LotIdentity,
} from './stock-ledger'
import { isTileProduct, toBaseQuantity } from '../utils/stock-units'

function roundQty(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * Inventory service — mock-backed. Stock adjustments and counter sales
 * immediately update the lot balances and append to the movement history.
 */
export const inventoryService = {
  async adjustStock(input: StockAdjustmentInput): Promise<StockAdjustment> {
    const now = new Date().toISOString()
    let created: StockAdjustment | undefined

    mockDb.mutate((draft) => {
      const product = draft.products.find((item) => item.id === input.productId)
      if (!product) throw new Error('Select a product to adjust.')
      const warehouse = draft.warehouses.find((item) => item.id === input.warehouseId)
      if (!warehouse) throw new Error('Select a warehouse.')
      if (!input.reason.trim()) throw new Error('Enter a reason for the adjustment.')

      const baseQuantity = toBaseQuantity(product, input.quantity, input.inputUnit)
      const tile = isTileProduct(product)
      const identity: LotIdentity = {
        productId: product.id,
        warehouseId: warehouse.id,
        shadeCode: tile ? input.shadeCode.trim() || 'UNASSIGNED' : null,
        caliberCode: tile ? input.caliberCode.trim() || 'UNASSIGNED' : null,
        batchNumber: input.batchNumber.trim() || null,
      }

      let lot: InventoryLot | undefined
      let movementType: 'adjustment-increase' | 'adjustment-decrease' | 'damage'

      if (input.adjustmentType === 'increase') {
        lot = input.lotId
          ? draft.inventoryLots.find((item) => item.id === input.lotId)
          : findLot(draft, identity)
        if (input.lotId && !lot) {
          throw new Error('The selected stock lot no longer exists.')
        }
        if (lot && (lot.productId !== product.id || lot.warehouseId !== warehouse.id)) {
          throw new Error('The selected lot does not belong to this product and warehouse.')
        }
        lot = lot ?? addStockToLot(draft, identity, 0, product.reorderLevel)
        lot.quantity = roundQty(lot.quantity + baseQuantity)
        lot.updatedAt = now
        movementType = 'adjustment-increase'
      } else {
        lot = input.lotId
          ? draft.inventoryLots.find((item) => item.id === input.lotId)
          : findLot(draft, identity)
        if (!lot) {
          throw new Error(
            'Select a stock lot to reduce. Stock reductions must target an existing lot so shades and calibers are never mixed.',
          )
        }
        if (lot.productId !== product.id || lot.warehouseId !== warehouse.id) {
          throw new Error('The selected lot does not belong to this product and warehouse.')
        }
        if (lot.quantity + 0.0001 < baseQuantity) {
          throw new Error(
            `The selected lot only has ${lot.quantity} in stock. Reduce the quantity or pick another lot.`,
          )
        }
        const reserved = lot.reservedQuantity ?? 0
        if (roundQty(lot.quantity - baseQuantity) + 0.0001 < reserved) {
          throw new Error(
            `This reduction would eat into ${reserved} reserved units on the lot. Release the reservation first.`,
          )
        }
        lot.quantity = roundQty(lot.quantity - baseQuantity)
        lot.updatedAt = now
        movementType = input.adjustmentType === 'damage' ? 'damage' : 'adjustment-decrease'
      }

      const adjustmentNumber = takeDocumentNumber(
        draft,
        'adjustment',
        draft.settings.numbering.adjustmentPrefix,
        input.date,
      )

      recordStockMovement(draft, {
        date: input.date,
        type: movementType,
        product,
        warehouseId: warehouse.id,
        quantity: baseQuantity,
        shadeCode: lot.shadeCode,
        caliberCode: lot.caliberCode,
        batchNumber: lot.batchNumber,
        reference: adjustmentNumber,
        notes: `${input.reason.trim()}${input.notes.trim() ? ` · ${input.notes.trim()}` : ''}`,
      })

      const adjustment: StockAdjustment = {
        id: createMockId('adj'),
        adjustmentNumber,
        date: input.date,
        warehouseId: warehouse.id,
        productId: product.id,
        lotId: lot.id,
        adjustmentType: input.adjustmentType,
        quantity: input.quantity,
        inputUnit: input.inputUnit,
        baseQuantity,
        shadeCode: lot.shadeCode,
        caliberCode: lot.caliberCode,
        batchNumber: lot.batchNumber,
        reason: input.reason.trim(),
        notes: input.notes.trim(),
        createdAt: now,
      }
      draft.stockAdjustments.unshift(adjustment)
      created = adjustment
    })

    if (!created) {
      throw new Error('Stock adjustment could not be saved.')
    }
    return created
  },

  /**
   * Counter sale from the Tiles management screen: converts any sell unit
   * (box / piece / sqft / sqm) to pieces, deducts a specific shade-caliber lot
   * and records the sale movement.
   */
  async recordCounterSale(input: {
    productId: string
    lotId: string
    unit: 'box' | 'piece' | 'sqft' | 'sqm'
    quantity: number
    customerName: string
    date: string
  }): Promise<void> {
    mockDb.mutate((draft) => {
      const product = draft.products.find((item) => item.id === input.productId)
      if (!product) throw new Error('Product not found.')
      if (!isTileProduct(product)) {
        throw new Error('Counter unit conversion sales are only supported for tile products.')
      }
      const lot = draft.inventoryLots.find((item) => item.id === input.lotId)
      if (!lot || lot.productId !== product.id) {
        throw new Error('Select a stock lot for this tile.')
      }
      const warehouse = draft.warehouses.find((item) => item.id === lot.warehouseId)
      const baseQuantity = toBaseQuantity(product, input.quantity, input.unit)
      const available = roundQty(lot.quantity - (lot.reservedQuantity ?? 0))
      if (available + 0.0001 < baseQuantity) {
        throw new Error(
          `This shade/caliber lot has ${available} PCS available to sell (${lot.reservedQuantity ?? 0} PCS reserved).`,
        )
      }

      lot.quantity = roundQty(lot.quantity - baseQuantity)
      lot.updatedAt = new Date().toISOString()

      recordStockMovement(draft, {
        date: input.date,
        type: 'sale',
        product,
        warehouseId: lot.warehouseId,
        quantity: baseQuantity,
        shadeCode: lot.shadeCode,
        caliberCode: lot.caliberCode,
        batchNumber: lot.batchNumber,
        reference: 'COUNTER-SALE',
        notes: `Counter sale · ${input.quantity} ${input.unit.toUpperCase()}${input.customerName.trim() ? ` to ${input.customerName.trim()}` : ''} · ${warehouse?.name ?? 'warehouse'}`,
      })
    })
  },

  /** Reserves stock on a lot for a confirmed order or customer hold. */
  async setLotReservation(lotId: string, reservedQuantity: number): Promise<void> {
    mockDb.mutate((draft) => {
      const lot = draft.inventoryLots.find((item) => item.id === lotId)
      if (!lot) throw new Error('Stock lot not found.')
      if (!Number.isFinite(reservedQuantity) || reservedQuantity < 0) {
        throw new Error('Reserved quantity cannot be negative.')
      }
      const rounded = roundQty(reservedQuantity)
      if (rounded > lot.quantity) {
        throw new Error(
          `Reserved quantity cannot exceed the lot balance of ${lot.quantity}.`,
        )
      }
      lot.reservedQuantity = rounded === 0 ? undefined : rounded
      lot.updatedAt = new Date().toISOString()
    })
  },
}
