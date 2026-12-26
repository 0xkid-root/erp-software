import type { Identifier } from '@/common/types'
import type { SanitarywareProductSpec } from '@/industries/tiles-sanitaryware/sanitaryware'
import type { TileProductSpec } from '@/industries/tiles-sanitaryware/tiles'

export type ProductUnit = 'box' | 'piece' | 'sqft' | 'sqm' | 'set'

export type ProductType = 'tile' | 'sanitaryware' | 'bath-fitting' | 'adhesive'

export type ProductStatus = 'active' | 'inactive' | 'discontinued'

export interface ProductVariant {
  id: Identifier
  name: string
  sku: string
  finish?: string
  size?: string
  sellingPrice?: number
}

/**
 * Common product model. Industry-specific attributes stay in the separate
 * `tileSpec` / `sanitarywareSpec` extensions so common code never depends on
 * Tiles & Sanitaryware fields.
 */
export interface Product {
  id: Identifier
  name: string
  sku: string
  barcode: string
  brand: string
  categoryId: Identifier
  description: string
  /** Local path under /public or an external URL; empty renders an initials tile. */
  imageUrl: string
  productType: ProductType
  unit: ProductUnit
  purchasePrice: number
  sellingPrice: number
  mrp: number
  gstRate: number
  hsnCode: string
  status: ProductStatus
  /** Reorder threshold in stock base units (PCS for tiles, product unit otherwise). */
  reorderLevel: number
  variants: ProductVariant[]
  tileSpec?: TileProductSpec
  sanitarywareSpec?: SanitarywareProductSpec
  createdAt: string
  updatedAt: string
}

export interface ProductInput {
  name: string
  sku: string
  barcode: string
  brand: string
  categoryId: Identifier
  description: string
  imageUrl: string
  productType: ProductType
  unit: ProductUnit
  purchasePrice: number
  sellingPrice: number
  mrp: number
  gstRate: number
  hsnCode: string
  status: ProductStatus
  reorderLevel: number
  tileSpec?: TileProductSpec
  sanitarywareSpec?: SanitarywareProductSpec
}
