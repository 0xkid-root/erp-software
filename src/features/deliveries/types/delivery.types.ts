import type { ProductUnit } from '@/features/products/types/product.types'

export type DeliveryStatus =
  | 'scheduled'
  | 'ready'
  | 'dispatched'
  | 'partially-delivered'
  | 'delivered'
  | 'cancelled'

export interface DeliveryItem {
  id: string
  productId: string
  productName: string
  sku: string
  unit: ProductUnit
  orderedQuantity: number
  deliveredQuantity: number
}

export interface Delivery {
  id: string
  deliveryNumber: string
  salesOrderId: string
  salesOrderNumber: string
  customerId: string
  deliveryAddress: string
  scheduledDate: string
  status: DeliveryStatus
  items: DeliveryItem[]
  notes: string
  createdAt: string
  updatedAt: string
}

export interface DeliveryView extends Delivery {
  customerName: string
}

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  scheduled: 'Scheduled',
  ready: 'Ready',
  dispatched: 'Dispatched',
  'partially-delivered': 'Partially Delivered',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

/** Allowed status transitions for a delivery challan. */
export const DELIVERY_TRANSITIONS: Record<DeliveryStatus, readonly DeliveryStatus[]> = {
  scheduled: ['ready', 'cancelled'],
  ready: ['dispatched', 'cancelled'],
  dispatched: ['partially-delivered', 'delivered', 'cancelled'],
  'partially-delivered': ['delivered'],
  delivered: [],
  cancelled: [],
}
