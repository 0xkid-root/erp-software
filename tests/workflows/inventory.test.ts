import { beforeEach, describe, expect, it } from 'vitest'

import { inventoryService } from '@/features/inventory/services/inventory.service'
import { stockTransferService } from '@/features/warehouses/services/stock-transfer.service'
import type { StockAdjustmentInput } from '@/features/inventory/types/inventory.types'
import type { StockTransferItem } from '@/features/warehouses/types/warehouse.types'

import { lotBalance, movementCount, resetDb, snapshot } from '../helpers'

beforeEach(resetDb)

const TODAY = '2026-12-26'

function adjustment(overrides: Partial<StockAdjustmentInput> = {}): StockAdjustmentInput {
  return {
    date: TODAY,
    warehouseId: 'wh_main',
    productId: 'prd_001',
    lotId: 'lot_001_1',
    adjustmentType: 'increase',
    quantity: 1,
    inputUnit: 'box',
    shadeCode: '',
    caliberCode: '',
    batchNumber: '',
    reason: 'Cycle count correction',
    notes: '',
    ...overrides,
  }
}

function transferItem(lotId: string, quantity: number, overrides: Partial<StockTransferItem> = {}): StockTransferItem {
  const lot = snapshot().inventoryLots.find((item) => item.id === lotId)
  if (!lot) throw new Error(`Missing lot ${lotId}`)
  return {
    id: `trf_item_${lotId}_${quantity}`,
    productId: lot.productId,
    lotId,
    quantity,
    shadeCode: lot.shadeCode,
    caliberCode: lot.caliberCode,
    batchNumber: lot.batchNumber,
    ...overrides,
  }
}

describe('stock adjustments', () => {
  it('increases a specific lot in the entered unit and records base-unit movement', async () => {
    const before = lotBalance('lot_001_1')
    const adjustmentRecord = await inventoryService.adjustStock(adjustment({ quantity: 2, inputUnit: 'box' }))

    // 2 BOX × 4 PCS per box = 8 PCS.
    expect(lotBalance('lot_001_1')).toBe(before + 8)
    expect(adjustmentRecord.baseQuantity).toBe(8)
    expect(adjustmentRecord.adjustmentNumber).toMatch(/^ADJ-2026-\d{4}$/)

    const movement = snapshot().stockMovements.find(
      (item) => item.reference === adjustmentRecord.adjustmentNumber,
    )
    expect(movement).toMatchObject({
      type: 'adjustment-increase',
      quantity: 8,
      productId: 'prd_001',
      warehouseId: 'wh_main',
      shadeCode: 'SH-101',
      caliberCode: 'CAL-02',
    })
  })

  it('reduces or damages an existing lot and never leaves negative stock', async () => {
    const before = lotBalance('lot_001_1')
    await inventoryService.adjustStock(
      adjustment({ adjustmentType: 'decrease', quantity: 4, inputUnit: 'piece' }),
    )
    expect(lotBalance('lot_001_1')).toBe(before - 4)

    await inventoryService.adjustStock(
      adjustment({ adjustmentType: 'damage', quantity: 1, inputUnit: 'sqft' }),
    )
    // 1 sqft = 0.25 PCS at 16 sqft per 4-piece box.
    expect(lotBalance('lot_001_1')).toBe(before - 4.25)
    const damage = snapshot().stockMovements[0]
    expect(damage.type).toBe('damage')
    expect(damage.quantity).toBe(0.25)

    await expect(
      inventoryService.adjustStock(adjustment({ adjustmentType: 'decrease', quantity: 10000 })),
    ).rejects.toThrow(/only has/i)
    await expect(
      inventoryService.adjustStock(adjustment({ adjustmentType: 'decrease', lotId: null })),
    ).rejects.toThrow(/must target an existing lot/i)
  })

  it('validates quantity, reason, lot ownership and reserved stock', async () => {
    await expect(inventoryService.adjustStock(adjustment({ quantity: 0 }))).rejects.toThrow(
      /greater than zero/i,
    )
    await expect(inventoryService.adjustStock(adjustment({ quantity: -3 }))).rejects.toThrow(
      /greater than zero/i,
    )
    await expect(inventoryService.adjustStock(adjustment({ reason: '  ' }))).rejects.toThrow(/reason/i)
    await expect(inventoryService.adjustStock(adjustment({ lotId: 'lot_002_1' }))).rejects.toThrow(
      /does not belong/i,
    )
    await expect(
      inventoryService.adjustStock(
        adjustment({ warehouseId: 'wh_sitapura', lotId: 'lot_001_1' }),
      ),
    ).rejects.toThrow(/does not belong/i)

    // lot_001_1 holds 40 reserved pieces: reducing by 445 would cut into the hold.
    await expect(
      inventoryService.adjustStock(
        adjustment({ adjustmentType: 'decrease', quantity: 445, inputUnit: 'piece' }),
      ),
    ).rejects.toThrow(/reserved/i)
    expect(lotBalance('lot_001_1')).toBe(480)
  })

  it('puts an increase with no lot into a new shade/caliber/batch lot', async () => {
    const lotsBefore = snapshot().inventoryLots.length
    const result = await inventoryService.adjustStock(
      adjustment({
        lotId: null,
        warehouseId: 'wh_sitapura',
        quantity: 4,
        inputUnit: 'piece',
        shadeCode: 'SH-999',
        caliberCode: 'CAL-09',
        batchNumber: 'BATCH-NEW',
      }),
    )
    expect(snapshot().inventoryLots.length).toBe(lotsBefore + 1)
    expect(lotBalance(result.lotId!)).toBe(4)
    expect(result).toMatchObject({
      shadeCode: 'SH-999',
      caliberCode: 'CAL-09',
      batchNumber: 'BATCH-NEW',
    })

    // Repeating with the same identity merges into that lot.
    await inventoryService.adjustStock(
      adjustment({
        lotId: null,
        warehouseId: 'wh_sitapura',
        quantity: 2,
        inputUnit: 'piece',
        shadeCode: 'SH-999',
        caliberCode: 'CAL-09',
        batchNumber: 'BATCH-NEW',
      }),
    )
    expect(snapshot().inventoryLots.length).toBe(lotsBefore + 1)
    expect(lotBalance(result.lotId!)).toBe(6)
  })
})

