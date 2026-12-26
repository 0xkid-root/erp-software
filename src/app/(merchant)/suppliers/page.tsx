import type { Metadata } from 'next'

import { SupplierListPage } from '@/features/suppliers'

export const metadata: Metadata = {
  title: 'Suppliers',
  description: 'Brands, distributors and vendors with purchase history and outstanding payables.',
}

export default function Page() {
  return <SupplierListPage />
}
