import type { Metadata } from 'next'

import { CustomerDetailPage } from '@/features/customers'

export const metadata: Metadata = {
  title: 'Customer details',
  description: 'Contact, GST, addresses, invoices, quotations, orders, payments and projects for a customer.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <CustomerDetailPage customerId={id} />
}
