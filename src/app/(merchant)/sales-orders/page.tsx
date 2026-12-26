import type { Metadata } from 'next'

import { SalesOrderListPage } from '@/features/sales-orders'

export const metadata: Metadata = {
  title: 'Sales Orders',
  description: 'Confirmed customer orders moving through processing, delivery and invoicing.',
}

export default function Page() {
  return <SalesOrderListPage />
}
