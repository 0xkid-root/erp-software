export type AttendanceStatus = 'present' | 'absent' | 'half-day' | 'leave' | 'weekly-off'

export interface AttendanceRecord {
  id: string
  employeeId: string
  date: string // YYYY-MM-DD
  status: AttendanceStatus
  checkIn?: string
  checkOut?: string
  notes: string
  updatedAt: string
}

export type LeaveType = 'casual' | 'sick' | 'earned' | 'unpaid'
export type LeaveStatus = 'pending' | 'approved' | 'rejected'

export interface LeaveRequest {
  id: string
  employeeId: string
  type: LeaveType
  startDate: string
  endDate: string
  reason: string
  status: LeaveStatus
  requestedAt: string
  decidedAt?: string
  decisionNote?: string
}

export type PayrollStatus = 'draft' | 'approved' | 'processed'

export interface PayrollRecord {
  id: string
  payrollNumber: string
  employeeId: string
  period: string // YYYY-MM
  workingDays: number
  paidDays: number
  unpaidDays: number
  basicSalary: number
  allowances: number
  overtime: number
  bonus: number
  deductions: number
  advanceAdjustment: number
  grossSalary: number
  netSalary: number
  status: PayrollStatus
  generatedAt: string
  notes: string
}

export type SalaryPaymentMethod = 'cash' | 'upi' | 'bank-transfer' | 'cheque' | 'other'

export interface SalaryPayment {
  id: string
  payrollId: string
  employeeId: string
  date: string
  amount: number
  method: SalaryPaymentMethod
  reference: string
  notes: string
  isAdvance: boolean
  createdAt: string
}

export type ExpenseCategory =
  | 'rent'
  | 'electricity'
  | 'water'
  | 'internet'
  | 'transportation'
  | 'loading-unloading'
  | 'maintenance'
  | 'office-supplies'
  | 'employee-welfare'
  | 'other'

export interface BusinessExpense {
  id: string
  date: string
  category: ExpenseCategory
  amount: number
  paymentMethod: SalaryPaymentMethod
  vendor: string
  description: string
  receiptName?: string
  createdAt: string
}

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: 'Present',
  absent: 'Absent',
  'half-day': 'Half Day',
  leave: 'On Leave',
  'weekly-off': 'Weekly Off',
}

export const LEAVE_TYPE_LABELS: Record<LeaveType, string> = {
  casual: 'Casual Leave',
  sick: 'Sick Leave',
  earned: 'Earned Leave',
  unpaid: 'Unpaid Leave',
}

export const LEAVE_STATUS_LABELS: Record<LeaveStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
}

export const PAYROLL_STATUS_LABELS: Record<PayrollStatus, string> = {
  draft: 'Draft',
  approved: 'Approved',
  processed: 'Processed',
}

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  rent: 'Rent',
  electricity: 'Electricity',
  water: 'Water',
  internet: 'Internet',
  transportation: 'Transportation',
  'loading-unloading': 'Loading & Unloading',
  maintenance: 'Maintenance',
  'office-supplies': 'Office Supplies',
  'employee-welfare': 'Employee Welfare',
  other: 'Other',
}

export const PAYMENT_METHOD_LABELS: Record<SalaryPaymentMethod, string> = {
  cash: 'Cash',
  upi: 'UPI',
  'bank-transfer': 'Bank Transfer',
  cheque: 'Cheque',
  other: 'Other',
}
