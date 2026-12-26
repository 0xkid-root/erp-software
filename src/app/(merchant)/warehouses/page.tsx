import type { Metadata } from 'next'

import { WarehouseListPage } from '@/features/warehouses'

export const metadata: Metadata = {
  title: 'Warehouses',
  description: 'Godowns, branches and showrooms with contact details and stock summaries.',
}

export default function Page() {
  return <WarehouseListPage />
}
