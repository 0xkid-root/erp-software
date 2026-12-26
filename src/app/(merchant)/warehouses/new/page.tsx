import type { Metadata } from 'next'

import { WarehouseFormPage } from '@/features/warehouses'

export const metadata: Metadata = {
  title: 'Add warehouse',
  description: 'Add a godown, branch or showroom that holds stock.',
}

export default function Page() {
  return <WarehouseFormPage />
}
