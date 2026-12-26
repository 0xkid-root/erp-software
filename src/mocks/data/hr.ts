import type {
  AttendanceRecord,
  BusinessExpense,
  LeaveRequest,
  PayrollRecord,
  SalaryPayment,
} from '@/features/staff/types/hr.types'

export const mockAttendance: AttendanceRecord[] = [
  // 2026-12-26 (Fri)
  { id: 'att_001', employeeId: 'stf_001', date: '2026-12-26', status: 'present', checkIn: '09:30', checkOut: '18:10', notes: '', updatedAt: '2026-12-26T18:10:00.000Z' },
  { id: 'att_002', employeeId: 'stf_002', date: '2026-12-26', status: 'present', checkIn: '09:15', checkOut: '18:30', notes: '', updatedAt: '2026-12-26T18:30:00.000Z' },
  { id: 'att_003', employeeId: 'stf_003', date: '2026-12-26', status: 'present', checkIn: '09:45', checkOut: '18:05', notes: '', updatedAt: '2026-12-26T18:05:00.000Z' },
  { id: 'att_004', employeeId: 'stf_004', date: '2026-12-26', status: 'half-day', checkIn: '09:40', checkOut: '13:30', notes: 'Personal work', updatedAt: '2026-12-26T13:30:00.000Z' },
  { id: 'att_005', employeeId: 'stf_005', date: '2026-12-26', status: 'present', checkIn: '08:55', checkOut: '17:45', notes: '', updatedAt: '2026-12-26T17:45:00.000Z' },
  // 2026-12-25
  { id: 'att_006', employeeId: 'stf_001', date: '2026-12-25', status: 'present', checkIn: '09:35', checkOut: '18:00', notes: '', updatedAt: '2026-12-25T18:00:00.000Z' },
  { id: 'att_007', employeeId: 'stf_002', date: '2026-12-25', status: 'leave', notes: 'Approved casual leave', updatedAt: '2026-12-25T09:00:00.000Z' },
  { id: 'att_008', employeeId: 'stf_003', date: '2026-12-25', status: 'present', checkIn: '09:50', checkOut: '18:15', notes: '', updatedAt: '2026-12-25T18:15:00.000Z' },
  { id: 'att_009', employeeId: 'stf_004', date: '2026-12-25', status: 'present', checkIn: '09:30', checkOut: '18:20', notes: '', updatedAt: '2026-12-25T18:20:00.000Z' },
  { id: 'att_010', employeeId: 'stf_005', date: '2026-12-25', status: 'absent', notes: 'No show', updatedAt: '2026-12-25T10:00:00.000Z' },
  // 2026-12-24
  { id: 'att_011', employeeId: 'stf_001', date: '2026-12-24', status: 'present', checkIn: '09:25', checkOut: '18:00', notes: '', updatedAt: '2026-12-24T18:00:00.000Z' },
  { id: 'att_012', employeeId: 'stf_002', date: '2026-12-24', status: 'present', checkIn: '09:20', checkOut: '18:10', notes: '', updatedAt: '2026-12-24T18:10:00.000Z' },
  { id: 'att_013', employeeId: 'stf_003', date: '2026-12-24', status: 'present', checkIn: '09:40', checkOut: '18:00', notes: '', updatedAt: '2026-12-24T18:00:00.000Z' },
  { id: 'att_014', employeeId: 'stf_004', date: '2026-12-24', status: 'present', checkIn: '09:35', checkOut: '18:05', notes: '', updatedAt: '2026-12-24T18:05:00.000Z' },
  { id: 'att_015', employeeId: 'stf_005', date: '2026-12-24', status: 'present', checkIn: '09:00', checkOut: '17:50', notes: '', updatedAt: '2026-12-24T17:50:00.000Z' },
  // 2026-12-23
  { id: 'att_016', employeeId: 'stf_001', date: '2026-12-23', status: 'present', checkIn: '09:30', checkOut: '18:00', notes: '', updatedAt: '2026-12-23T18:00:00.000Z' },
  { id: 'att_017', employeeId: 'stf_002', date: '2026-12-23', status: 'present', checkIn: '09:20', checkOut: '18:20', notes: '', updatedAt: '2026-12-23T18:20:00.000Z' },
  { id: 'att_018', employeeId: 'stf_003', date: '2026-12-23', status: 'half-day', checkIn: '09:45', checkOut: '14:00', notes: 'Bank work', updatedAt: '2026-12-23T14:00:00.000Z' },
  { id: 'att_019', employeeId: 'stf_004', date: '2026-12-23', status: 'absent', notes: 'Sick', updatedAt: '2026-12-23T10:00:00.000Z' },
  { id: 'att_020', employeeId: 'stf_005', date: '2026-12-23', status: 'present', checkIn: '08:50', checkOut: '17:55', notes: '', updatedAt: '2026-12-23T17:55:00.000Z' },
]

