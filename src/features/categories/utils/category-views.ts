import type { Product } from '@/features/products/types/product.types'

import type { Category, CategoryGroup } from '../types/category.types'

export const CATEGORY_GROUP_LABELS: Record<CategoryGroup, string> = {
  tiles: 'Tiles',
  sanitaryware: 'Sanitaryware',
  fittings: 'Bath Fittings',
  adhesives: 'Adhesives & Consumables',
}

export interface CategoryView extends Category {
  parentName: string | null
  productCount: number
  childCount: number
}

export function buildCategoryViews(
  categories: readonly Category[],
  products: readonly Product[],
): CategoryView[] {
  const nameById = new Map(categories.map((category) => [category.id, category.name]))
  const productCounts = new Map<string, number>()
  for (const product of products) {
    productCounts.set(product.categoryId, (productCounts.get(product.categoryId) ?? 0) + 1)
  }
  const childCounts = new Map<string, number>()
  for (const category of categories) {
    if (category.parentId) {
      childCounts.set(category.parentId, (childCounts.get(category.parentId) ?? 0) + 1)
    }
  }

  return categories.map((category) => ({
    ...category,
    parentName: category.parentId ? (nameById.get(category.parentId) ?? null) : null,
    productCount: productCounts.get(category.id) ?? 0,
    childCount: childCounts.get(category.id) ?? 0,
  }))
}

/** Flat alphabetical list of leaf categories for product forms and filters. */
export function getSelectableCategories(categories: readonly Category[]): Category[] {
  return [...categories].sort((a, b) => a.name.localeCompare(b.name))
}

export function getCategoryLabel(categories: readonly Category[], id: string): string {
  return categories.find((category) => category.id === id)?.name ?? 'Uncategorised'
}
