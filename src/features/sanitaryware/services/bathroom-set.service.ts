import { mockDb } from '@/mocks/db'
import { createMockId } from '@/services/mock-store'

import type { BathroomSet, BathroomSetInput } from '../types/bathroom-set.types'

function validateInput(draft: ReturnType<typeof mockDb.getSnapshot>, input: BathroomSetInput) {
  if (input.setName.trim().length < 2) {
    throw new Error('Enter a name for the bathroom set.')
  }
  if (input.items.length === 0) {
    throw new Error('Add at least one product to the bathroom set.')
  }
  if (!Number.isFinite(input.discountPercent) || input.discountPercent < 0 || input.discountPercent > 100) {
    throw new Error('Discount must be between 0% and 100%.')
  }
  for (const item of input.items) {
    if (!draft.products.some((product) => product.id === item.productId)) {
      throw new Error(`${item.productName || 'A product'} no longer exists in the catalogue.`)
    }
    if (!Number.isFinite(item.quantity) || item.quantity <= 0) {
      throw new Error(`Quantity for ${item.productName} must be greater than zero.`)
    }
    if (!Number.isFinite(item.unitPrice) || item.unitPrice < 0) {
      throw new Error(`Price for ${item.productName} cannot be negative.`)
    }
  }
}

function normalizeItems(input: BathroomSetInput): BathroomSetInput {
  return {
    ...input,
    setName: input.setName.trim(),
    description: input.description.trim(),
    items: input.items.map((item) => ({
      ...item,
      id: item.id || createMockId('bset_item'),
      quantity: Math.round(item.quantity * 100) / 100,
      unitPrice: Math.round(item.unitPrice * 100) / 100,
    })),
  }
}

/** Bathroom set builder service — mock-backed prototype data. */
export const bathroomSetService = {
  async create(input: BathroomSetInput): Promise<BathroomSet> {
    const now = new Date().toISOString()
    const normalized = normalizeItems(input)
    const set: BathroomSet = {
      ...normalized,
      id: createMockId('bset'),
      createdAt: now,
      updatedAt: now,
    }

    mockDb.mutate((draft) => {
      validateInput(draft, normalized)
      draft.bathroomSets.unshift(set)
    })

    return set
  },

  async update(id: string, input: BathroomSetInput): Promise<BathroomSet> {
    const normalized = normalizeItems(input)
    let updated: BathroomSet | undefined

    mockDb.mutate((draft) => {
      const index = draft.bathroomSets.findIndex((item) => item.id === id)
      if (index === -1) {
        throw new Error('Bathroom set not found.')
      }
      validateInput(draft, normalized)
      draft.bathroomSets[index] = {
        ...draft.bathroomSets[index],
        ...normalized,
        updatedAt: new Date().toISOString(),
      }
      updated = draft.bathroomSets[index]
    })

    if (!updated) {
      throw new Error('Bathroom set update failed.')
    }
    return updated
  },

  async remove(id: string): Promise<void> {
    mockDb.mutate((draft) => {
      if (!draft.bathroomSets.some((item) => item.id === id)) {
        throw new Error('Bathroom set not found.')
      }
      draft.bathroomSets = draft.bathroomSets.filter((item) => item.id !== id)
    })
  },
}
