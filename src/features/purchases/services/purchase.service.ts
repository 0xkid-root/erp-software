import { mockDb } from '@/mocks/db'
import { formatDocumentNumber, takeDocumentNumber } from '@/mocks/numbering'
import { createMockId } from '@/services/mock-store'
import { resolveSupplyType } from '@/features/billing/utils/gst-calculations'
import { receivePurchaseIntoStock } from '@/features/inventory/services/stock-ledger'

import type { Purchase, PurchaseInput } from '../types/purchase.types'

function validateItems(items: Purchase['items']) {
  if (items.length === 0) {
    throw new Error('Add at least one product line to the purchase.')
  }
  for (const line of items) {
    if (!line.productId) {
      throw new Error('Every purchase line must reference a product.')
    }
    if (!Number.isFinite(line.quantity) || line.quantity <= 0) {
      throw new Error(`Enter a quantity greater than zero for ${line.productName || 'each line'}.`)
    }
  }
}

export function previewPurchaseNumber(purchaseDate: string): string {
  const state = mockDb.getSnapshot()
  return formatDocumentNumber(
    state.settings.numbering.purchasePrefix,
    purchaseDate,
    state.sequences.purchase,
  )
}

/**
 * Purchase service. Confirming a purchase is the single place where purchase
 * stock enters the mock inventory ledger (primary warehouse lots + movement
 * entries). Nothing here is a database transaction — the mock database is
 * updated in memory only.
 */
export const purchaseService = {
  async create(input: PurchaseInput): Promise<Purchase> {
    const now = new Date().toISOString()
    let created: Purchase | undefined

    mockDb.mutate((draft) => {
      validateItems(input.items)
      if (!draft.suppliers.some((supplier) => supplier.id === input.supplierId)) {
        throw new Error('Select a supplier for this purchase.')
      }
      if (input.status !== 'draft' && input.status !== 'confirmed') {
        throw new Error('New purchases start as draft or confirmed.')
      }
      const purchaseNumber =
        input.purchaseNumber.trim() ||
        takeDocumentNumber(
          draft,
          'purchase',
          draft.settings.numbering.purchasePrefix,
          input.purchaseDate,
        )
      if (draft.purchases.some((purchase) => purchase.purchaseNumber === purchaseNumber)) {
        throw new Error(`Purchase number ${purchaseNumber} is already used.`)
      }
      if (input.purchaseNumber.trim()) {
        draft.sequences.purchase += 1
      }

      const purchase: Purchase = {
        ...input,
        id: createMockId('pur'),
        purchaseNumber,
        supplyType: resolveSupplyType(draft.settings.state, input.placeOfSupply),
        stockApplied: false,
        createdAt: now,
        updatedAt: now,
      }
      draft.purchases.push(purchase)

      if (purchase.status === 'confirmed') {
        receivePurchaseIntoStock(draft, purchase)
      }
      created = purchase
    })

    if (!created) {
      throw new Error('Purchase could not be saved.')
    }
    return created
  },

  async update(id: string, input: PurchaseInput): Promise<Purchase> {
    let updated: Purchase | undefined

    mockDb.mutate((draft) => {
      const index = draft.purchases.findIndex((purchase) => purchase.id === id)
      if (index === -1) {
        throw new Error('Purchase not found.')
      }
      const current = draft.purchases[index]
      if (current.status !== 'draft') {
        throw new Error('Only draft purchases can be edited. Confirmed bills are locked.')
      }
      validateItems(input.items)
      if (!draft.suppliers.some((supplier) => supplier.id === input.supplierId)) {
        throw new Error('Select a supplier for this purchase.')
      }
      const purchaseNumber = input.purchaseNumber.trim() || current.purchaseNumber
      if (
        draft.purchases.some(
          (purchase) => purchase.id !== id && purchase.purchaseNumber === purchaseNumber,
        )
      ) {
        throw new Error(`Purchase number ${purchaseNumber} is already used.`)
      }

      draft.purchases[index] = {
        ...current,
        ...input,
        purchaseNumber,
        status: 'draft',
        supplyType: resolveSupplyType(draft.settings.state, input.placeOfSupply),
        updatedAt: new Date().toISOString(),
      }
      updated = draft.purchases[index]
    })

    if (!updated) {
      throw new Error('Purchase update failed.')
    }
    return updated
  },

  /** Confirms a draft purchase and applies its lines to mock inventory. */
  async confirm(id: string): Promise<Purchase> {
    let updated: Purchase | undefined

    mockDb.mutate((draft) => {
      const index = draft.purchases.findIndex((purchase) => purchase.id === id)
      if (index === -1) {
        throw new Error('Purchase not found.')
      }
      const current = draft.purchases[index]
      if (current.status !== 'draft') {
        throw new Error('Only draft purchases can be confirmed.')
      }
      validateItems(current.items)

      const confirmed: Purchase = {
        ...current,
        status: 'confirmed',
        updatedAt: new Date().toISOString(),
      }
      draft.purchases[index] = confirmed
      receivePurchaseIntoStock(draft, confirmed)
      updated = draft.purchases[index]
    })

    if (!updated) {
      throw new Error('Purchase confirmation failed.')
    }
    return updated
  },

  async remove(id: string): Promise<void> {
    mockDb.mutate((draft) => {
      const purchase = draft.purchases.find((item) => item.id === id)
      if (!purchase) {
        throw new Error('Purchase not found.')
      }
      if (purchase.status !== 'draft') {
        throw new Error(
          'Confirmed purchases have already updated stock and cannot be deleted in this prototype.',
        )
      }
      draft.purchases = draft.purchases.filter((item) => item.id !== id)
    })
  },
}
