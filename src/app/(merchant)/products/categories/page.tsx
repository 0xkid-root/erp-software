import type { Metadata } from 'next'

import { CategoryListPage } from '@/features/categories'

export const metadata: Metadata = {
  title: 'Product categories',
  description: 'Parent and child categories for tiles, sanitaryware, fittings and consumables.',
}

export default function Page() {
  return <CategoryListPage />
}
