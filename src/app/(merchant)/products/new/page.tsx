import type { Metadata } from 'next'

import { ProductFormPage } from '@/features/products'

export const metadata: Metadata = {
  title: 'Add product',
  description: 'Create a catalogue product with pricing, GST and industry-specific attributes.',
}

export default function Page() {
  return <ProductFormPage />
}
