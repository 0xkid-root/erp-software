import type { Metadata } from 'next'

import { QuotationListPage } from '@/features/quotations'

export const metadata: Metadata = {
  title: 'Quotations',
  description: 'Price estimates for customers that convert into sales orders once accepted.',
}

export default function Page() {
  return <QuotationListPage />
}
