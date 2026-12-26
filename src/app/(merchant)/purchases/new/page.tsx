import type { Metadata } from 'next'

import { PurchaseFormPage } from '@/features/purchases'

export const metadata: Metadata = {
  title: 'New purchase',
  description: 'Record a supplier purchase bill and receive stock into the primary warehouse.',
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ supplierId?: string }>
}) {
  const { supplierId } = await searchParams
  return <PurchaseFormPage initialSupplierId={supplierId} />
}
