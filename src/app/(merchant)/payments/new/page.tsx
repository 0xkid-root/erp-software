import type { Metadata } from 'next'

import { PaymentFormPage } from '@/features/payments'

export const metadata: Metadata = {
  title: 'Record payment',
  description: 'Record a customer receipt or supplier payment against a document in the mock ledger.',
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    direction?: string
    invoiceId?: string
    customerId?: string
    purchaseId?: string
    supplierId?: string
  }>
}) {
  const params = await searchParams
  return (
    <PaymentFormPage
      initialDirection={params.direction}
      initialInvoiceId={params.invoiceId}
      initialCustomerId={params.customerId}
      initialPurchaseId={params.purchaseId}
      initialSupplierId={params.supplierId}
    />
  )
}
