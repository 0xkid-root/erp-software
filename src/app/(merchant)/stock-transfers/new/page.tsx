import type { Metadata } from 'next'

import { StockTransferFormPage } from '@/features/warehouses'

export const metadata: Metadata = {
  title: 'New stock transfer',
  description: 'Move stock lots between warehouses without mixing shades or calibers.',
}

export default function Page() {
  return <StockTransferFormPage />
}
