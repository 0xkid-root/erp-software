import { roundTo2 } from '@/common/utils/money'
import { mockDb } from '@/mocks/db'
import { createMockId } from '@/services/mock-store'

import type {
  AttendanceRecord,
  AttendanceStatus,
  BusinessExpense,
  LeaveRequest,
  LeaveStatus,
  PayrollRecord,
  PayrollStatus,
  SalaryPayment,
} from '../types/hr.types'
import type { StaffMember } from '../types/staff.types'

export function daysInMonth(period: string): number {
  const [y, m] = period.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}

export function isWeeklyOff(date: string, weeklyOffDay = 0): boolean {
  // 0 = Sunday
  const d = new Date(date + 'T00:00:00')
  return d.getDay() === weeklyOffDay
}

function calcNetSalary(input: {
  basicSalary: number
  allowances: number
  overtime: number
  bonus: number
  deductions: number
  advanceAdjustment: number
}) {
  return roundTo2(
    input.basicSalary + input.allowances + input.overtime + input.bonus - input.deductions - input.advanceAdjustment,
  )
}

export const hrService = {
  // Attendance
  async markAttendance(input: {
    employeeId: string
    date: string
    status: AttendanceStatus
    checkIn?: string
    checkOut?: string
    notes?: string
  }): Promise<AttendanceRecord> {
    let record: AttendanceRecord | undefined
    mockDb.mutate((draft) => {
      const employee = draft.staff.find((s) => s.id === input.employeeId)
      if (!employee) throw new Error('Employee not found.')
      if (!input.date) throw new Error('Attendance date is required.')
      const existing = draft.attendance.find((a) => a.employeeId === input.employeeId && a.date === input.date)
      const now = new Date().toISOString()
      if (existing) {
        existing.status = input.status
        existing.checkIn = input.checkIn || undefined
        existing.checkOut = input.checkOut || undefined
        existing.notes = input.notes?.trim() || ''
        existing.updatedAt = now
        record = existing
      } else {
        const created: AttendanceRecord = {
          id: createMockId('att'),
          employeeId: input.employeeId,
          date: input.date,
          status: input.status,
          checkIn: input.checkIn || undefined,
          checkOut: input.checkOut || undefined,
          notes: input.notes?.trim() || '',
          updatedAt: now,
        }
        draft.attendance.push(created)
        record = created
      }
    })
    if (!record) throw new Error('Unable to save attendance.')
    return record
  },

  // Leave
  async applyLeave(input: Omit<LeaveRequest, 'id' | 'status' | 'requestedAt' | 'decidedAt' | 'decisionNote'>): Promise<LeaveRequest> {
    let created: LeaveRequest | undefined
    mockDb.mutate((draft) => {
      if (!draft.staff.some((s) => s.id === input.employeeId)) throw new Error('Employee not found.')
      if (!input.startDate || !input.endDate) throw new Error('Leave start and end dates are required.')
      if (input.endDate < input.startDate) throw new Error('Leave end date cannot be before start date.')
      if (!input.reason.trim()) throw new Error('Leave reason is required.')
      const overlap = draft.leaveRequests.find((l) =>
        l.employeeId === input.employeeId &&
        l.status !== 'rejected' &&
        !(input.endDate < l.startDate || input.startDate > l.endDate),
      )
      if (overlap) {
        throw new Error(`Overlapping leave request exists (${overlap.startDate} to ${overlap.endDate}, ${overlap.status}).`)
      }
      created = {
        id: createMockId('lv'),
        employeeId: input.employeeId,
        type: input.type,
        startDate: input.startDate,
        endDate: input.endDate,
        reason: input.reason.trim(),
        status: 'pending',
        requestedAt: new Date().toISOString(),
      }
      draft.leaveRequests.push(created)
    })
    if (!created) throw new Error('Unable to submit leave request.')
    return created
  },

  async updateLeave(id: string, input: Omit<LeaveRequest, 'id' | 'status' | 'requestedAt' | 'decidedAt' | 'decisionNote'>): Promise<LeaveRequest> {
    let updated: LeaveRequest | undefined
    mockDb.mutate((draft) => {
      const index = draft.leaveRequests.findIndex((l) => l.id === id)
      if (index === -1) throw new Error('Leave request not found.')
      const current = draft.leaveRequests[index]
      if (current.status !== 'pending') throw new Error('Only pending leave requests can be edited.')
      if (!draft.staff.some((s) => s.id === input.employeeId)) throw new Error('Employee not found.')
      if (!input.startDate || !input.endDate) throw new Error('Leave start and end dates are required.')
      if (input.endDate < input.startDate) throw new Error('Leave end date cannot be before start date.')
      if (!input.reason.trim()) throw new Error('Leave reason is required.')
      const overlap = draft.leaveRequests.find((l) =>
        l.id !== id && l.employeeId === input.employeeId && l.status !== 'rejected' &&
        !(input.endDate < l.startDate || input.startDate > l.endDate),
      )
      if (overlap) throw new Error(`Overlapping leave request exists (${overlap.startDate} to ${overlap.endDate}, ${overlap.status}).`)
      draft.leaveRequests[index] = { ...current, ...input, reason: input.reason.trim() }
      updated = draft.leaveRequests[index]
    })
    if (!updated) throw new Error('Unable to update leave request.')
    return updated
  },

  async decideLeave(id: string, status: LeaveStatus, decisionNote = ''): Promise<LeaveRequest> {
    let updated: LeaveRequest | undefined
    mockDb.mutate((draft) => {
      const index = draft.leaveRequests.findIndex((l) => l.id === id)
      if (index === -1) throw new Error('Leave request not found.')
      const current = draft.leaveRequests[index]
      if (current.status !== 'pending') throw new Error('Only pending leave requests can be decided.')
      draft.leaveRequests[index] = {
        ...current,
        status,
        decidedAt: new Date().toISOString(),
        decisionNote: decisionNote.trim() || undefined,
      }
      updated = draft.leaveRequests[index]

      // If approved, mark attendance as leave for the range (without overwriting existing present/half-day unless absent)
      if (status === 'approved') {
        const start = new Date(current.startDate + 'T00:00:00')
        const end = new Date(current.endDate + 'T00:00:00')
        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
          const iso = d.toISOString().slice(0, 10)
          const existing = draft.attendance.find((a) => a.employeeId === current.employeeId && a.date === iso)
          if (existing) {
            if (existing.status === 'absent' || existing.status === 'leave') {
              existing.status = 'leave'
              existing.notes = `Approved ${current.type} leave`
              existing.updatedAt = new Date().toISOString()
            }
          } else {
            draft.attendance.push({
              id: createMockId('att'),
              employeeId: current.employeeId,
              date: iso,
              status: 'leave',
              notes: `Approved ${current.type} leave`,
              updatedAt: new Date().toISOString(),
            })
          }
        }
      }
    })
    if (!updated) throw new Error('Unable to update leave request.')
    return updated
  },

  // Payroll
  async generatePayroll(input: {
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
    notes?: string
  }): Promise<PayrollRecord> {
    let created: PayrollRecord | undefined
    mockDb.mutate((draft) => {
      const employee = draft.staff.find((s) => s.id === input.employeeId)
      if (!employee) throw new Error('Employee not found.')
      if (!/^\d{4}-\d{2}$/.test(input.period)) throw new Error('Select a valid payroll period.')
      const duplicate = draft.payrollRecords.find((p) => p.employeeId === input.employeeId && p.period === input.period)
      if (duplicate) throw new Error('Payroll for this employee and period already exists.')
      if (input.workingDays <= 0) throw new Error('Working days must be greater than zero.')
      if (input.paidDays < 0 || input.unpaidDays < 0) throw new Error('Days cannot be negative.')
      if (input.paidDays + input.unpaidDays > input.workingDays + 0.001) throw new Error('Paid + unpaid days cannot exceed working days.')

      const grossSalary = roundTo2(input.basicSalary + input.allowances + input.overtime + input.bonus)
      const netSalary = calcNetSalary(input)
      if (netSalary < 0) throw new Error('Net salary cannot be negative. Adjust deductions/advance.')
      const seq = (draft.sequences.payroll || 1)
      draft.sequences.payroll = seq + 1
      created = {
        id: createMockId('pr'),
        payrollNumber: `PAYROLL-${input.period}-${String(seq).padStart(3, '0')}`,
        employeeId: input.employeeId,
        period: input.period,
        workingDays: input.workingDays,
        paidDays: roundTo2(input.paidDays),
        unpaidDays: roundTo2(input.unpaidDays),
        basicSalary: roundTo2(input.basicSalary),
        allowances: roundTo2(input.allowances),
        overtime: roundTo2(input.overtime),
        bonus: roundTo2(input.bonus),
        deductions: roundTo2(input.deductions),
        advanceAdjustment: roundTo2(input.advanceAdjustment),
        grossSalary,
        netSalary,
        status: 'draft',
        generatedAt: new Date().toISOString(),
        notes: input.notes?.trim() || '',
      }
      draft.payrollRecords.push(created)
    })
    if (!created) throw new Error('Unable to generate payroll.')
    return created
  },

  async setPayrollStatus(id: string, status: PayrollStatus): Promise<PayrollRecord> {
    let updated: PayrollRecord | undefined
    mockDb.mutate((draft) => {
      const index = draft.payrollRecords.findIndex((p) => p.id === id)
      if (index === -1) throw new Error('Payroll record not found.')
      const current = draft.payrollRecords[index]
      const allowed: Record<PayrollStatus, PayrollStatus[]> = {
        draft: ['approved'],
        approved: ['processed'],
        processed: [],
      }
      if (!allowed[current.status].includes(status)) {
        throw new Error(`Cannot move payroll from ${current.status} to ${status}.`)
      }
      draft.payrollRecords[index] = { ...current, status }
      updated = draft.payrollRecords[index]
    })
    if (!updated) throw new Error('Unable to update payroll status.')
    return updated
  },

  // Salary payments
  async addSalaryPayment(input: Omit<SalaryPayment, 'id' | 'createdAt'>): Promise<SalaryPayment> {
    let created: SalaryPayment | undefined
    mockDb.mutate((draft) => {
      if (!draft.staff.some((s) => s.id === input.employeeId)) throw new Error('Employee not found.')
      if (!input.date) throw new Error('Payment date is required.')
      if (!Number.isFinite(input.amount) || input.amount <= 0) throw new Error('Payment amount must be greater than zero.')

      if (input.payrollId) {
        const payroll = draft.payrollRecords.find((p) => p.id === input.payrollId)
        if (!payroll) throw new Error('Payroll record not found.')
        if (payroll.employeeId !== input.employeeId) throw new Error('Payroll record does not belong to this employee.')
        const paid = draft.salaryPayments
          .filter((p) => p.payrollId === input.payrollId && !p.isAdvance)
          .reduce((sum, p) => sum + p.amount, 0)
        const outstanding = roundTo2(payroll.netSalary - paid)
        if (input.amount > outstanding + 0.001) {
          throw new Error(`Payment exceeds outstanding salary (Rs ${outstanding.toFixed(2)}).`)
        }
      }

      created = {
        id: createMockId('sp'),
        payrollId: input.payrollId || '',
        employeeId: input.employeeId,
        date: input.date,
        amount: roundTo2(input.amount),
        method: input.method,
        reference: input.reference?.trim() || '',
        notes: input.notes?.trim() || '',
        isAdvance: Boolean(input.isAdvance),
        createdAt: new Date().toISOString(),
      }
      draft.salaryPayments.push(created)
    })
    if (!created) throw new Error('Unable to record salary payment.')
    return created
  },

  // Expenses
  async saveExpense(input: Omit<BusinessExpense, 'id' | 'createdAt'> & { id?: string }): Promise<BusinessExpense> {
    let saved: BusinessExpense | undefined
    mockDb.mutate((draft) => {
      if (!input.date) throw new Error('Expense date is required.')
      if (!Number.isFinite(input.amount) || input.amount <= 0) throw new Error('Expense amount must be greater than zero.')
      if (!input.description.trim()) throw new Error('Expense description is required.')
      if (input.id) {
        const index = draft.expenses.findIndex((e) => e.id === input.id)
        if (index === -1) throw new Error('Expense not found.')
        draft.expenses[index] = { ...draft.expenses[index], ...input, id: input.id, description: input.description.trim(), vendor: input.vendor?.trim() || '', receiptName: input.receiptName || '' }
        saved = draft.expenses[index]
      } else {
        saved = {
          id: createMockId('exp'),
          date: input.date,
          category: input.category,
          amount: roundTo2(input.amount),
          paymentMethod: input.paymentMethod,
          vendor: input.vendor?.trim() || '',
          description: input.description.trim(),
          receiptName: input.receiptName || '',
          createdAt: new Date().toISOString(),
        }
        draft.expenses.push(saved)
      }
    })
    if (!saved) throw new Error('Unable to save expense.')
    return saved
  },

  async deleteExpense(id: string): Promise<void> {
    mockDb.mutate((draft) => {
      const exists = draft.expenses.some((e) => e.id === id)
      if (!exists) throw new Error('Expense not found.')
      draft.expenses = draft.expenses.filter((e) => e.id !== id)
    })
  },
}

export function getEmployeeName(staff: StaffMember[], id: string) {
  return staff.find((s) => s.id === id)?.name ?? 'Unknown employee'
}

export function getPayrollPaidAmount(payments: SalaryPayment[], payrollId: string) {
  return roundTo2(payments.filter((p) => p.payrollId === payrollId && !p.isAdvance).reduce((s, p) => s + p.amount, 0))
}

export function getPayrollOutstanding(payroll: PayrollRecord, payments: SalaryPayment[]) {
  return Math.max(0, roundTo2(payroll.netSalary - getPayrollPaidAmount(payments, payroll.id)))
}
