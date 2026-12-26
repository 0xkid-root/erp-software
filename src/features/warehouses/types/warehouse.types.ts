import type { Identifier } from '@/common/types'

export type WarehouseStatus = 'active' | 'inactive'

export interface Warehouse {
  id: Identifier
  name: string
  code: string
  address: string
  city: string
  state: string
  contactPerson: string
  mobile: string
  status: WarehouseStatus
  isPrimary: boolean
  createdAt: string
  updatedAt: string
}

export type WarehouseInput = Omit<Warehouse, 'id' | 'createdAt' | 'updatedAt'>

export type StockTransferStatus = 'draft' | 'in-transit' | 'received' | 'cancelled'

export interface StockTransferItem {
  id: string
  productId: string
  /** Source lot the stock is taken from; keeps shade/caliber/batch intact. */
  lotId: string
  /** Quantity in stock base units (PCS for tiles). */
  quantity: number
  shadeCode: string | null
  caliberCode: string | null
  batchNumber: string | null
}

export interface StockTransfer {
  id: Identifier
  transferNumber: string
  sourceWarehouseId: Identifier
  destinationWarehouseId: Identifier
  transferDate: string
  status: StockTransferStatus
  items: StockTransferItem[]
  notes: string
  createdAt: string
  updatedAt: string
}

export interface StockTransferInput {
  sourceWarehouseId: Identifier
  destinationWarehouseId: Identifier
  transferDate: string
  items: StockTransferItem[]
  notes: string
  status: 'draft' | 'in-transit'
}

export const STOCK_TRANSFER_STATUS_LABELS: Record<StockTransferStatus, string> = {
  draft: 'Draft',
  'in-transit': 'In Transit',
  received: 'Received',
  cancelled: 'Cancelled',
}
