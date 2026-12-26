import type { Invoice } from '@/features/billing/types/billing.types'
import type { BathroomSet } from '@/features/sanitaryware/types/bathroom-set.types'
import type { Category } from '@/features/categories/types/category.types'
import type { Customer } from '@/features/customers/types/customer.types'
import type { Delivery } from '@/features/deliveries/types/delivery.types'
import type {
  InventoryLot,
  StockAdjustment,
  StockMovement,
} from '@/features/inventory/types/inventory.types'
import type { Payment } from '@/features/payments/types/payment.types'
import type { Product } from '@/features/products/types/product.types'
import type { Project } from '@/features/projects/types/project.types'
import type { Purchase } from '@/features/purchases/types/purchase.types'
import type { Quotation } from '@/features/quotations/types/quotation.types'
import type { SalesOrder } from '@/features/sales-orders/types/sales-order.types'
import type { BusinessSettings } from '@/features/settings/types/settings.types'
import type { StaffMember } from '@/features/staff/types/staff.types'
import type {
  AttendanceRecord,
  BusinessExpense,
  LeaveRequest,
  PayrollRecord,
  SalaryPayment,
} from '@/features/staff/types/hr.types'
import type { Supplier } from '@/features/suppliers/types/supplier.types'
import type {
  StockTransfer,
  Warehouse,
} from '@/features/warehouses/types/warehouse.types'
import { createObservableStore } from '@/services/mock-store'

import { mockBathroomSets } from './data/bathroom-sets'
import { mockCategories } from './data/categories'
import { mockCustomers } from './data/customers'
import { mockDeliveries } from './data/deliveries'
import {
  mockAttendance,
  mockExpenses,
  mockLeaveRequests,
  mockPayrollRecords,
  mockSalaryPayments,
} from './data/hr'
import {
  mockInventoryLots,
  mockStockAdjustments,
  mockStockMovements,
} from './data/inventory'
import { mockInvoices } from './data/invoices'
import { mockPayments } from './data/payments'
import { mockProducts } from './data/products'
import { mockProjects } from './data/projects'
import { mockPurchases } from './data/purchases'
import { mockQuotations } from './data/quotations'
import { mockSalesOrders } from './data/sales-orders'
import { mockBusinessSettings } from './data/settings'
import { mockStaff } from './data/staff'
import { mockSuppliers } from './data/suppliers'
import { mockStockTransfers, mockWarehouses } from './data/warehouses'

/** Next numbers used by document-numbering services. */
export interface MockSequences {
  invoice: number
  quotation: number
  salesOrder: number
  purchase: number
  payment: number
  delivery: number
  project: number
  transfer: number
  adjustment: number
  bathroomSet: number
  payroll: number
  expense: number
}

/**
 * Complete in-memory mock database for the Tiles & Sanitaryware ERP frontend.
 * It lives only in the browser session: a page reload restores the seed data,
 * so nothing here is presented as persistent backend storage. Every module's
 * service layer reads and mutates this one store, which keeps IDs, balances
 * and cross-module workflows consistent.
 */
export interface MockDatabase {
  categories: Category[]
  products: Product[]
  customers: Customer[]
  suppliers: Supplier[]
  warehouses: Warehouse[]
  inventoryLots: InventoryLot[]
  stockMovements: StockMovement[]
  stockAdjustments: StockAdjustment[]
  stockTransfers: StockTransfer[]
  quotations: Quotation[]
  salesOrders: SalesOrder[]
  invoices: Invoice[]
  purchases: Purchase[]
  deliveries: Delivery[]
  payments: Payment[]
  projects: Project[]
  staff: StaffMember[]
  attendance: AttendanceRecord[]
  leaveRequests: LeaveRequest[]
  payrollRecords: PayrollRecord[]
  salaryPayments: SalaryPayment[]
  expenses: BusinessExpense[]
  bathroomSets: BathroomSet[]
  settings: BusinessSettings
  sequences: MockSequences
}

function createInitialDatabase(): MockDatabase {
  return {
    categories: [...mockCategories],
    products: [...mockProducts],
    customers: [...mockCustomers],
    suppliers: [...mockSuppliers],
    warehouses: [...mockWarehouses],
    inventoryLots: [...mockInventoryLots],
    stockMovements: [...mockStockMovements],
    stockAdjustments: [...mockStockAdjustments],
    stockTransfers: [...mockStockTransfers],
    quotations: [...mockQuotations],
    salesOrders: [...mockSalesOrders],
    invoices: [...mockInvoices],
    purchases: [...mockPurchases],
    deliveries: [...mockDeliveries],
    payments: [...mockPayments],
    projects: [...mockProjects],
    staff: [...mockStaff],
    attendance: [...mockAttendance],
    leaveRequests: [...mockLeaveRequests],
    payrollRecords: [...mockPayrollRecords],
    salaryPayments: [...mockSalaryPayments],
    expenses: [...mockExpenses],
    bathroomSets: [...mockBathroomSets],
    settings: structuredClone(mockBusinessSettings),
    sequences: {
      invoice: 151,
      quotation: 1007,
      salesOrder: 315,
      purchase: 93,
      payment: 514,
      delivery: 106,
      project: 24,
      transfer: 16,
      adjustment: 4,
      bathroomSet: 4,
      payroll: 3,
      expense: 6,
    },
  }
}

const store = createObservableStore<MockDatabase>(createInitialDatabase)

export interface MockDbClient {
  getSnapshot: () => MockDatabase
  subscribe: (listener: () => void) => () => void
  /** Applies a mutation recipe to a deep-cloned draft and publishes a new snapshot. */
  mutate: (recipe: (draft: MockDatabase) => void) => void
  reset: () => void
}

export const mockDb: MockDbClient = {
  getSnapshot: () => store.getState(),
  subscribe: (listener) => store.subscribe(listener),
  mutate: (recipe) => {
    store.setState((current) => {
      const draft = structuredClone(current)
      recipe(draft)
      return draft
    })
  },
  reset: () => store.reset(),
}
