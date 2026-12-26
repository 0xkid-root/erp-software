import type { Metadata } from 'next'

import { SalesOrderFormPage } from '@/features/sales-orders'

export const metadata: Metadata = {
  title: 'New sales order',
  description: 'Create a confirmed customer order with products, rates and delivery expectations.',
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ customerId?: string }>
}) {
  const { customerId } = await searchParams
  return <SalesOrderFormPage initialCustomerId={customerId} />
}
