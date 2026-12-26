import type { Metadata } from 'next'

import { QuotationDetailPage } from '@/features/quotations'

export const metadata: Metadata = {
  title: 'Quotation details',
  description: 'Quotation preview, totals and conversion to a sales order.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <QuotationDetailPage quotationId={id} />
}
