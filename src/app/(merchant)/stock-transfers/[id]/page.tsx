import type { Metadata } from 'next'

import { StockTransferDetailPage } from '@/features/warehouses'

export const metadata: Metadata = {
  title: 'Stock transfer details',
  description: 'Stock transfer lots, status timeline and dispatch/receive actions.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <StockTransferDetailPage transferId={id} />
}
