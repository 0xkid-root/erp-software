'use client'

import { useMemo, useState } from 'react'
import { PrinterIcon } from 'lucide-react'

import { StatCard, StatusBadge } from '@/common/components/data'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { PrintableSheet } from '@/common/components/data'
import { Button } from '@/common/components/ui/button'
import { NativeSelect } from '@/common/components/ui/native-select'
import { formatCurrency, formatDate } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import { getPayrollOutstanding } from '../services/hr.service'

export function PayslipsPage() {
  const staff = useMockDb((s) => s.staff)
  const payroll = useMockDb((s) => s.payrollRecords)
  const payments = useMockDb((s) => s.salaryPayments)
  const settings = useMockDb((s) => s.settings)
  const [employeeId, setEmployeeId] = useState('')
  const [period, setPeriod] = useState('')
  const [selectedId, setSelectedId] = useState('')

  const rows = useMemo(() => payroll
    .filter((p) => (employeeId ? p.employeeId === employeeId : true))
    .filter((p) => (period ? p.period === period : true))
    .map((p) => ({ ...p, employee: staff.find((s)=>s.id===p.employeeId), outstanding: getPayrollOutstanding(p, payments) }))
    .sort((a,b)=> b.period.localeCompare(a.period) || b.generatedAt.localeCompare(a.generatedAt)), [payroll, staff, payments, employeeId, period])

  const selected = rows.find((r)=>r.id===selectedId) || rows[0]

  return (
    <PageContainer>
      <PageHeader title="Payslips" description="Professional payslips generated from actual payroll records. Print or save as PDF from browser print." actions={<Button variant="outline" onClick={()=>window.print()}><PrinterIcon className="size-4" />Print / Save PDF</Button>} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Payslips (filtered)" value={String(rows.length)} tone="primary" />
        <StatCard label="Employees" value={String(new Set(rows.map((r)=>r.employeeId)).size)} tone="default" />
        <StatCard label="Pending payment" value={String(rows.filter((r)=>r.outstanding>0).length)} tone={rows.some((r)=>r.outstanding>0)?'warning':'success'} />
      </div>
      <div className="flex flex-wrap gap-3 print:hidden">
        <NativeSelect className="sm:w-56" value={employeeId} onChange={(e)=>setEmployeeId(e.target.value)} aria-label="Employee">
          <option value="">All employees</option>{staff.map((s)=><option key={s.id} value={s.id}>{s.name}</option>)}
        </NativeSelect>
        <NativeSelect className="sm:w-44" value={period} onChange={(e)=>setPeriod(e.target.value)} aria-label="Period">
          <option value="">All periods</option>{Array.from(new Set(payroll.map((p)=>p.period))).sort().reverse().map((p)=><option key={p} value={p}>{p}</option>)}
        </NativeSelect>
        <NativeSelect className="sm:w-72" value={selected?.id || ''} onChange={(e)=>setSelectedId(e.target.value)} aria-label="Payslip">
          {rows.map((r)=><option key={r.id} value={r.id}>{r.payrollNumber} - {r.employee?.name}</option>)}
        </NativeSelect>
      </div>

      {selected ? (
        <PrintableSheet title="Payslip" className="max-w-4xl">
          <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
            <div>
              <p className="text-lg font-semibold text-foreground">{settings.businessName}</p>
              <p className="text-xs text-muted-foreground">{settings.addressLine1}, {settings.addressLine2}</p>
              <p className="text-xs text-muted-foreground">{settings.city}, {settings.state} {settings.pinCode} | GSTIN: {settings.gstin}</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">Payslip</p>
              <p className="text-sm font-medium text-foreground">{selected.payrollNumber}</p>
              <p className="text-xs text-muted-foreground">Period: {selected.period}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            <div><p className="text-xs text-muted-foreground">Employee name</p><p className="font-medium">{selected.employee?.name}</p></div>
            <div><p className="text-xs text-muted-foreground">Employee ID</p><p className="font-medium">{selected.employee?.id}</p></div>
            <div><p className="text-xs text-muted-foreground">Designation</p><p className="font-medium">{selected.employee?.designation || '-'}</p></div>
            <div><p className="text-xs text-muted-foreground">Department</p><p className="font-medium">{selected.employee?.department || '-'}</p></div>
            <div><p className="text-xs text-muted-foreground">Working days</p><p className="font-medium tabular-nums">{selected.workingDays}</p></div>
            <div><p className="text-xs text-muted-foreground">Paid days</p><p className="font-medium tabular-nums">{selected.paidDays}</p></div>
            <div><p className="text-xs text-muted-foreground">Unpaid days</p><p className="font-medium tabular-nums">{selected.unpaidDays}</p></div>
            <div><p className="text-xs text-muted-foreground">Payment status</p><StatusBadge tone={selected.outstanding<=0?'success':selected.outstanding<selected.netSalary?'warning':'danger'}>{selected.outstanding<=0?'Paid':selected.outstanding<selected.netSalary?'Partially paid':'Pending'}</StatusBadge></div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-border p-3">
              <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Earnings</p>
              <div className="space-y-1 text-sm"><div className="flex justify-between"><span>Basic salary</span><span className="tabular-nums">{formatCurrency(selected.basicSalary)}</span></div><div className="flex justify-between"><span>Allowances</span><span className="tabular-nums">{formatCurrency(selected.allowances)}</span></div><div className="flex justify-between"><span>Overtime</span><span className="tabular-nums">{formatCurrency(selected.overtime)}</span></div><div className="flex justify-between"><span>Bonus</span><span className="tabular-nums">{formatCurrency(selected.bonus)}</span></div><div className="flex justify-between border-t border-border pt-1 font-medium"><span>Gross salary</span><span className="tabular-nums">{formatCurrency(selected.grossSalary)}</span></div></div>
            </div>
            <div className="rounded-lg border border-border p-3">
              <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Deductions</p>
              <div className="space-y-1 text-sm"><div className="flex justify-between"><span>Deductions</span><span className="tabular-nums">{formatCurrency(selected.deductions)}</span></div><div className="flex justify-between"><span>Advance adjustment</span><span className="tabular-nums">{formatCurrency(selected.advanceAdjustment)}</span></div><div className="flex justify-between border-t border-border pt-1 font-medium"><span>Total deductions</span><span className="tabular-nums">{formatCurrency(selected.deductions + selected.advanceAdjustment)}</span></div></div>
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-3">
            <span className="text-base font-semibold text-foreground">Net salary</span>
            <span className="text-xl font-bold tabular-nums text-foreground">{formatCurrency(selected.netSalary)}</span>
          </div>
          <div className="flex justify-between text-xs text-muted-foreground"><span>Generated: {formatDate(selected.generatedAt.slice(0,10))}</span><span>Outstanding: {formatCurrency(selected.outstanding)}</span></div>
          <div className="mt-8 flex justify-between border-t border-border pt-6 text-xs text-muted-foreground"><span>Employee signature</span><span>Authorized signatory</span></div>
        </PrintableSheet>
      ) : <p className="text-sm text-muted-foreground">No payslip records found. Generate payroll first.</p>}
    </PageContainer>
  )
}