describe('tile counter sale and reservations', () => {
  it('sells partial boxes in SQFT/SQM/BOX from one lot and updates stock', async () => {
    const before = lotBalance('lot_001_2')
    await inventoryService.recordCounterSale({
      productId: 'prd_001',
      lotId: 'lot_001_2',
      unit: 'sqft',
      quantity: 12,
      customerName: 'Walk-in',
      date: TODAY,
    })
    // 12 sqft = 3 PCS (4 sqft per piece).
    expect(lotBalance('lot_001_2')).toBe(before - 3)

    await inventoryService.recordCounterSale({
      productId: 'prd_001',
      lotId: 'lot_001_2',
      unit: 'box',
      quantity: 0.5,
      customerName: 'Walk-in',
      date: TODAY,
    })
    expect(lotBalance('lot_001_2')).toBe(before - 5)
    expect(movementCount('COUNTER-SALE')).toBe(2)
  })

  it('refuses to sell reserved or unavailable stock and non-tile products', async () => {
    // lot_001_1: 480 PCS with 40 reserved → only 440 PCS (110 BOX) sellable.
    await expect(
      inventoryService.recordCounterSale({
        productId: 'prd_001',
        lotId: 'lot_001_1',
        unit: 'box',
        quantity: 111,
        customerName: '',
        date: TODAY,
      }),
    ).rejects.toThrow(/available to sell/i)

    await expect(
      inventoryService.recordCounterSale({
        productId: 'prd_007',
        lotId: 'lot_001_1',
        unit: 'piece',
        quantity: 1,
        customerName: '',
        date: TODAY,
      }),
    ).rejects.toThrow(/only supported for tile products/i)

    await expect(
      inventoryService.recordCounterSale({
        productId: 'prd_001',
        lotId: 'lot_002_1',
        unit: 'piece',
        quantity: 1,
        customerName: '',
        date: TODAY,
      }),
    ).rejects.toThrow(/select a stock lot for this tile/i)

    await inventoryService.recordCounterSale({
      productId: 'prd_001',
      lotId: 'lot_001_1',
      unit: 'box',
      quantity: 110,
      customerName: 'Walk-in',
      date: TODAY,
    })
    expect(lotBalance('lot_001_1')).toBe(40)
    await expect(
      inventoryService.recordCounterSale({
        productId: 'prd_001',
        lotId: 'lot_001_1',
        unit: 'piece',
        quantity: 1,
        customerName: '',
        date: TODAY,
      }),
    ).rejects.toThrow(/available to sell/i)
  })

  it('validates reservations against lot balance', async () => {
    await expect(inventoryService.setLotReservation('lot_001_2', 301)).rejects.toThrow(/cannot exceed/i)
    await expect(inventoryService.setLotReservation('lot_001_2', -1)).rejects.toThrow(/cannot be negative/i)
    await expect(inventoryService.setLotReservation('lot_missing', 1)).rejects.toThrow(/not found/i)

    await inventoryService.setLotReservation('lot_001_2', 100)
    expect(snapshot().inventoryLots.find((lot) => lot.id === 'lot_001_2')?.reservedQuantity).toBe(100)
    await inventoryService.setLotReservation('lot_001_2', 0)
    expect(snapshot().inventoryLots.find((lot) => lot.id === 'lot_001_2')?.reservedQuantity).toBeUndefined()
  })
})

