import type { Metadata } from 'next'

import { ProductDetailPage } from '@/features/products'

export const metadata: Metadata = {
  title: 'Product details',
  description: 'Product information, pricing, GST, stock summary and variants.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <ProductDetailPage productId={id} />
}
