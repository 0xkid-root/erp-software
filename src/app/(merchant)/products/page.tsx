import type { Metadata } from 'next'

import { ProductListPage } from '@/features/products'

export const metadata: Metadata = {
  title: 'Products',
  description:
    'Tiles, sanitaryware, bath fittings and consumable catalogue with pricing, GST and live stock.',
}

export default function Page() {
  return <ProductListPage />
}
