import type { Metadata } from 'next'

import { InvoiceFormPage } from '@/features/billing'

export const metadata: Metadata = {
  title: 'Create GST invoice',
  description: 'Create a GST invoice with multiple products, discounts and CGST/SGST or IGST.',
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ customerId?: string }>
}) {
  const { customerId } = await searchParams
  return <InvoiceFormPage initialCustomerId={customerId} />
}
