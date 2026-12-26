import { beforeEach, describe, expect, it } from 'vitest'

import { calculateDocument } from '@/features/billing/utils/gst-calculations'
import { paymentService } from '@/features/payments/services/payment.service'
import { purchaseService } from '@/features/purchases/services/purchase.service'
import type { PurchaseInput } from '@/features/purchases/types/purchase.types'

import { line, movementCount, productStock, resetDb, snapshot } from '../helpers'

beforeEach(resetDb)

const TODAY = '2026-12-26'

function purchaseInput(overrides: Partial<PurchaseInput> = {}): PurchaseInput {
  return {
    purchaseNumber: '',
    supplierId: 'sup_001',
    purchaseDate: TODAY,
    supplierInvoiceNumber: 'SUP-INV-7788',
    placeOfSupply: 'Rajasthan',
    items: [line('prd_001', 2, { rate: 930 })],
    invoiceDiscountPercent: 0,
    notes: '',
    status: 'draft',
    ...overrides,
  }
}

function pay(purchaseId: string, amount: number, partyId = 'sup_001') {
  return paymentService.create({
    direction: 'made',
    partyId,
    referenceType: 'purchase',
    referenceId: purchaseId,
    referenceNumber: '',
    date: TODAY,
    amount,
    method: 'bank-transfer',
    transactionReference: 'NEFT-TEST',
    notes: '',
  })
}

describe('purchase → inventory workflow', () => {
  it('keeps stock untouched for drafts and applies it exactly once on confirmation', async () => {
    const stockBefore = productStock('prd_001')
    const draft = await purchaseService.create(purchaseInput())

    expect(draft.status).toBe('draft')
    expect(draft.stockApplied).toBe(false)
    expect(productStock('prd_001')).toBe(stockBefore)
    expect(movementCount(draft.purchaseNumber)).toBe(0)

    const confirmed = await purchaseService.confirm(draft.id)
    // 2 BOX × 4 PCS per box = 8 PCS into the primary warehouse.
    expect(confirmed.status).toBe('confirmed')
    expect(confirmed.stockApplied).toBe(true)
    expect(productStock('prd_001')).toBe(stockBefore + 8)

    const lot = snapshot().inventoryLots.find(
      (item) =>
        item.productId === 'prd_001' &&
        item.warehouseId === 'wh_main' &&
        item.batchNumber === 'SUP-INV-7788',
    )
    expect(lot).toMatchObject({
      shadeCode: 'UNASSIGNED',
      caliberCode: 'UNASSIGNED',
      quantity: 8,
    })
    const movements = snapshot().stockMovements.filter(
      (movement) => movement.reference === confirmed.purchaseNumber,
    )
    expect(movements).toHaveLength(1)
    expect(movements[0]).toMatchObject({ type: 'purchase', quantity: 8, warehouseId: 'wh_main' })

    await expect(purchaseService.confirm(draft.id)).rejects.toThrow(/only draft purchases/i)
    await expect(purchaseService.remove(draft.id)).rejects.toThrow(/already updated stock/i)
    await expect(purchaseService.update(draft.id, purchaseInput())).rejects.toThrow(/only draft purchases/i)
    expect(productStock('prd_001')).toBe(stockBefore + 8)
  })

  it('applies stock once when created directly as confirmed', async () => {
    const stockBefore = productStock('prd_007')
    const purchase = await purchaseService.create(
      purchaseInput({ status: 'confirmed', items: [line('prd_007', 2, { rate: 9850 })] }),
    )
    expect(purchase.stockApplied).toBe(true)
    expect(productStock('prd_007')).toBe(stockBefore + 2)

    const lot = snapshot().inventoryLots.find(
      (item) => item.productId === 'prd_007' && item.batchNumber === 'SUP-INV-7788',
    )
    // Sanitaryware is not shade/caliber tracked.
    expect(lot?.shadeCode).toBeNull()
    expect(lot?.caliberCode).toBeNull()
    expect(lot?.quantity).toBe(2)
  })

  it('merges lots that share product, warehouse, shade, caliber and batch', async () => {
    const first = await purchaseService.create(purchaseInput({ status: 'confirmed' }))
    const second = await purchaseService.create(purchaseInput({ status: 'confirmed' }))
    expect(second.purchaseNumber).not.toBe(first.purchaseNumber)

    const matchingLots = snapshot().inventoryLots.filter(
      (item) =>
        item.productId === 'prd_001' && item.warehouseId === 'wh_main' && item.batchNumber === 'SUP-INV-7788',
    )
    expect(matchingLots).toHaveLength(1)
    expect(matchingLots[0].quantity).toBe(16)
    expect(movementCount(first.purchaseNumber)).toBe(1)
    expect(movementCount(second.purchaseNumber)).toBe(1)
  })

  it('validates supplier, lines and duplicate purchase numbers', async () => {
    await expect(purchaseService.create(purchaseInput({ supplierId: 'sup_missing' }))).rejects.toThrow(
      /select a supplier/i,
    )
    await expect(purchaseService.create(purchaseInput({ items: [] }))).rejects.toThrow(/at least one/i)
    await expect(
      purchaseService.create(purchaseInput({ items: [line('prd_001', -1)] })),
    ).rejects.toThrow(/greater than zero/i)

    const first = await purchaseService.create(purchaseInput())
    await expect(
      purchaseService.create(purchaseInput({ purchaseNumber: first.purchaseNumber })),
    ).rejects.toThrow(/already used/i)
    await expect(purchaseService.create(purchaseInput({ status: 'cancelled' as never }))).rejects.toThrow(
      /draft or confirmed/i,
    )
  })

  it('edits drafts without touching stock and regenerates supply type from place of supply', async () => {
    const stockBefore = productStock('prd_001')
    const draft = await purchaseService.create(purchaseInput())
    const updated = await purchaseService.update(draft.id, {
      ...purchaseInput(),
      supplierInvoiceNumber: 'SUP-INV-9999',
      placeOfSupply: 'Maharashtra',
      items: [line('prd_001', 3, { rate: 930 })],
    })
    expect(updated.supplyType).toBe('inter-state')
    expect(updated.purchaseNumber).toBe(draft.purchaseNumber)
    expect(productStock('prd_001')).toBe(stockBefore)

    await purchaseService.remove(draft.id)
    expect(snapshot().purchases.some((item) => item.id === draft.id)).toBe(false)
  })
})

