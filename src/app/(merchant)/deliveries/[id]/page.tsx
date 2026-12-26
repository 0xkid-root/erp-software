import type { Metadata } from 'next'

import { DeliveryDetailPage } from '@/features/deliveries'

export const metadata: Metadata = {
  title: 'Delivery details',
  description: 'Delivery challan preview, delivered and pending quantities, and status actions.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <DeliveryDetailPage deliveryId={id} />
}
