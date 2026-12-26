import { mockDb } from '@/mocks/db'
import { createMockId } from '@/services/mock-store'

import type { Product, ProductInput } from '../types/product.types'

function normalizeInput(input: ProductInput): ProductInput {
  const tileSpec =
    input.productType === 'tile' && input.tileSpec
      ? { ...input.tileSpec, brand: input.brand }
      : undefined
  const sanitarywareSpec =
    input.productType !== 'tile' && input.sanitarywareSpec
      ? { ...input.sanitarywareSpec, brand: input.brand }
      : undefined

  return {
    ...input,
    name: input.name.trim(),
    sku: input.sku.trim().toUpperCase(),
    brand: input.brand.trim(),
    tileSpec,
    sanitarywareSpec,
  }
}

/**
 * Product service. Mock-backed for the frontend phase — swap the bodies for API
 * calls later. Stock quantities are never stored on the product; they are
 * always derived from inventory lots.
 */
export const productService = {
  async list(): Promise<Product[]> {
    return mockDb.getSnapshot().products
  },

  async getById(id: string): Promise<Product | null> {
    return mockDb.getSnapshot().products.find((product) => product.id === id) ?? null
  },

  async create(input: ProductInput): Promise<Product> {
    const now = new Date().toISOString()
    const normalized = normalizeInput(input)
    const product: Product = {
      ...normalized,
      id: createMockId('prd'),
      variants: [],
      createdAt: now,
      updatedAt: now,
    }

    mockDb.mutate((draft) => {
      if (draft.products.some((item) => item.sku === product.sku)) {
        throw new Error(`SKU ${product.sku} is already used by another product.`)
      }
      draft.products.push(product)
    })

    return product
  },

  async update(id: string, input: ProductInput): Promise<Product> {
    const normalized = normalizeInput(input)
    let updated: Product | undefined

    mockDb.mutate((draft) => {
      const index = draft.products.findIndex((product) => product.id === id)
      if (index === -1) {
        throw new Error('Product not found.')
      }
      if (
        draft.products.some(
          (product) => product.id !== id && product.sku === normalized.sku,
        )
      ) {
        throw new Error(`SKU ${normalized.sku} is already used by another product.`)
      }

      const current = draft.products[index]
      const category = draft.categories.find((item) => item.id === normalized.categoryId)
      if (category?.group === 'tiles' && normalized.productType !== 'tile') {
        throw new Error('Tile categories can only be used for tile products.')
      }

      draft.products[index] = {
        ...current,
        ...normalized,
        variants: current.variants,
        updatedAt: new Date().toISOString(),
      }
      updated = draft.products[index]
    })

    if (!updated) {
      throw new Error('Product update failed.')
    }
    return updated
  },

  async remove(id: string): Promise<void> {
    mockDb.mutate((draft) => {
      const product = draft.products.find((item) => item.id === id)
      if (!product) {
        throw new Error('Product not found.')
      }
      const hasStock = draft.inventoryLots.some(
        (lot) => lot.productId === id && lot.quantity > 0,
      )
      if (hasStock) {
        throw new Error('This product still has stock. Adjust stock to zero before deleting it.')
      }
      const usedInDocuments =
        draft.invoices.some((doc) => doc.items.some((line) => line.productId === id)) ||
        draft.quotations.some((doc) => doc.items.some((line) => line.productId === id)) ||
        draft.salesOrders.some((doc) => doc.items.some((line) => line.productId === id)) ||
        draft.purchases.some((doc) => doc.items.some((line) => line.productId === id))
      if (usedInDocuments) {
        throw new Error('This product is used in trade documents. Mark it inactive instead.')
      }
      draft.products = draft.products.filter((item) => item.id !== id)
    })
  },
}
