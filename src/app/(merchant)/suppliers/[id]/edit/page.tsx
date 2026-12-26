import type { Metadata } from 'next'

import { SupplierFormPage } from '@/features/suppliers'

export const metadata: Metadata = {
  title: 'Edit supplier',
  description: 'Update supplier contact, GST, address and commercial terms.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <SupplierFormPage supplierId={id} />
}
