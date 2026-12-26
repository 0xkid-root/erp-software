import type { Metadata } from 'next'

import { SalesOrderDetailPage } from '@/features/sales-orders'

export const metadata: Metadata = {
  title: 'Sales order details',
  description: 'Order items, totals, advance received and fulfilment status.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <SalesOrderDetailPage salesOrderId={id} />
}
