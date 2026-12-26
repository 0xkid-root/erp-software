import { mockDb } from '@/mocks/db'
import { formatDocumentNumber, takeDocumentNumber } from '@/mocks/numbering'
import { createMockId } from '@/services/mock-store'
import type { MockDatabase } from '@/mocks/db'

import type { StockTransfer, StockTransferInput } from '../types/warehouse.types'
import { findLot, recordStockMovement } from '@/features/inventory/services/stock-ledger'

function roundQty(value: number): number {
  return Math.round(value * 100) / 100
}

function validateTransfer(draft: MockDatabase, input: StockTransferInput) {
  const source = draft.warehouses.find((item) => item.id === input.sourceWarehouseId)
  const destination = draft.warehouses.find((item) => item.id === input.destinationWarehouseId)
  if (!source) throw new Error('Select a source warehouse.')
  if (!destination) throw new Error('Select a destination warehouse.')
  if (source.id === destination.id) {
    throw new Error('Source and destination warehouses must be different.')
  }
  if (source.status !== 'active' || destination.status !== 'active') {
    throw new Error('Both warehouses must be active to move stock.')
  }
  if (input.items.length === 0) {
    throw new Error('Add at least one stock item to the transfer.')
  }
  for (const item of input.items) {
    if (!item.lotId) throw new Error('Select a source stock lot for every item.')
    if (!Number.isFinite(item.quantity) || item.quantity <= 0) {
      throw new Error('Transfer quantity must be greater than zero for every item.')
    }
    const lot = draft.inventoryLots.find((candidate) => candidate.id === item.lotId)
    if (!lot) throw new Error('A selected source stock lot no longer exists.')
    if (lot.productId !== item.productId) {
      throw new Error('The selected lot does not belong to the chosen product.')
    }
    if (lot.warehouseId !== source.id) {
      throw new Error('The selected lot is not in the source warehouse.')
    }
    const available = roundQty(lot.quantity - (lot.reservedQuantity ?? 0))
    if (item.quantity > available + 0.0001) {
      throw new Error(
        `This lot has ${available} unreserved units available to transfer (${lot.reservedQuantity ?? 0} reserved).`,
      )
    }
  }
  const seen = new Set<string>()
  for (const item of input.items) {
    if (seen.has(item.lotId)) {
      throw new Error('Each stock lot can appear only once in a transfer.')
    }
    seen.add(item.lotId)
  }
}

/** Deducts transferred quantities from source lots and records transfer-out movements. */
function dispatchStock(draft: MockDatabase, transfer: StockTransfer) {
  const source = draft.warehouses.find((item) => item.id === transfer.sourceWarehouseId)
  const now = new Date().toISOString()

  for (const item of transfer.items) {
    const lot = draft.inventoryLots.find((candidate) => candidate.id === item.lotId)
    if (!lot) throw new Error('A source stock lot no longer exists.')
    if (lot.quantity + 0.0001 < item.quantity) {
      throw new Error(
        `Lot ${lot.shadeCode ?? ''}/${lot.caliberCode ?? ''} has only ${lot.quantity} in stock.`,
      )
    }
    const reserved = lot.reservedQuantity ?? 0
    if (roundQty(lot.quantity - item.quantity) + 0.0001 < reserved) {
      throw new Error(
        `Lot ${lot.shadeCode ?? ''}/${lot.caliberCode ?? ''} has ${reserved} reserved units that cannot be transferred. Release the reservation first.`,
      )
    }
    const product = draft.products.find((candidate) => candidate.id === item.productId)
    if (!product) throw new Error('A product in this transfer no longer exists.')

    lot.quantity = roundQty(lot.quantity - item.quantity)
    lot.updatedAt = now
    recordStockMovement(draft, {
      date: transfer.transferDate,
      type: 'transfer-out',
      product,
      warehouseId: transfer.sourceWarehouseId,
      quantity: item.quantity,
      shadeCode: lot.shadeCode,
      caliberCode: lot.caliberCode,
      batchNumber: lot.batchNumber,
      reference: transfer.transferNumber,
      notes: `Stock transfer to ${draft.warehouses.find((item) => item.id === transfer.destinationWarehouseId)?.name ?? 'destination warehouse'}${source ? ` from ${source.name}` : ''}`,
    })
  }
}

function receiveStock(draft: MockDatabase, transfer: StockTransfer) {
  const now = new Date().toISOString()
  for (const item of transfer.items) {
    const product = draft.products.find((candidate) => candidate.id === item.productId)
    if (!product) throw new Error('A product in this transfer no longer exists.')

    const identity = {
      productId: item.productId,
      warehouseId: transfer.destinationWarehouseId,
      shadeCode: item.shadeCode,
      caliberCode: item.caliberCode,
      batchNumber: item.batchNumber,
    }
    let destinationLot = findLot(draft, identity)
    if (destinationLot) {
      destinationLot.quantity = roundQty(destinationLot.quantity + item.quantity)
      destinationLot.updatedAt = now
    } else {
      destinationLot = {
        id: createMockId('lot'),
        ...identity,
        quantity: roundQty(item.quantity),
        reorderLevel: product.reorderLevel,
        updatedAt: now,
      }
      draft.inventoryLots.push(destinationLot)
    }

    recordStockMovement(draft, {
      date: transfer.transferDate,
      type: 'transfer-in',
      product,
      warehouseId: transfer.destinationWarehouseId,
      quantity: item.quantity,
      shadeCode: item.shadeCode,
      caliberCode: item.caliberCode,
      batchNumber: item.batchNumber,
      reference: transfer.transferNumber,
      notes: `Stock transfer received from ${draft.warehouses.find((item) => item.id === transfer.sourceWarehouseId)?.name ?? 'source warehouse'}`,
    })
  }
}

