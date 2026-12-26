import type { Metadata } from 'next'

import { SalesOrderFormPage } from '@/features/sales-orders'

export const metadata: Metadata = {
  title: 'Edit sales order',
  description: 'Update a draft or confirmed sales order.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <SalesOrderFormPage salesOrderId={id} />
}
