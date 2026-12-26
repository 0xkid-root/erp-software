import { getPaymentAccount } from '@/config/payment-accounts'
import type { Customer } from '@/features/customers/types/customer.types'
import type { Supplier } from '@/features/suppliers/types/supplier.types'

import type { Payment } from '../types/payment.types'

export interface PaymentView extends Payment {
  partyName: string
  partyKindLabel: string
  accountName: string
  referenceHref: string | null
}

export function buildPaymentViews(
  payments: readonly Payment[],
  customers: readonly Customer[],
  suppliers: readonly Supplier[],
): PaymentView[] {
  const customerById = new Map(
    customers.map((customer) => [customer.id, customer.businessName || customer.name]),
  )
  const supplierById = new Map(suppliers.map((supplier) => [supplier.id, supplier.name]))

  return payments.map((payment) => {
    const isCustomer = payment.partyType === 'customer'
    const referenceHref =
      payment.referenceId && payment.referenceType === 'invoice'
        ? `/invoices/${payment.referenceId}`
        : payment.referenceId && payment.referenceType === 'purchase'
          ? `/purchases/${payment.referenceId}`
          : payment.referenceId && payment.referenceType === 'sales-order'
            ? `/sales-orders/${payment.referenceId}`
            : payment.referenceId && payment.referenceType === 'quotation'
              ? `/quotations/${payment.referenceId}`
              : null

    return {
      ...payment,
      partyName: isCustomer
        ? (customerById.get(payment.partyId) ?? 'Unknown customer')
        : (supplierById.get(payment.partyId) ?? 'Unknown supplier'),
      partyKindLabel: isCustomer ? 'Customer' : 'Supplier',
      accountName: getPaymentAccount(payment.accountId)?.name ?? 'Unassigned account',
      referenceHref,
    }
  })
}
