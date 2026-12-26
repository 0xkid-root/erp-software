import type { Metadata } from 'next'

import { CustomerFormPage } from '@/features/customers'

export const metadata: Metadata = {
  title: 'Add customer',
  description: 'Create a customer with just a name and mobile number, adding GST and address when needed.',
}

export default function Page() {
  return <CustomerFormPage />
}
