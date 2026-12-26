import type { Identifier } from '@/common/types'

export type CategoryGroup = 'tiles' | 'sanitaryware' | 'fittings' | 'adhesives'

export type CategoryStatus = 'active' | 'inactive'

/**
 * Reusable category model: parent/child hierarchy, status and display order.
 * Parent categories hold leaf categories; products always link to a category id.
 */
export interface Category {
  id: Identifier
  name: string
  parentId: Identifier | null
  group: CategoryGroup
  description: string
  status: CategoryStatus
  createdAt: string
  updatedAt: string
}

export interface CategoryInput {
  name: string
  parentId: Identifier | null
  group: CategoryGroup
  description: string
  status: CategoryStatus
}
