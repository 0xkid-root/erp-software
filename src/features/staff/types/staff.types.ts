export type StaffRole =
  | 'business-owner'
  | 'manager'
  | 'accountant'
  | 'sales-staff'
  | 'inventory-staff'

export type StaffStatus = 'active' | 'inactive'
export type EmploymentType = 'full-time' | 'part-time' | 'contract' | 'daily-wage'
export type SalaryType = 'monthly' | 'daily'

export interface StaffMember {
  id: string
  name: string
  mobile: string
  email: string
  role: StaffRole
  status: StaffStatus
  joinedAt: string
  // HR / employment fields (optional for backward compatibility with older records)
  designation?: string
  department?: string
  employmentType?: EmploymentType
  salaryType?: SalaryType
  salaryAmount?: number
  workLocation?: string
  emergencyContact?: string
}

export type StaffInput = Omit<StaffMember, 'id' | 'joinedAt'> & { joinedAt?: string }

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  'full-time': 'Full-time',
  'part-time': 'Part-time',
  contract: 'Contract',
  'daily-wage': 'Daily wage',
}

export const SALARY_TYPE_LABELS: Record<SalaryType, string> = {
  monthly: 'Monthly salary',
  daily: 'Daily wage',
}

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  'business-owner': 'Business Owner',
  manager: 'Manager',
  accountant: 'Accountant',
  'sales-staff': 'Sales Staff',
  'inventory-staff': 'Inventory Staff',
}

/** Frontend-only permission summary shown on the staff module. */
export const STAFF_ROLE_PERMISSIONS: Record<StaffRole, readonly string[]> = {
  'business-owner': [
    'Full access to all modules',
    'Manage staff, roles and settings',
    'View all reports',
  ],
  manager: [
    'Sales, purchase and inventory modules',
    'Reports and stock adjustments',
    'Cannot change business settings',
  ],
  accountant: [
    'Invoices, payments and GST reports',
    'Receivables and payables',
    'Read-only catalogue access',
  ],
  'sales-staff': [
    'Quotations, sales orders and invoices',
    'Customer records',
    'Read-only stock availability',
  ],
  'inventory-staff': [
    'Inventory, warehouses and stock transfers',
    'Purchase entry and stock adjustments',
    'Read-only product catalogue',
  ],
}
