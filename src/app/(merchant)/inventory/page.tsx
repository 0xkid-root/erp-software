import type { Metadata } from 'next'

import { InventoryOverviewPage } from '@/features/inventory'

export const metadata: Metadata = {
  title: 'Inventory',
  description: 'Stock on hand by product and warehouse lot with shade, caliber and batch separation.',
}

export default function Page() {
  return <InventoryOverviewPage />
}
