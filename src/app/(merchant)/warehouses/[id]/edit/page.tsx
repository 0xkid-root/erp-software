import type { Metadata } from 'next'

import { WarehouseFormPage } from '@/features/warehouses'

export const metadata: Metadata = {
  title: 'Edit warehouse',
  description: 'Update warehouse contact, address, status and primary warehouse flag.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <WarehouseFormPage warehouseId={id} />
}
