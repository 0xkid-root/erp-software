import { createMockId } from '@/services/mock-store'

import { mockDb } from '@/mocks/db'

import type { Category, CategoryInput } from '../types/category.types'

/**
 * Category service. Currently backed by the in-memory mock database; replace
 * the method bodies with API calls when the backend endpoints exist.
 */
export const categoryService = {
  async list(): Promise<Category[]> {
    return mockDb.getSnapshot().categories
  },

  async getById(id: string): Promise<Category | null> {
    return mockDb.getSnapshot().categories.find((category) => category.id === id) ?? null
  },

  async create(input: CategoryInput): Promise<Category> {
    const now = new Date().toISOString()
    const category: Category = {
      ...input,
      id: createMockId('cat'),
      createdAt: now,
      updatedAt: now,
    }

    mockDb.mutate((draft) => {
      const duplicate = draft.categories.some(
        (item) =>
          item.name.trim().toLowerCase() === input.name.trim().toLowerCase() &&
          item.parentId === input.parentId,
      )
      if (duplicate) {
        throw new Error('A category with this name already exists under the same parent.')
      }
      draft.categories.push(category)
    })

    return category
  },

  async update(id: string, input: CategoryInput): Promise<Category> {
    let updated: Category | undefined

    mockDb.mutate((draft) => {
      const index = draft.categories.findIndex((category) => category.id === id)
      if (index === -1) {
        throw new Error('Category not found.')
      }
      if (input.parentId === id) {
        throw new Error('A category cannot be its own parent.')
      }
      if (
        input.parentId &&
        draft.categories.some((category) => category.parentId === id) &&
        input.parentId !== draft.categories[index].parentId
      ) {
        throw new Error('Move child categories first before changing this parent category.')
      }
      draft.categories[index] = {
        ...draft.categories[index],
        ...input,
        updatedAt: new Date().toISOString(),
      }
      updated = draft.categories[index]
    })

    if (!updated) {
      throw new Error('Category update failed.')
    }
    return updated
  },

  async remove(id: string): Promise<void> {
    mockDb.mutate((draft) => {
      if (draft.categories.some((category) => category.parentId === id)) {
        throw new Error('Remove or move child categories before deleting this category.')
      }
      if (draft.products.some((product) => product.categoryId === id)) {
        throw new Error('Products are linked to this category. Reassign them first.')
      }
      draft.categories = draft.categories.filter((category) => category.id !== id)
    })
  },
}
