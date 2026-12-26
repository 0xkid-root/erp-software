import type { Metadata } from 'next'

import { InventoryAdjustmentsPage } from '@/features/inventory'

export const metadata: Metadata = {
  title: 'Stock adjustments',
  description: 'Increase, decrease or write off stock with a traced reason.',
}

export default function Page() {
  return <InventoryAdjustmentsPage />
}
