import { mockDb } from '@/mocks/db'
import { createMockId } from '@/services/mock-store'

import type { Supplier, SupplierInput } from '../types/supplier.types'

function normalize(input: SupplierInput): SupplierInput {
  return {
    ...input,
    name: input.name.trim(),
    contactPerson: input.contactPerson.trim(),
    mobile: input.mobile.trim(),
    email: input.email.trim(),
    gstin: input.gstin.trim().toUpperCase(),
    address: input.address.trim(),
    city: input.city.trim(),
    state: input.state.trim(),
  }
}

/** Supplier service — mock-backed, replace bodies with API calls later. */
export const supplierService = {
  async list(): Promise<Supplier[]> {
    return mockDb.getSnapshot().suppliers
  },

  async getById(id: string): Promise<Supplier | null> {
    return mockDb.getSnapshot().suppliers.find((supplier) => supplier.id === id) ?? null
  },

  async create(input: SupplierInput): Promise<Supplier> {
    const now = new Date().toISOString()
    const supplier: Supplier = {
      ...normalize(input),
      id: createMockId('sup'),
      createdAt: now,
      updatedAt: now,
    }

    mockDb.mutate((draft) => {
      if (draft.suppliers.some((item) => item.gstin === supplier.gstin)) {
        throw new Error('A supplier with this GSTIN already exists.')
      }
      draft.suppliers.push(supplier)
    })

    return supplier
  },

  async update(id: string, input: SupplierInput): Promise<Supplier> {
    const normalized = normalize(input)
    let updated: Supplier | undefined

    mockDb.mutate((draft) => {
      const index = draft.suppliers.findIndex((supplier) => supplier.id === id)
      if (index === -1) {
        throw new Error('Supplier not found.')
      }
      if (
        draft.suppliers.some(
          (supplier) => supplier.id !== id && supplier.gstin === normalized.gstin,
        )
      ) {
        throw new Error('A supplier with this GSTIN already exists.')
      }
      draft.suppliers[index] = {
        ...draft.suppliers[index],
        ...normalized,
        updatedAt: new Date().toISOString(),
      }
      updated = draft.suppliers[index]
    })

    if (!updated) {
      throw new Error('Supplier update failed.')
    }
    return updated
  },

  async remove(id: string): Promise<void> {
    mockDb.mutate((draft) => {
      const hasPurchases = draft.purchases.some((purchase) => purchase.supplierId === id)
      const hasPayments = draft.payments.some((payment) => payment.partyId === id)
      if (hasPurchases || hasPayments) {
        throw new Error(
          'This supplier has purchase bills or payments. Mark the supplier inactive instead.',
        )
      }
      draft.suppliers = draft.suppliers.filter((supplier) => supplier.id !== id)
    })
  },
}
