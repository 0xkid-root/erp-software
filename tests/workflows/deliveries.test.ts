import { beforeEach, describe, expect, it } from 'vitest'

import { deliveryService } from '@/features/deliveries/services/delivery.service'
import { salesOrderService } from '@/features/sales-orders/services/sales-order.service'
import type { SalesOrderInput } from '@/features/sales-orders/types/sales-order.types'

import { line, lotBalance, movementCount, productStock, resetDb, snapshot } from '../helpers'

beforeEach(resetDb)

const TODAY = '2026-12-26'

function orderInput(items: SalesOrderInput['items']): SalesOrderInput {
  return {
    orderNumber: '',
    customerId: 'cus_001',
    quotationId: null,
    quotationNumber: '',
    orderDate: TODAY,
    expectedDeliveryDate: '2027-01-02',
    placeOfSupply: 'Rajasthan',
    items,
    invoiceDiscountPercent: 0,
    notes: '',
    terms: '',
    status: 'confirmed',
  }
}

async function dispatchedDelivery(items: SalesOrderInput['items']) {
  const order = await salesOrderService.create(orderInput(items))
  const delivery = await deliveryService.createFromSalesOrder(order.id, {
    scheduledDate: TODAY,
    deliveryAddress: 'Plot 14, Sikar Road, Jaipur',
    notes: '',
  })
  await deliveryService.setStatus(delivery.id, 'ready')
  await deliveryService.setStatus(delivery.id, 'dispatched')
  return { order, delivery }
}

