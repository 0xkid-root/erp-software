import type { Metadata } from 'next'

import { DeliveryListPage } from '@/features/deliveries'

export const metadata: Metadata = {
  title: 'Deliveries',
  description: 'Delivery challans with dispatch status, partial delivery and challan preview.',
}

export default function Page() {
  return <DeliveryListPage />
}
