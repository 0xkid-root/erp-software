export interface BathroomSetItem {
  id: string
  productId: string
  productName: string
  sku: string
  quantity: number
  unitPrice: number
}

/**
 * Bathroom package grouping sanitaryware and fittings, e.g. western toilet,
 * wash basin, basin mixer, shower, health faucet and accessories.
 */
export interface BathroomSet {
  id: string
  setName: string
  description: string
  items: BathroomSetItem[]
  discountPercent: number
  createdAt: string
  updatedAt: string
}

export interface BathroomSetInput {
  setName: string
  description: string
  items: BathroomSetItem[]
  discountPercent: number
}
