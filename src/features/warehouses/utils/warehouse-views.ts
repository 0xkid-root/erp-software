import type { InventoryLot } from '@/features/inventory/types/inventory.types'
import type { Product } from '@/features/products/types/product.types'

import type { Warehouse } from '../types/warehouse.types'

export interface WarehouseView extends Warehouse {
  productCount: number
  lotCount: number
  stockValue: number
}

/**
 * Stock summary per warehouse derived from inventory lots so the warehouse
 * module never stores its own stock counters.
 */
export function buildWarehouseViews(
  warehouses: readonly Warehouse[],
  lots: readonly InventoryLot[],
  products: readonly Product[],
): WarehouseView[] {
  const productById = new Map(products.map((product) => [product.id, product]))

  return warehouses.map((warehouse) => {
    const warehouseLots = lots.filter((lot) => lot.warehouseId === warehouse.id)
    const productIds = new Set(warehouseLots.map((lot) => lot.productId))
    const stockValue = warehouseLots.reduce((sum, lot) => {
      const product = productById.get(lot.productId)
      return sum + lot.quantity * (product?.purchasePrice ?? 0)
    }, 0)

    return {
      ...warehouse,
      productCount: productIds.size,
      lotCount: warehouseLots.length,
      stockValue: Math.round(stockValue * 100) / 100,
    }
  })
}
