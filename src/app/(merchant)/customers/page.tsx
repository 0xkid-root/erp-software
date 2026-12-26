import type { Metadata } from 'next'

import { CustomerListPage } from '@/features/customers'

export const metadata: Metadata = {
  title: 'Customers',
  description: 'Retail, wholesale, contractor and builder accounts with sales and outstanding balances.',
}

export default function Page() {
  return <CustomerListPage />
}
