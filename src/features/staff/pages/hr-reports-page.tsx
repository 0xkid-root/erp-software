'use client'

import { useMemo, useState } from 'react'
import { PrinterIcon } from 'lucide-react'

import { ExportCsvButton, ListToolbar, StatCard } from '@/common/components/data'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { Button } from '@/common/components/ui/button'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { formatCurrency, formatDate } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import { getPayrollOutstanding } from '../services/hr.service'
import { ATTENDANCE_STATUS_LABELS, EXPENSE_CATEGORY_LABELS, LEAVE_STATUS_LABELS, LEAVE_TYPE_LABELS, PAYROLL_STATUS_LABELS } from '../types/hr.types'

export function HrReportsPage() {
  const staff = useMockDb((s) => s.staff)
  const attendance = useMockDb((s) => s.attendance)
  const leaves = useMockDb((s) => s.leaveRequests)
  const payroll = useMockDb((s) => s.payrollRecords)
  const payments = useMockDb((s) => s.salaryPayments)
  const expenses = useMockDb((s) => s.expenses)

  const [period, setPeriod] = useState('2026-12')
  const [employeeId, setEmployeeId] = useState('')
  const [query, setQuery] = useState('')

  const emp = (id: string) => staff.find((s) => s.id === id)?.name || id
  const filteredStaff = staff.filter((s) => (employeeId ? s.id === employeeId : true)).filter((s)=> `${s.name} ${s.department||''} ${s.role}`.toLowerCase().includes(query.toLowerCase()))

  const monthAttendance = attendance.filter((a) => a.date.startsWith(period) && (employeeId ? a.employeeId === employeeId : true))
  const monthLeaves = leaves.filter((l) => (l.startDate.startsWith(period.slice(0,4)) ) && (employeeId ? l.employeeId === employeeId : true))
  const monthPayroll = payroll.filter((p) => p.period === period && (employeeId ? p.employeeId === employeeId : true))
  const monthPayments = payments.filter((p) => p.date.startsWith(period) && (employeeId ? p.employeeId === employeeId : true))
  const monthExpenses = expenses.filter((e) => e.date.startsWith(period))

  const stats = useMemo(() => ({
    employees: filteredStaff.length,
    present: monthAttendance.filter((a)=>a.status==='present').length,
    leaveCount: monthLeaves.length,
    payrollNet: monthPayroll.reduce((s,p)=>s+p.netSalary,0),
    paid: monthPayments.filter((p)=>!p.isAdvance && p.payrollId).reduce((s,p)=>s+p.amount,0),
    pending: monthPayroll.reduce((s,p)=>s+getPayrollOutstanding(p,payments),0),
    expenses: monthExpenses.reduce((s,e)=>s+e.amount,0),
  }), [filteredStaff.length, monthAttendance, monthLeaves, monthPayroll, monthPayments, monthExpenses, payments])

  return (
    <PageContainer>
      <PageHeader title="HR Reports" description="Attendance, leave, payroll, salary payments and expense reports derived from shared HR records." actions={<div className="flex flex-wrap gap-2"><ExportCsvButton filename={`hr-report-${period}.csv`} headers={['Section','Employee','Date/Period','Type/Status','Amount','Notes']} rows={[
            ...monthAttendance.map((a)=>['Attendance', emp(a.employeeId), a.date, a.status, '', a.notes||'']),
            ...monthLeaves.map((l)=>['Leave', emp(l.employeeId), `${l.startDate} to ${l.endDate}`, `${l.type}/${l.status}`, '', l.reason]),
            ...monthPayroll.map((p)=>['Payroll', emp(p.employeeId), p.period, p.status, p.netSalary, p.payrollNumber]),
            ...monthPayments.map((p)=>['Salary Payment', emp(p.employeeId), p.date, p.isAdvance?'advance':'salary', p.amount, p.reference||'']),
            ...monthExpenses.map((e)=>['Expense', '', e.date, e.category, e.amount, e.description]),
          ]} /><Button variant="outline" onClick={()=>window.print()}><PrinterIcon className="size-4" />Print / Save PDF</Button></div>} />
      <div className="flex flex-wrap items-end gap-3 print:hidden">
        <label className="flex flex-col gap-1 text-sm"><span className="text-muted-foreground">Period</span><Input type="month" value={period} onChange={(e)=>setPeriod(e.target.value)} className="w-44" /></label>
        <NativeSelect className="sm:w-56" value={employeeId} onChange={(e)=>setEmployeeId(e.target.value)} aria-label="Employee filter"><option value="">All employees</option>{staff.map((s)=><option key={s.id} value={s.id}>{s.name}</option>)}</NativeSelect>
        <ListToolbar searchValue={query} onSearchChange={setQuery} searchLabel="Search employee" searchPlaceholder="Search employee..." showReset={Boolean(query||employeeId)} onReset={()=>{setQuery('');setEmployeeId('')}} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Employees" value={String(stats.employees)} tone="primary" />
        <StatCard label="Present marks (month)" value={String(stats.present)} tone="success" />
        <StatCard label="Net payroll (month)" value={formatCurrency(stats.payrollNet)} tone="default" />
        <StatCard label="Pending salary" value={formatCurrency(stats.pending)} tone={stats.pending>0?'warning':'success'} />
        <StatCard label="Salary paid (month)" value={formatCurrency(stats.paid)} tone="success" />
        <StatCard label="Business expenses (month)" value={formatCurrency(stats.expenses)} tone="warning" />
        <StatCard label="Leave requests (year)" value={String(stats.leaveCount)} tone="default" />
      </div>

      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold text-foreground">Employee summary</h2>
        <div className="mt-3 overflow-x-auto"><table className="w-full text-sm"><thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase"><tr><th className="px-3 py-2">Employee</th><th className="px-3 py-2">Role</th><th className="px-3 py-2">Department</th><th className="px-3 py-2">Status</th><th className="px-3 py-2 text-right">Salary</th></tr></thead><tbody>{filteredStaff.map((s)=><tr key={s.id} className="border-t border-border"><td className="px-3 py-2 font-medium">{s.name}</td><td className="px-3 py-2">{s.role}</td><td className="px-3 py-2">{s.department||'-'}</td><td className="px-3 py-2">{s.status}</td><td className="px-3 py-2 text-right tabular-nums">{formatCurrency(s.salaryAmount||0)} {s.salaryType==='daily'?'/day':'/mo'}</td></tr>)}</tbody></table></div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold text-foreground">Monthly attendance report ({period})</h2>
        <div className="mt-3 overflow-x-auto"><table className="w-full text-sm"><thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase"><tr><th className="px-3 py-2">Date</th><th className="px-3 py-2">Employee</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">In</th><th className="px-3 py-2">Out</th></tr></thead><tbody>{monthAttendance.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,100).map((a)=><tr key={a.id} className="border-t border-border"><td className="px-3 py-2">{formatDate(a.date)}</td><td className="px-3 py-2">{emp(a.employeeId)}</td><td className="px-3 py-2">{ATTENDANCE_STATUS_LABELS[a.status]}</td><td className="px-3 py-2">{a.checkIn||'-'}</td><td className="px-3 py-2">{a.checkOut||'-'}</td></tr>)}{monthAttendance.length===0 && <tr><td className="px-3 py-3 text-muted-foreground" colSpan={5}>No attendance records for this filter.</td></tr>}</tbody></table></div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold text-foreground">Leave report</h2>
        <div className="mt-3 overflow-x-auto"><table className="w-full text-sm"><thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase"><tr><th className="px-3 py-2">Employee</th><th className="px-3 py-2">Type</th><th className="px-3 py-2">Dates</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Reason</th></tr></thead><tbody>{monthLeaves.map((l)=><tr key={l.id} className="border-t border-border"><td className="px-3 py-2">{emp(l.employeeId)}</td><td className="px-3 py-2">{LEAVE_TYPE_LABELS[l.type]}</td><td className="px-3 py-2">{formatDate(l.startDate)} - {formatDate(l.endDate)}</td><td className="px-3 py-2">{LEAVE_STATUS_LABELS[l.status]}</td><td className="px-3 py-2 text-muted-foreground">{l.reason}</td></tr>)}{monthLeaves.length===0 && <tr><td className="px-3 py-3 text-muted-foreground" colSpan={5}>No leave records.</td></tr>}</tbody></table></div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold text-foreground">Monthly payroll report ({period})</h2>
        <div className="mt-3 overflow-x-auto"><table className="w-full text-sm"><thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase"><tr><th className="px-3 py-2">Payroll #</th><th className="px-3 py-2">Employee</th><th className="px-3 py-2 text-right">Gross</th><th className="px-3 py-2 text-right">Deductions</th><th className="px-3 py-2 text-right">Net</th><th className="px-3 py-2 text-right">Outstanding</th><th className="px-3 py-2">Status</th></tr></thead><tbody>{monthPayroll.map((p)=>{ const out=getPayrollOutstanding(p,payments); return <tr key={p.id} className="border-t border-border"><td className="px-3 py-2">{p.payrollNumber}</td><td className="px-3 py-2">{emp(p.employeeId)}</td><td className="px-3 py-2 text-right tabular-nums">{formatCurrency(p.grossSalary)}</td><td className="px-3 py-2 text-right tabular-nums">{formatCurrency(p.deductions+p.advanceAdjustment)}</td><td className="px-3 py-2 text-right tabular-nums font-medium">{formatCurrency(p.netSalary)}</td><td className="px-3 py-2 text-right tabular-nums">{formatCurrency(out)}</td><td className="px-3 py-2">{PAYROLL_STATUS_LABELS[p.status]}</td></tr> })}{monthPayroll.length===0 && <tr><td className="px-3 py-3 text-muted-foreground" colSpan={7}>No payroll records for this period.</td></tr>}</tbody></table></div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold text-foreground">Salary payment / pending salary report</h2>
        <div className="mt-3 overflow-x-auto"><table className="w-full text-sm"><thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase"><tr><th className="px-3 py-2">Date</th><th className="px-3 py-2">Employee</th><th className="px-3 py-2">Type</th><th className="px-3 py-2">Method</th><th className="px-3 py-2 text-right">Amount</th></tr></thead><tbody>{monthPayments.map((p)=><tr key={p.id} className="border-t border-border"><td className="px-3 py-2">{formatDate(p.date)}</td><td className="px-3 py-2">{emp(p.employeeId)}</td><td className="px-3 py-2">{p.isAdvance?'Advance':'Salary payment'}</td><td className="px-3 py-2">{p.method}</td><td className="px-3 py-2 text-right tabular-nums">{formatCurrency(p.amount)}</td></tr>)}{monthPayments.length===0 && <tr><td className="px-3 py-3 text-muted-foreground" colSpan={5}>No salary payments for this period.</td></tr>}</tbody></table></div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold text-foreground">Business expenses report ({period})</h2>
        <div className="mt-3 overflow-x-auto"><table className="w-full text-sm"><thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase"><tr><th className="px-3 py-2">Date</th><th className="px-3 py-2">Category</th><th className="px-3 py-2">Description</th><th className="px-3 py-2">Vendor</th><th className="px-3 py-2 text-right">Amount</th></tr></thead><tbody>{monthExpenses.map((e)=><tr key={e.id} className="border-t border-border"><td className="px-3 py-2">{formatDate(e.date)}</td><td className="px-3 py-2">{EXPENSE_CATEGORY_LABELS[e.category]}</td><td className="px-3 py-2">{e.description}</td><td className="px-3 py-2">{e.vendor||'-'}</td><td className="px-3 py-2 text-right tabular-nums">{formatCurrency(e.amount)}</td></tr>)}{monthExpenses.length===0 && <tr><td className="px-3 py-3 text-muted-foreground" colSpan={5}>No expenses for this period.</td></tr>}</tbody></table></div>
      </section>
    </PageContainer>
  )
}
