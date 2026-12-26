import type { Metadata } from 'next'

import { PaymentListPage } from '@/features/payments'

export const metadata: Metadata = {
  title: 'Payments Made',
  description: 'Payments made to suppliers against confirmed purchase bills.',
}

export default function Page() {
  return <PaymentListPage mode="made" />
}
