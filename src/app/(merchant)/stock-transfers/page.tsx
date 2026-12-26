import type { Metadata } from 'next'

import { StockTransferListPage } from '@/features/warehouses'

export const metadata: Metadata = {
  title: 'Stock Transfers',
  description: 'Stock transfers between warehouses with draft, in-transit, received and cancelled states.',
}

export default function Page() {
  return <StockTransferListPage />
}
