import type { Metadata } from 'next'

import { CustomerFormPage } from '@/features/customers'

export const metadata: Metadata = {
  title: 'Edit customer',
  description: 'Update customer contact, GST and address details.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <CustomerFormPage customerId={id} />
}
