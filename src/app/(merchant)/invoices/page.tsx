import type { Metadata } from 'next'

import { InvoiceListPage } from '@/features/billing'

export const metadata: Metadata = {
  title: 'GST Invoices',
  description: 'GST invoices with CGST/SGST or IGST, payment status and outstanding balances.',
}

export default function Page() {
  return <InvoiceListPage />
}
