import type { Metadata } from 'next'

import { InvoiceFormPage } from '@/features/billing'

export const metadata: Metadata = {
  title: 'Edit draft invoice',
  description: 'Update a draft GST invoice before issuing it.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <InvoiceFormPage invoiceId={id} />
}