describe('stock transfer state machine', () => {
  it('moves stock Draft → In Transit → Received without duplicating inventory', async () => {
    const sourceBefore = lotBalance('lot_001_2') // 300 PCS in wh_main, SH-101/CAL-03
    const transfer = await stockTransferService.create({
      sourceWarehouseId: 'wh_main',
      destinationWarehouseId: 'wh_sitapura',
      transferDate: TODAY,
      items: [transferItem('lot_001_2', 12)],
      notes: 'Branch replenishment',
      status: 'draft',
    })

    expect(transfer.transferNumber).toMatch(/^TRF-2026-\d{4}$/)
    expect(lotBalance('lot_001_2')).toBe(sourceBefore)

    await stockTransferService.dispatch(transfer.id)
    expect(lotBalance('lot_001_2')).toBe(sourceBefore - 12)
    await expect(stockTransferService.dispatch(transfer.id)).rejects.toThrow(/only draft transfers/i)

    const received = await stockTransferService.receive(transfer.id)
    expect(received.status).toBe('received')
    await expect(stockTransferService.receive(transfer.id)).rejects.toThrow(/only in-transit/i)

    const destinationLot = snapshot().inventoryLots.find(
      (lot) =>
        lot.productId === 'prd_001' &&
        lot.warehouseId === 'wh_sitapura' &&
        lot.shadeCode === 'SH-101' &&
        lot.caliberCode === 'CAL-03' &&
        lot.batchNumber === 'EVT-6060-2412B',
    )
    expect(destinationLot?.quantity).toBe(12)

    const movements = snapshot().stockMovements.filter(
      (movement) => movement.reference === transfer.transferNumber,
    )
    expect(movements.map((movement) => movement.type).sort()).toEqual(['transfer-in', 'transfer-out'])
    expect(movements.every((movement) => movement.quantity === 12)).toBe(true)

    // Total quantity is conserved across warehouses.
    const totalForLotIdentity = snapshot()
      .inventoryLots.filter(
        (lot) =>
          lot.productId === 'prd_001' &&
          lot.shadeCode === 'SH-101' &&
          lot.caliberCode === 'CAL-03' &&
          lot.batchNumber === 'EVT-6060-2412B',
      )
      .reduce((sum, lot) => sum + lot.quantity, 0)
    expect(totalForLotIdentity).toBe(sourceBefore)
  })

  it('returns stock to the source lot when an in-transit transfer is cancelled', async () => {
    const sourceBefore = lotBalance('lot_001_2')
    const transfer = await stockTransferService.create({
      sourceWarehouseId: 'wh_main',
      destinationWarehouseId: 'wh_sitapura',
      transferDate: TODAY,
      items: [transferItem('lot_001_2', 20)],
      notes: '',
      status: 'in-transit',
    })
    expect(lotBalance('lot_001_2')).toBe(sourceBefore - 20)

    const cancelled = await stockTransferService.cancel(transfer.id)
    expect(cancelled.status).toBe('cancelled')
    expect(lotBalance('lot_001_2')).toBe(sourceBefore)
    await expect(stockTransferService.cancel(transfer.id)).rejects.toThrow(/already cancelled/i)
    await expect(stockTransferService.dispatch(transfer.id)).rejects.toThrow(/only draft transfers/i)
  })

  it('rejects invalid transfers and never applies partial dispatch', async () => {
    await expect(
      stockTransferService.create({
        sourceWarehouseId: 'wh_main',
        destinationWarehouseId: 'wh_main',
        transferDate: TODAY,
        items: [transferItem('lot_001_2', 1)],
        notes: '',
        status: 'draft',
      }),
    ).rejects.toThrow(/must be different/i)

    await expect(
      stockTransferService.create({
        sourceWarehouseId: 'wh_main',
        destinationWarehouseId: 'wh_sitapura',
        transferDate: TODAY,
        items: [transferItem('lot_001_2', 0)],
        notes: '',
        status: 'draft',
      }),
    ).rejects.toThrow(/greater than zero/i)

    await expect(
      stockTransferService.create({
        sourceWarehouseId: 'wh_main',
        destinationWarehouseId: 'wh_sitapura',
        transferDate: TODAY,
        items: [transferItem('lot_001_3', 1)],
        notes: '',
        status: 'draft',
      }),
    ).rejects.toThrow(/not in the source warehouse/i)

    const duplicate = transferItem('lot_001_2', 1)
    await expect(
      stockTransferService.create({
        sourceWarehouseId: 'wh_main',
        destinationWarehouseId: 'wh_sitapura',
        transferDate: TODAY,
        items: [duplicate, { ...duplicate, id: 'dup-2' }],
        notes: '',
        status: 'draft',
      }),
    ).rejects.toThrow(/only once/i)

    // Reserved stock cannot be transferred: lot_001_1 has 40 reserved of 480.
    await expect(
      stockTransferService.create({
        sourceWarehouseId: 'wh_main',
        destinationWarehouseId: 'wh_sitapura',
        transferDate: TODAY,
        items: [transferItem('lot_001_1', 450)],
        notes: '',
        status: 'draft',
      }),
    ).rejects.toThrow(/reserved/i)

  })

  it('rolls the whole dispatch back when a later line fails', async () => {
    const firstBefore = lotBalance('lot_001_2')
    const secondBefore = lotBalance('lot_001_1')
    const draft = await stockTransferService.create({
      sourceWarehouseId: 'wh_main',
      destinationWarehouseId: 'wh_sitapura',
      transferDate: TODAY,
      items: [transferItem('lot_001_2', 200), transferItem('lot_001_1', 100)],
      notes: '',
      status: 'draft',
    })
    expect(draft.status).toBe('draft')

    // A hold placed after the draft validation leaves only 20 PCS transferable on line 2.
    await inventoryService.setLotReservation('lot_001_1', 460)
    const movementsBefore = snapshot().stockMovements.length

    await expect(stockTransferService.dispatch(draft.id)).rejects.toThrow(/reserved/i)
    expect(lotBalance('lot_001_2')).toBe(firstBefore)
    expect(lotBalance('lot_001_1')).toBe(secondBefore)
    expect(snapshot().stockMovements.length).toBe(movementsBefore)
    expect(snapshot().stockTransfers.find((item) => item.id === draft.id)?.status).toBe('draft')

    // Releasing the hold lets the same dispatch complete cleanly.
    await inventoryService.setLotReservation('lot_001_1', 40)
    const dispatched = await stockTransferService.dispatch(draft.id)
    expect(dispatched.status).toBe('in-transit')
    expect(lotBalance('lot_001_2')).toBe(firstBefore - 200)
    expect(lotBalance('lot_001_1')).toBe(secondBefore - 100)
  })
})