export function previewTransferNumber(transferDate: string): string {
  const state = mockDb.getSnapshot()
  return formatDocumentNumber(
    state.settings.numbering.transferPrefix,
    transferDate,
    state.sequences.transfer,
  )
}

/**
 * Stock transfer service with statuses Draft → In Transit → Received
 * (or Cancelled). Dispatching removes stock from the source lot; receiving
 * creates or merges a matching destination lot so shade and caliber are kept.
 */
export const stockTransferService = {
  async create(input: StockTransferInput): Promise<StockTransfer> {
    const now = new Date().toISOString()
    let created: StockTransfer | undefined

    mockDb.mutate((draft) => {
      validateTransfer(draft, input)
      const transferNumber =
        takeDocumentNumber(
          draft,
          'transfer',
          draft.settings.numbering.transferPrefix,
          input.transferDate,
        )

      const transfer: StockTransfer = {
        id: createMockId('trf'),
        transferNumber,
        sourceWarehouseId: input.sourceWarehouseId,
        destinationWarehouseId: input.destinationWarehouseId,
        transferDate: input.transferDate,
        status: 'draft',
        items: input.items,
        notes: input.notes.trim(),
        createdAt: now,
        updatedAt: now,
      }

      if (input.status === 'in-transit') {
        dispatchStock(draft, transfer)
        transfer.status = 'in-transit'
      }

      draft.stockTransfers.unshift(transfer)
      created = transfer
    })

    if (!created) throw new Error('Stock transfer could not be saved.')
    return created
  },

  async dispatch(id: string): Promise<StockTransfer> {
    let updated: StockTransfer | undefined
    mockDb.mutate((draft) => {
      const index = draft.stockTransfers.findIndex((item) => item.id === id)
      if (index === -1) throw new Error('Stock transfer not found.')
      const transfer = draft.stockTransfers[index]
      if (transfer.status !== 'draft') {
        throw new Error('Only draft transfers can be dispatched.')
      }
      dispatchStock(draft, transfer)
      draft.stockTransfers[index] = {
        ...transfer,
        status: 'in-transit',
        updatedAt: new Date().toISOString(),
      }
      updated = draft.stockTransfers[index]
    })
    if (!updated) throw new Error('Transfer dispatch failed.')
    return updated
  },

  async receive(id: string): Promise<StockTransfer> {
    let updated: StockTransfer | undefined
    mockDb.mutate((draft) => {
      const index = draft.stockTransfers.findIndex((item) => item.id === id)
      if (index === -1) throw new Error('Stock transfer not found.')
      const transfer = draft.stockTransfers[index]
      if (transfer.status !== 'in-transit') {
        throw new Error('Only in-transit transfers can be marked received.')
      }
      receiveStock(draft, transfer)
      draft.stockTransfers[index] = {
        ...transfer,
        status: 'received',
        updatedAt: new Date().toISOString(),
      }
      updated = draft.stockTransfers[index]
    })
    if (!updated) throw new Error('Transfer receipt failed.')
    return updated
  },

  async cancel(id: string): Promise<StockTransfer> {
    let updated: StockTransfer | undefined
    mockDb.mutate((draft) => {
      const index = draft.stockTransfers.findIndex((item) => item.id === id)
      if (index === -1) throw new Error('Stock transfer not found.')
      const transfer = draft.stockTransfers[index]
      if (transfer.status === 'received') {
        throw new Error('Received transfers cannot be cancelled.')
      }
      if (transfer.status === 'cancelled') {
        throw new Error('This transfer is already cancelled.')
      }

      if (transfer.status === 'in-transit') {
        // Return the stock to the source lots before cancelling.
        const now = new Date().toISOString()
        for (const item of transfer.items) {
          const lot = draft.inventoryLots.find((candidate) => candidate.id === item.lotId)
          const product = draft.products.find((candidate) => candidate.id === item.productId)
          if (!lot || !product) continue
          lot.quantity = roundQty(lot.quantity + item.quantity)
          lot.updatedAt = now
          recordStockMovement(draft, {
            date: now.slice(0, 10),
            type: 'transfer-in',
            product,
            warehouseId: transfer.sourceWarehouseId,
            quantity: item.quantity,
            shadeCode: item.shadeCode,
            caliberCode: item.caliberCode,
            batchNumber: item.batchNumber,
            reference: transfer.transferNumber,
            notes: 'Transfer cancelled — stock returned to source warehouse',
          })
        }
      }

      draft.stockTransfers[index] = {
        ...transfer,
        status: 'cancelled',
        updatedAt: new Date().toISOString(),
      }
      updated = draft.stockTransfers[index]
    })
    if (!updated) throw new Error('Transfer cancellation failed.')
    return updated
  },
}
