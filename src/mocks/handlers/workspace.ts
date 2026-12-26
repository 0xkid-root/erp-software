import { getAllNavigationItems, getMerchantNavigation } from '@/config/navigation'
import { mockCategories } from '@/mocks/data/categories'
import { mockCustomers } from '@/mocks/data/customers'
import { mockInvoices } from '@/mocks/data/invoices'
import { mockProducts } from '@/mocks/data/products'
import {
  mockWorkspaceBusiness,
  mockWorkspaceBusinessOptions,
  mockWorkspaceNotifications,
  mockWorkspaceUser,
} from '@/mocks/data/workspace'

import { defineMockHandler } from './mock-handler'

type MockSearchItemType = 'page' | 'customer' | 'product' | 'invoice'

export interface MockSearchItem {
  id: string
  type: MockSearchItemType
  label: string
  description: string
  href: string
}

/**
 * Frontend-only search index: navigation entries plus a small sample of the
 * seeded products, customers and invoices. It is not a database-wide search.
 */
function buildSearchItems(): MockSearchItem[] {
  const categoryNames = new Map(mockCategories.map((category) => [category.id, category.name]))
  const customerNames = new Map(mockCustomers.map((customer) => [customer.id, customer.name]))

  const pageItems: MockSearchItem[] = getAllNavigationItems(
    getMerchantNavigation(mockWorkspaceBusiness.industryId),
  ).map((item) => ({
    id: `page-${item.id}`,
    type: 'page',
    label: item.label,
    description: item.description,
    href: item.href,
  }))

  const customerItems: MockSearchItem[] = mockCustomers.map((customer) => ({
    id: `customer-${customer.id}`,
    type: 'customer',
    label: customer.businessName || customer.name,
    description: `${customer.name} · ${customer.city || '—'} · ${customer.customerType}`,
    href: `/customers/${customer.id}`,
  }))

  const productItems: MockSearchItem[] = mockProducts.map((product) => ({
    id: `product-${product.id}`,
    type: 'product',
    label: product.name,
    description: `${product.brand} · ${categoryNames.get(product.categoryId) ?? 'Uncategorised'} · ${product.sku}`,
    href: `/products/${product.id}`,
  }))

  const invoiceItems: MockSearchItem[] = mockInvoices.map((invoice) => ({
    id: `invoice-${invoice.id}`,
    type: 'invoice',
    label: invoice.invoiceNumber,
    description: `${customerNames.get(invoice.customerId) ?? 'Walk-in customer'} · ${invoice.status}`,
    href: `/invoices/${invoice.id}`,
  }))

  return [...pageItems, ...customerItems, ...productItems, ...invoiceItems]
}

export const getWorkspaceShell = defineMockHandler(() => ({
  business: mockWorkspaceBusiness,
  businesses: mockWorkspaceBusinessOptions,
  user: mockWorkspaceUser,
  notifications: mockWorkspaceNotifications,
  searchItems: buildSearchItems(),
}))
