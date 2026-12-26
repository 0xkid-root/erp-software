import type { Metadata } from 'next'

import { PaymentListPage } from '@/features/payments'

export const metadata: Metadata = {
  title: 'Payments',
  description: 'Customer receipts and supplier payments with references, methods and ledger impact.',
}

export default function Page() {
  return <PaymentListPage mode="all" />
}
