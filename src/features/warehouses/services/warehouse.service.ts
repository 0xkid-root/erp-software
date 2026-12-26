import { mockDb } from '@/mocks/db'
import { createMockId } from '@/services/mock-store'

import type { Warehouse, WarehouseInput } from '../types/warehouse.types'

function normalize(input: WarehouseInput): WarehouseInput {
  return {
    ...input,
    name: input.name.trim(),
    code: input.code.trim().toUpperCase(),
    address: input.address.trim(),
    city: input.city.trim(),
    state: input.state.trim(),
    contactPerson: input.contactPerson.trim(),
    mobile: input.mobile.trim(),
  }
}

/** Warehouse service — mock-backed, replace bodies with API calls later. */
export const warehouseService = {
  async create(input: WarehouseInput): Promise<Warehouse> {
    const now = new Date().toISOString()
    const normalized = normalize(input)
    const warehouse: Warehouse = {
      ...normalized,
      id: createMockId('wh'),
      createdAt: now,
      updatedAt: now,
    }

    mockDb.mutate((draft) => {
      if (draft.warehouses.some((item) => item.code === warehouse.code)) {
        throw new Error(`Warehouse code ${warehouse.code} is already in use.`)
      }
      if (draft.warehouses.some((item) => item.name.toLowerCase() === warehouse.name.toLowerCase())) {
        throw new Error('A warehouse with this name already exists.')
      }
      if (warehouse.isPrimary) {
        for (const item of draft.warehouses) item.isPrimary = false
      }
      if (!warehouse.isPrimary && !draft.warehouses.some((item) => item.isPrimary)) {
        warehouse.isPrimary = true
      }
      draft.warehouses.push(warehouse)
    })

    return warehouse
  },

  async update(id: string, input: WarehouseInput): Promise<Warehouse> {
    const normalized = normalize(input)
    let updated: Warehouse | undefined

    mockDb.mutate((draft) => {
      const index = draft.warehouses.findIndex((warehouse) => warehouse.id === id)
      if (index === -1) {
        throw new Error('Warehouse not found.')
      }
      const current = draft.warehouses[index]
      if (
        draft.warehouses.some((item) => item.id !== id && item.code === normalized.code)
      ) {
        throw new Error(`Warehouse code ${normalized.code} is already in use.`)
      }
      if (
        normalized.status === 'inactive' &&
        current.isPrimary &&
        normalized.isPrimary
      ) {
        throw new Error(
          'Set another warehouse as primary before marking the primary warehouse inactive.',
        )
      }
      if (normalized.isPrimary) {
        for (const item of draft.warehouses) item.isPrimary = false
      }
      draft.warehouses[index] = {
        ...current,
        ...normalized,
        updatedAt: new Date().toISOString(),
      }
      updated = draft.warehouses[index]
    })

    if (!updated) {
      throw new Error('Warehouse update failed.')
    }
    return updated
  },
}
