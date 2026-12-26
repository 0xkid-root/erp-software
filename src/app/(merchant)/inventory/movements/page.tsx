import type { Metadata } from 'next'

import { InventoryMovementsPage } from '@/features/inventory'

export const metadata: Metadata = {
  title: 'Stock movements',
  description: 'Stock in, stock out, transfers, damage and adjustment history.',
}

export default function Page() {
  return <InventoryMovementsPage />
}
