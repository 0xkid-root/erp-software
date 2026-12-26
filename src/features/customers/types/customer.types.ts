import type { Identifier } from '@/common/types'

export type CustomerType = 'retail' | 'wholesale' | 'contractor' | 'builder'

export type CustomerStatus = 'active' | 'inactive'

/**
 * Customer record. Only name and mobile are required — GSTIN and addresses are
 * optional so walk-in retail customers can be saved in seconds.
 */
export interface Customer {
  id: Identifier
  name: string
  mobile: string
  email: string
  gstin: string
  customerType: CustomerType
  businessName: string
  billingAddress: string
  shippingAddress: string
  city: string
  state: string
  pinCode: string
  status: CustomerStatus
  notes: string
  createdAt: string
  updatedAt: string
}

export type CustomerInput = Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>

export interface CustomerView extends Customer {
  totalSales: number
  outstandingAmount: number
  invoiceCount: number
}

export const CUSTOMER_TYPE_LABELS: Record<CustomerType, string> = {
  retail: 'Retail',
  wholesale: 'Wholesale',
  contractor: 'Contractor',
  builder: 'Builder',
}