describe('sales order → delivery challan workflow', () => {
  it('creates one active delivery, moves the order to processing and enforces the status flow', async () => {
    const order = await salesOrderService.create(orderInput([line('prd_001', 2, { rate: 1180 })]))
    const delivery = await deliveryService.createFromSalesOrder(order.id, {
      scheduledDate: TODAY,
      deliveryAddress: 'Plot 14, Sikar Road, Jaipur',
      notes: 'Call before delivery',
    })

    expect(delivery.status).toBe('scheduled')
    expect(delivery.deliveryNumber).toMatch(/^DC-2026-\d{4}$/)
    expect(delivery.items).toHaveLength(1)
    expect(delivery.items[0].orderedQuantity).toBe(2)
    expect(snapshot().salesOrders.find((item) => item.id === order.id)?.status).toBe('processing')

    await expect(
      deliveryService.createFromSalesOrder(order.id, {
        scheduledDate: TODAY,
        deliveryAddress: 'Jaipur',
        notes: '',
      }),
    ).rejects.toThrow(/active delivery already exists/i)

    // Delivered quantities cannot be recorded before dispatch.
    await expect(
      deliveryService.recordDelivery(delivery.id, [{ itemId: delivery.items[0].id, quantity: 1 }]),
    ).rejects.toThrow(/dispatch the delivery/i)

    await expect(deliveryService.setStatus(delivery.id, 'delivered')).rejects.toThrow(
      /record delivered quantities/i,
    )

    await deliveryService.setStatus(delivery.id, 'ready')
    await deliveryService.setStatus(delivery.id, 'dispatched')
    await expect(deliveryService.setStatus(delivery.id, 'ready')).rejects.toThrow(/cannot be marked/i)

    // Cancelling a dispatched challan before any stock was issued is allowed.
    const cancelled = await deliveryService.setStatus(delivery.id, 'cancelled')
    expect(cancelled.status).toBe('cancelled')
    expect(snapshot().salesOrders.find((item) => item.id === order.id)?.status).toBe('processing')
    expect(productStock('prd_001')).toBe(960)

    // A fresh delivery can be created once the previous one is cancelled.
    const replacement = await deliveryService.createFromSalesOrder(order.id, {
      scheduledDate: TODAY,
      deliveryAddress: 'Jaipur',
      notes: '',
    })
    expect(replacement.status).toBe('scheduled')
  })

  it('rejects deliveries for draft orders and falls back to the customer address', async () => {
    const draft = await salesOrderService.create({
      ...orderInput([line('prd_001', 1)]),
      status: 'draft',
    })
    await expect(
      deliveryService.createFromSalesOrder(draft.id, {
        scheduledDate: TODAY,
        deliveryAddress: 'Jaipur',
        notes: '',
      }),
    ).rejects.toThrow(/confirmed, processing or partially delivered/i)

    await expect(
      deliveryService.createFromSalesOrder('so_missing', {
        scheduledDate: TODAY,
        deliveryAddress: 'Jaipur',
        notes: '',
      }),
    ).rejects.toThrow(/not found/i)

    const order = await salesOrderService.create(orderInput([line('prd_001', 1)]))
    const customer = snapshot().customers.find((item) => item.id === 'cus_001')!
    const delivery = await deliveryService.createFromSalesOrder(order.id, {
      scheduledDate: TODAY,
      deliveryAddress: '   ',
      notes: '',
    })
    expect(delivery.status).toBe('scheduled')
    expect(delivery.deliveryAddress).toBe(customer.shippingAddress || customer.billingAddress)
  })

  it('records partial then full delivery, issues stock per lot and completes the order', async () => {
    const { order, delivery } = await dispatchedDelivery([
      line('prd_001', 2, { rate: 1180, unit: 'box' }),
      line('prd_002', 1, { rate: 1950, unit: 'box' }),
    ])
    const [tileItem, sanitaryItem] = delivery.items
    const prd001Before = productStock('prd_001')
    const prd002Before = productStock('prd_002')

    await expect(
      deliveryService.recordDelivery(delivery.id, [{ itemId: tileItem.id, quantity: 3 }]),
    ).rejects.toThrow(/only has 2 box pending/i)
    await expect(deliveryService.recordDelivery(delivery.id, [])).rejects.toThrow(/at least one/i)
    await expect(
      deliveryService.recordDelivery(delivery.id, [{ itemId: tileItem.id, quantity: -1 }]),
    ).rejects.toThrow(/at least one item/i)

    const partial = await deliveryService.recordDelivery(delivery.id, [
      { itemId: tileItem.id, quantity: 1 },
    ])
    expect(partial.status).toBe('partially-delivered')
    expect(snapshot().salesOrders.find((item) => item.id === order.id)?.status).toBe(
      'partially-delivered',
    )
    expect(productStock('prd_001')).toBe(prd001Before - 4)
    expect(productStock('prd_002')).toBe(prd002Before)

    const saleMovements = snapshot().stockMovements.filter(
      (movement) => movement.reference === delivery.deliveryNumber && movement.type === 'sale',
    )
    expect(saleMovements).toHaveLength(1)
    expect(saleMovements[0]).toMatchObject({ productId: 'prd_001', quantity: 4 })

    const complete = await deliveryService.recordDelivery(delivery.id, [
      { itemId: tileItem.id, quantity: 1 },
      { itemId: sanitaryItem.id, quantity: 1 },
    ])
    expect(complete.status).toBe('delivered')
    expect(snapshot().salesOrders.find((item) => item.id === order.id)?.status).toBe('delivered')
    expect(productStock('prd_001')).toBe(prd001Before - 8)
    expect(productStock('prd_002')).toBe(prd002Before - 3)

    await expect(deliveryService.setStatus(delivery.id, 'cancelled')).rejects.toThrow(/cannot be marked/i)
    await expect(
      deliveryService.recordDelivery(delivery.id, [{ itemId: tileItem.id, quantity: 1 }]),
    ).rejects.toThrow(/dispatch the delivery/i)
  })

  it('never consumes reserved stock, splitting across lots when needed', async () => {
    // wh_main prd_001: lot_001_1 = 480 with 40 reserved, lot_001_2 = 300 → 740 sellable PCS.
    const { delivery } = await dispatchedDelivery([line('prd_001', 186, { unit: 'box' })])
    const item = delivery.items[0]
    const lotsBefore = snapshot().stockMovements.length

    await expect(
      deliveryService.recordDelivery(delivery.id, [{ itemId: item.id, quantity: 186 }]),
    ).rejects.toThrow(/insufficient stock.*reserved/i)
    expect(lotBalance('lot_001_1')).toBe(480)
    expect(lotBalance('lot_001_2')).toBe(300)
    expect(snapshot().stockMovements.length).toBe(lotsBefore)

    await deliveryService.recordDelivery(delivery.id, [{ itemId: item.id, quantity: 185 }])
    expect(lotBalance('lot_001_1')).toBe(40)
    expect(snapshot().inventoryLots.find((lot) => lot.id === 'lot_001_1')?.reservedQuantity).toBe(40)
    expect(lotBalance('lot_001_2')).toBe(0)
    const movements = snapshot().stockMovements.filter(
      (movement) => movement.reference === delivery.deliveryNumber,
    )
    // Lots are consumed oldest-updated first; both movements sum to 740 PCS.
    expect(movements.map((movement) => movement.quantity).sort((a, b) => b - a)).toEqual([440, 300])
    expect(movements.every((movement) => movement.type === 'sale')).toBe(true)
  })

  it('rolls back the entire delivery recording when any line lacks stock', async () => {
    const { order, delivery } = await dispatchedDelivery([
      line('prd_001', 1, { unit: 'box' }),
      line('prd_003', 145, { unit: 'box' }), // only 144 boxes exist in wh_main
    ])
    const [okItem, shortItem] = delivery.items
    const prd001Before = lotBalance('lot_001_1')
    const prd001StockBefore = productStock('prd_001')
    const movementsBefore = snapshot().stockMovements.length

    await expect(
      deliveryService.recordDelivery(delivery.id, [
        { itemId: okItem.id, quantity: 1 },
        { itemId: shortItem.id, quantity: 145 },
      ]),
    ).rejects.toThrow(/insufficient stock/i)

    expect(lotBalance('lot_001_1')).toBe(prd001Before)
    expect(productStock('prd_001')).toBe(prd001StockBefore)
    expect(snapshot().stockMovements.length).toBe(movementsBefore)
    const stored = snapshot().deliveries.find((item) => item.id === delivery.id)
    expect(stored?.status).toBe('dispatched')
    expect(stored?.items.every((lineItem) => lineItem.deliveredQuantity === 0)).toBe(true)
    expect(snapshot().salesOrders.find((item) => item.id === order.id)?.status).toBe('processing')
    expect(movementCount(delivery.deliveryNumber)).toBe(0)
  })
})
