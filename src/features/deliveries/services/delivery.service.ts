import { addDaysISO, todayISO } from '@/common/utils/date'
import { issueStockForSale } from '@/features/inventory/services/stock-ledger'
import { toBaseQuantity } from '@/features/inventory/utils/stock-units'
import { mockDb } from '@/mocks/db'
import { formatDocumentNumber, takeDocumentNumber } from '@/mocks/numbering'
import { createMockId } from '@/services/mock-store'

import {
  DELIVERY_TRANSITIONS,
  type Delivery,
  type DeliveryStatus,
} from '../types/delivery.types'

export function previewDeliveryNumber(deliveryDate: string): string {
  const state = mockDb.getSnapshot()
  return formatDocumentNumber(
    state.settings.numbering.deliveryPrefix,
    deliveryDate,
    state.sequences.delivery,
  )
}

/**
 * Recomputes the parent sales order status from the delivered quantities of
 * all of its (non-cancelled) deliveries.
 */
function syncSalesOrderStatus(draft: ReturnType<typeof mockDb.getSnapshot>, salesOrderId: string) {
  const orderIndex = draft.salesOrders.findIndex((order) => order.id === salesOrderId)
  if (orderIndex === -1) return
  const order = draft.salesOrders[orderIndex]
  if (!['processing', 'partially-delivered', 'delivered'].includes(order.status)) return

  const deliveredByProduct = new Map<string, number>()
  for (const delivery of draft.deliveries) {
    if (delivery.salesOrderId !== salesOrderId || delivery.status === 'cancelled') continue
    for (const item of delivery.items) {
      const key = `${item.productId}|${item.unit}`
      deliveredByProduct.set(key, (deliveredByProduct.get(key) ?? 0) + item.deliveredQuantity)
    }
  }

  const fullyDelivered = order.items.every((line) => {
    const delivered = deliveredByProduct.get(`${line.productId}|${line.unit}`) ?? 0
    return delivered + 0.0001 >= line.quantity
  })
  const anythingDelivered = [ ...deliveredByProduct.values() ].some((quantity) => quantity > 0)

  let nextStatus = order.status
  if (fullyDelivered) {
    nextStatus = 'delivered'
  } else if (anythingDelivered) {
    nextStatus = 'partially-delivered'
  }

  if (nextStatus !== order.status) {
    draft.salesOrders[orderIndex] = {
      ...order,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    }
  }
}

/**
 * Delivery service. Creating a delivery from a sales order copies its lines;
 * recording delivered quantities issues stock from the primary warehouse lots
 * (sale movements) and keeps the sales order status in step.
 */
