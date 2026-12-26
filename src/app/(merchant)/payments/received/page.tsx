import type { Metadata } from 'next'

import { PaymentListPage } from '@/features/payments'

export const metadata: Metadata = {
  title: 'Payments Received',
  description: 'Customer receipts against invoices, sales order advances and on-account advances.',
}

export default function Page() {
  return <PaymentListPage mode="received" />
}
