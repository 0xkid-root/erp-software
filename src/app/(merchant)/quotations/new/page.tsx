import type { Metadata } from 'next'

import { QuotationFormPage } from '@/features/quotations'

export const metadata: Metadata = {
  title: 'New quotation',
  description: 'Create a multi-product quotation with discounts, GST and validity dates.',
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ customerId?: string }>
}) {
  const { customerId } = await searchParams
  return <QuotationFormPage initialCustomerId={customerId} />
}