describe('purchase payments and payables', () => {
  it('records partial supplier payments and blocks overpayment and wrong suppliers', async () => {
    const purchase = await purchaseService.create(purchaseInput({ status: 'confirmed' }))
    const totals = calculateDocument(purchase.items, {
      supplyType: purchase.supplyType,
      invoiceDiscountPercent: 0,
    })
    // 2 × 930 = 1860 + 18% GST = 2194.80 → rounded to ₹2195.
    expect(totals.grandTotal).toBe(2195)

    await pay(purchase.id, 1000)
    await expect(pay(purchase.id, 1196)).rejects.toThrow(/exceeds the outstanding payable/i)
    await expect(pay(purchase.id, 100, 'sup_002')).rejects.toThrow(/belongs to a different supplier/i)

    await pay(purchase.id, 1195)
    await expect(pay(purchase.id, 1)).rejects.toThrow(/exceeds the outstanding payable/i)

    const stored = snapshot().payments.filter(
      (payment) => payment.referenceType === 'purchase' && payment.referenceId === purchase.id,
    )
    expect(stored).toHaveLength(2)
    expect(stored.every((payment) => payment.referenceNumber === purchase.purchaseNumber)).toBe(true)
    expect(stored.every((payment) => payment.partyType === 'supplier')).toBe(true)
  })

  it('only allows bill payments against confirmed purchases', async () => {
    const draft = await purchaseService.create(purchaseInput())
    await expect(pay(draft.id, 100)).rejects.toThrow(/confirmed purchase bills/i)
    await expect(
      paymentService.create({
        direction: 'received',
        partyId: 'sup_001',
        referenceType: 'purchase',
        referenceId: draft.id,
        referenceNumber: '',
        date: TODAY,
        amount: 100,
        method: 'cash',
        transactionReference: '',
        notes: '',
      }),
    ).rejects.toThrow(/select a customer for this receipt/i)
  })
})