export const mockLeaveRequests: LeaveRequest[] = [
  { id: 'lv_001', employeeId: 'stf_002', type: 'casual', startDate: '2026-12-25', endDate: '2026-12-25', reason: 'Family function', status: 'approved', requestedAt: '2026-12-20T09:00:00.000Z', decidedAt: '2026-12-20T11:00:00.000Z', decisionNote: 'Approved' },
  { id: 'lv_002', employeeId: 'stf_004', type: 'sick', startDate: '2026-12-23', endDate: '2026-12-23', reason: 'Fever', status: 'approved', requestedAt: '2026-12-23T08:30:00.000Z', decidedAt: '2026-12-23T09:00:00.000Z', decisionNote: 'Approved' },
  { id: 'lv_003', employeeId: 'stf_003', type: 'earned', startDate: '2026-12-29', endDate: '2026-12-30', reason: 'Personal travel', status: 'pending', requestedAt: '2026-12-26T10:00:00.000Z' },
  { id: 'lv_004', employeeId: 'stf_005', type: 'unpaid', startDate: '2026-12-18', endDate: '2026-12-18', reason: 'Urgent work', status: 'rejected', requestedAt: '2026-12-17T10:00:00.000Z', decidedAt: '2026-12-17T12:00:00.000Z', decisionNote: 'Stock receiving scheduled' },
]

export const mockPayrollRecords: PayrollRecord[] = [
  {
    id: 'pr_001',
    payrollNumber: 'PAYROLL-2026-11-001',
    employeeId: 'stf_002',
    period: '2026-11',
    workingDays: 30,
    paidDays: 29,
    unpaidDays: 1,
    basicSalary: 28000,
    allowances: 1000,
    overtime: 0,
    bonus: 0,
    deductions: 933.33,
    advanceAdjustment: 0,
    grossSalary: 29000,
    netSalary: 28066.67,
    status: 'processed',
    generatedAt: '2026-11-30T10:00:00.000Z',
    notes: 'November payroll',
  },
  {
    id: 'pr_002',
    payrollNumber: 'PAYROLL-2026-11-002',
    employeeId: 'stf_004',
    period: '2026-11',
    workingDays: 30,
    paidDays: 30,
    unpaidDays: 0,
    basicSalary: 18000,
    allowances: 500,
    overtime: 1000,
    bonus: 0,
    deductions: 0,
    advanceAdjustment: 0,
    grossSalary: 19500,
    netSalary: 19500,
    status: 'approved',
    generatedAt: '2026-11-30T10:10:00.000Z',
    notes: 'November payroll',
  },
]

export const mockSalaryPayments: SalaryPayment[] = [
  {
    id: 'sp_001',
    payrollId: 'pr_001',
    employeeId: 'stf_002',
    date: '2026-12-01',
    amount: 28066.67,
    method: 'bank-transfer',
    reference: 'NEFT/HDFC/HR001',
    notes: 'November salary paid in full',
    isAdvance: false,
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'sp_002',
    payrollId: 'pr_002',
    employeeId: 'stf_004',
    date: '2026-12-01',
    amount: 10000,
    method: 'upi',
    reference: 'UPI/HR002',
    notes: 'Partial November salary',
    isAdvance: false,
    createdAt: '2026-12-01T10:30:00.000Z',
  },
  {
    id: 'sp_003',
    payrollId: '',
    employeeId: 'stf_004',
    date: '2026-12-15',
    amount: 2000,
    method: 'cash',
    reference: '',
    notes: 'Salary advance',
    isAdvance: true,
    createdAt: '2026-12-15T11:00:00.000Z',
  },
]

export const mockExpenses: BusinessExpense[] = [
  { id: 'exp_001', date: '2026-12-01', category: 'rent', amount: 35000, paymentMethod: 'bank-transfer', vendor: 'Sharma Properties', description: 'December showroom rent', receiptName: 'rent-dec.pdf', createdAt: '2026-12-01T09:00:00.000Z' },
  { id: 'exp_002', date: '2026-12-05', category: 'electricity', amount: 4820, paymentMethod: 'upi', vendor: 'JVVNL', description: 'November electricity bill', receiptName: '', createdAt: '2026-12-05T09:00:00.000Z' },
  { id: 'exp_003', date: '2026-12-10', category: 'transportation', amount: 2500, paymentMethod: 'cash', vendor: 'Local Transport', description: 'Tile delivery to site', receiptName: '', createdAt: '2026-12-10T09:00:00.000Z' },
  { id: 'exp_004', date: '2026-12-12', category: 'office-supplies', amount: 860, paymentMethod: 'cash', vendor: 'Stationery Mart', description: 'Invoice books and stationery', receiptName: '', createdAt: '2026-12-12T09:00:00.000Z' },
  { id: 'exp_005', date: '2026-12-20', category: 'maintenance', amount: 3200, paymentMethod: 'upi', vendor: 'CoolAir Services', description: 'AC servicing', receiptName: '', createdAt: '2026-12-20T09:00:00.000Z' },
]
