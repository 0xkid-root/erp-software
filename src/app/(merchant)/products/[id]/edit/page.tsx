import type { Metadata } from 'next'

import { ProductFormPage } from '@/features/products'

export const metadata: Metadata = {
  title: 'Edit product',
  description: 'Update product information, pricing, GST and industry-specific attributes.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <ProductFormPage productId={id} />
}