export const deliveryService = {
  async createFromSalesOrder(
    salesOrderId: string,
    input: { scheduledDate: string; deliveryAddress: string; notes: string },
  ): Promise<Delivery> {
    const now = new Date().toISOString()
    const today = todayISO()
    let created: Delivery | undefined

    mockDb.mutate((draft) => {
      const orderIndex = draft.salesOrders.findIndex((order) => order.id === salesOrderId)
      if (orderIndex === -1) throw new Error('Sales order not found.')
      const order = draft.salesOrders[orderIndex]
      if (!['confirmed', 'processing', 'partially-delivered'].includes(order.status)) {
        throw new Error(
          'Deliveries can only be created for confirmed, processing or partially delivered orders.',
        )
      }
      const hasActiveDelivery = draft.deliveries.some(
        (delivery) => delivery.salesOrderId === order.id && delivery.status !== 'cancelled',
      )
      if (hasActiveDelivery) {
        throw new Error('An active delivery already exists for this sales order.')
      }

      const customer = draft.customers.find((item) => item.id === order.customerId)
      const address =
        input.deliveryAddress.trim() ||
        customer?.shippingAddress ||
        customer?.billingAddress ||
        ''
      if (!address) {
        throw new Error('Enter a delivery address for this customer.')
      }

      const deliveryNumber = takeDocumentNumber(
        draft,
        'delivery',
        draft.settings.numbering.deliveryPrefix,
        input.scheduledDate || today,
      )

      const delivery: Delivery = {
        id: createMockId('dlv'),
        deliveryNumber,
        salesOrderId: order.id,
        salesOrderNumber: order.orderNumber,
        customerId: order.customerId,
        deliveryAddress: address,
        scheduledDate: input.scheduledDate || addDaysISO(today, 1),
        status: 'scheduled',
        items: order.items.map((line) => ({
          id: createMockId('dlv_item'),
          productId: line.productId,
          productName: line.productName,
          sku: line.sku,
          unit: line.unit,
          orderedQuantity: line.quantity,
          deliveredQuantity: 0,
        })),
        notes: input.notes.trim(),
        createdAt: now,
        updatedAt: now,
      }
      draft.deliveries.unshift(delivery)

      if (order.status === 'confirmed') {
        draft.salesOrders[orderIndex] = {
          ...order,
          status: 'processing',
          updatedAt: now,
        }
      }
      created = delivery
    })

    if (!created) throw new Error('Delivery could not be created.')
    return created
  },

  async setStatus(id: string, status: DeliveryStatus): Promise<Delivery> {
    let updated: Delivery | undefined
    mockDb.mutate((draft) => {
      const index = draft.deliveries.findIndex((delivery) => delivery.id === id)
      if (index === -1) throw new Error('Delivery not found.')
      const current = draft.deliveries[index]
      if (status === 'partially-delivered' || status === 'delivered') {
        throw new Error('Record delivered quantities to move a delivery to partially delivered or delivered.')
      }
      if (!DELIVERY_TRANSITIONS[current.status].includes(status)) {
        throw new Error(`A ${current.status} delivery cannot be marked ${status}.`)
      }
      draft.deliveries[index] = {
        ...current,
        status,
        updatedAt: new Date().toISOString(),
      }
      updated = draft.deliveries[index]
    })
    if (!updated) throw new Error('Delivery status update failed.')
    return updated
  },

  async recordDelivery(
    id: string,
    entries: readonly { itemId: string; quantity: number }[],
  ): Promise<Delivery> {
    let updated: Delivery | undefined
    mockDb.mutate((draft) => {
      const index = draft.deliveries.findIndex((delivery) => delivery.id === id)
      if (index === -1) throw new Error('Delivery not found.')
      const delivery = draft.deliveries[index]
      if (delivery.status !== 'dispatched' && delivery.status !== 'partially-delivered') {
        throw new Error('Dispatch the delivery before recording delivered quantities.')
      }

      const positiveEntries = entries.filter((entry) => entry.quantity > 0)
      if (positiveEntries.length === 0) {
        throw new Error('Enter delivered quantity for at least one item.')
      }

      const today = todayISO()
      for (const entry of positiveEntries) {
        const item = delivery.items.find((candidate) => candidate.id === entry.itemId)
        if (!item) throw new Error('A delivery item was not found.')
        if (!Number.isFinite(entry.quantity) || entry.quantity < 0) {
          throw new Error(`Enter a valid delivered quantity for ${item.productName}.`)
        }
        const pending = Math.round((item.orderedQuantity - item.deliveredQuantity) * 100) / 100
        if (entry.quantity > pending + 0.0001) {
          throw new Error(
            `${item.productName} only has ${pending} ${item.unit} pending on this delivery.`,
          )
        }
        const product = draft.products.find((candidate) => candidate.id === item.productId)
        if (!product) throw new Error(`${item.productName} no longer exists in the catalogue.`)

        const baseQuantity = toBaseQuantity(product, entry.quantity, item.unit)
        issueStockForSale(draft, {
          product,
          quantityBase: baseQuantity,
          reference: delivery.deliveryNumber,
          date: today,
          notes: `Delivered against ${delivery.salesOrderNumber} · ${entry.quantity} ${item.unit.toUpperCase()}`,
        })
        item.deliveredQuantity = Math.round((item.deliveredQuantity + entry.quantity) * 100) / 100
      }

      const allDelivered = delivery.items.every(
        (item) => item.deliveredQuantity + 0.0001 >= item.orderedQuantity,
      )
      draft.deliveries[index] = {
        ...delivery,
        status: allDelivered ? 'delivered' : 'partially-delivered',
        updatedAt: new Date().toISOString(),
      }
      syncSalesOrderStatus(draft, delivery.salesOrderId)
      updated = draft.deliveries[index]
    })

    if (!updated) throw new Error('Delivery could not be updated.')
    return updated
  },
}
