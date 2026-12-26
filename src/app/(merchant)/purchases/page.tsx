import type { Metadata } from 'next'

import { PurchaseListPage } from '@/features/purchases'

export const metadata: Metadata = {
  title: 'Purchases',
  description: 'Supplier purchase bills with GST, payment tracking and stock receiving.',
}

export default function Page() {
  return <PurchaseListPage />
}
