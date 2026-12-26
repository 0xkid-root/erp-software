import type { Metadata } from 'next'

import { SupplierDetailPage } from '@/features/suppliers'

export const metadata: Metadata = {
  title: 'Supplier details',
  description: 'Supplier profile, purchase history, payments and outstanding payable.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <SupplierDetailPage supplierId={id} />
}
