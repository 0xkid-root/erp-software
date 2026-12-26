import type { Metadata } from 'next'

import { WarehouseDetailPage } from '@/features/warehouses'

export const metadata: Metadata = {
  title: 'Warehouse details',
  description: 'Warehouse contact details, stock summary and lot balances.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <WarehouseDetailPage warehouseId={id} />
}
