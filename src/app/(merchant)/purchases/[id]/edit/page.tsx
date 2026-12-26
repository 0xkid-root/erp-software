import type { Metadata } from 'next'

import { PurchaseFormPage } from '@/features/purchases'

export const metadata: Metadata = {
  title: 'Edit draft purchase',
  description: 'Update a draft purchase bill before confirming it into stock.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <PurchaseFormPage purchaseId={id} />
}
