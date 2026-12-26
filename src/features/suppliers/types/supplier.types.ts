import type { Identifier } from '@/common/types'

export type SupplierStatus = 'active' | 'inactive'

export interface Supplier {
  id: Identifier
  name: string
  contactPerson: string
  mobile: string
  email: string
  gstin: string
  address: string
  city: string
  state: string
  pinCode: string
  openingBalance: number
  paymentTermsDays: number
  status: SupplierStatus
  notes: string
  createdAt: string
  updatedAt: string
}

export type SupplierInput = Omit<Supplier, 'id' | 'createdAt' | 'updatedAt'>

export interface SupplierView extends Supplier {
  totalPurchases: number
  outstandingPayable: number
  purchaseCount: number
}
