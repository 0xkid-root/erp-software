import { mockDb } from '@/mocks/db'
import { createMockId } from '@/services/mock-store'

import type { Customer, CustomerInput } from '../types/customer.types'

function normalize(input: CustomerInput): CustomerInput {
  return {
    ...input,
    name: input.name.trim(),
    mobile: input.mobile.trim(),
    email: input.email.trim(),
    gstin: input.gstin.trim().toUpperCase(),
    businessName: input.businessName.trim(),
    city: input.city.trim(),
    state: input.state.trim(),
  }
}

/** Customer service — mock-backed, replace bodies with API calls later. */
export const customerService = {
  async list(): Promise<Customer[]> {
    return mockDb.getSnapshot().customers
  },

  async getById(id: string): Promise<Customer | null> {
    return mockDb.getSnapshot().customers.find((customer) => customer.id === id) ?? null
  },

  async create(input: CustomerInput): Promise<Customer> {
    const now = new Date().toISOString()
    const customer: Customer = {
      ...normalize(input),
      id: createMockId('cus'),
      createdAt: now,
      updatedAt: now,
    }

    mockDb.mutate((draft) => {
      const duplicate = draft.customers.some(
        (item) => item.mobile.replace(/\D/g, '') === customer.mobile.replace(/\D/g, ''),
      )
      if (duplicate) {
        throw new Error('A customer with this mobile number already exists.')
      }
      if (customer.gstin) {
        const duplicateGstin = draft.customers.some(
          (item) => item.gstin && item.gstin === customer.gstin,
        )
        if (duplicateGstin) {
          throw new Error('A customer with this GSTIN already exists.')
        }
      }
      draft.customers.push(customer)
    })

    return customer
  },

  async update(id: string, input: CustomerInput): Promise<Customer> {
    const normalized = normalize(input)
    let updated: Customer | undefined

    mockDb.mutate((draft) => {
      const index = draft.customers.findIndex((customer) => customer.id === id)
      if (index === -1) {
        throw new Error('Customer not found.')
      }
      const duplicateMobile = draft.customers.some(
        (customer) =>
          customer.id !== id &&
          customer.mobile.replace(/\D/g, '') === normalized.mobile.replace(/\D/g, ''),
      )
      if (duplicateMobile) {
        throw new Error('A customer with this mobile number already exists.')
      }
      draft.customers[index] = {
        ...draft.customers[index],
        ...normalized,
        updatedAt: new Date().toISOString(),
      }
      updated = draft.customers[index]
    })

    if (!updated) {
      throw new Error('Customer update failed.')
    }
    return updated
  },

  async remove(id: string): Promise<void> {
    mockDb.mutate((draft) => {
      const hasInvoices = draft.invoices.some((invoice) => invoice.customerId === id)
      const hasOrders = draft.salesOrders.some((order) => order.customerId === id)
      const hasQuotations = draft.quotations.some((quotation) => quotation.customerId === id)
      const hasProjects = draft.projects.some((project) => project.customerId === id)
      const hasPayments = draft.payments.some((payment) => payment.partyId === id)
      if (hasInvoices || hasOrders || hasQuotations || hasProjects || hasPayments) {
        throw new Error(
          'This customer has sales documents or projects. Mark the customer inactive instead.',
        )
      }
      draft.customers = draft.customers.filter((customer) => customer.id !== id)
    })
  },
}
