import type { Metadata } from 'next'

import { QuotationFormPage } from '@/features/quotations'

export const metadata: Metadata = {
  title: 'Edit quotation',
  description: 'Update draft or sent quotation lines, discounts and validity.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <QuotationFormPage quotationId={id} />
}
