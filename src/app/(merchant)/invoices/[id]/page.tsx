import type { Metadata } from 'next'

import { InvoiceDetailPage } from '@/features/billing'

export const metadata: Metadata = {
  title: 'Invoice details',
  description: 'A4 invoice preview, GST breakup, payment status and payment history.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <InvoiceDetailPage invoiceId={id} />
}
