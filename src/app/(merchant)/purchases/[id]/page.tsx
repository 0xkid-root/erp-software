import type { Metadata } from 'next'

import { PurchaseDetailPage } from '@/features/purchases'

export const metadata: Metadata = {
  title: 'Purchase details',
  description: 'Purchase bill items, GST totals, stock impact and payment history.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <PurchaseDetailPage purchaseId={id} />
}
