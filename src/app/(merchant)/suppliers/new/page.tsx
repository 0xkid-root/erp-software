import type { Metadata } from 'next'

import { SupplierFormPage } from '@/features/suppliers'

export const metadata: Metadata = {
  title: 'Add supplier',
  description: 'Register a brand, distributor or vendor with GST and payment terms.',
}

export default function Page() {
  return <SupplierFormPage />
}
