'use client'

import { useMemo, useState } from 'react'
import { CalculatorIcon, PlusIcon } from 'lucide-react'

import { ExportCsvButton, InlineAlert, ListToolbar, StatCard, StatusBadge } from '@/common/components/data'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { DataTable, type DataTableColumn } from '@/common/components/tables'
import { Button } from '@/common/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/common/components/ui/dialog'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { formatCurrency } from '@/common/utils'
import { roundTo2 } from '@/common/utils/money'
import { useMockDb } from '@/mocks/react'

import { PAYROLL_STATUS_LABELS, type PayrollRecord } from '../types/hr.types'
import { daysInMonth, getPayrollOutstanding, hrService } from '../services/hr.service'


export function PayrollPage() {
  const staff = useMockDb((s) => s.staff)
  const attendance = useMockDb((s) => s.attendance)
  const leaves = useMockDb((s) => s.leaveRequests)
  const payroll = useMockDb((s) => s.payrollRecords)
  const payments = useMockDb((s) => s.salaryPayments)
  const [period, setPeriod] = useState('2026-12')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const activeStaff = staff.filter((s) => s.status === 'active')
  const [form, setForm] = useState({
    employeeId: '', period: '2026-12', workingDays: 26, paidDays: 0, unpaidDays: 0, missingDays: 26, hasAttendanceRecords: false,
    basicSalary: 0, allowances: 0, overtime: 0, bonus: 0, deductions: 0, advanceAdjustment: 0, notes: ''
  })

  const rows = useMemo(() => payroll
    .filter((p) => p.period === period)
    .map((p) => ({ ...p, employeeName: staff.find((s)=>s.id===p.employeeId)?.name || 'Unknown', outstanding: getPayrollOutstanding(p, payments) }))
    .filter((p) => `${p.employeeName} ${p.payrollNumber} ${p.status}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a,b)=> b.generatedAt.localeCompare(a.generatedAt)), [payroll, period, staff, payments, query])

  const stats = useMemo(() => {
    const month = payroll.filter((p)=>p.period===period)
    return {
      employees: month.length,
      gross: month.reduce((s,p)=>s+p.grossSalary,0),
      deductions: month.reduce((s,p)=>s+p.deductions+p.advanceAdjustment,0),
      net: month.reduce((s,p)=>s+p.netSalary,0),
      pending: month.filter((p)=>p.status!=='processed').length,
    }
  }, [payroll, period])

  function computeForEmployee(employeeId: string, p: string) {
    const emp = staff.find((s)=>s.id===employeeId)
    const dim = daysInMonth(p)
    // configurable default: 6-day week => working days = days in month minus Sundays
    let sundays = 0
    for (let d=1; d<=dim; d++) { const dt=new Date(`${p}-${String(d).padStart(2,'0')}T00:00:00`); if (dt.getDay()===0) sundays++ }
    const workingDays = dim - sundays
    const monthAttendance = attendance.filter((a)=>a.employeeId===employeeId && a.date.startsWith(p))
    let paidDays = 0
    let unpaidDays = 0
    for (let d=1; d<=dim; d++) {
      const iso = `${p}-${String(d).padStart(2,'0')}`
      const dt=new Date(iso+'T00:00:00')
      if (dt.getDay()===0) continue // weekly off (configurable default)
      const rec = monthAttendance.find((a)=>a.date===iso)
      if (!rec) { // no record: treat as unpaid/absent for calculation transparency
        unpaidDays += 1
        continue
      }
      if (rec.status === 'present') paidDays += 1
      else if (rec.status === 'half-day') { paidDays += 0.5; unpaidDays += 0.5 }
      else if (rec.status === 'leave') {
        const leave = leaves.find((l)=>l.employeeId===employeeId && l.status==='approved' && iso>=l.startDate && iso<=l.endDate)
        if (leave && leave.type !== 'unpaid') paidDays += 1
        else unpaidDays += 1
      } else if (rec.status === 'absent') unpaidDays += 1
      else if (rec.status === 'weekly-off') { /* not counted */ }
    }
    // Missing attendance must be visible; do not silently assume full attendance.
    const hasAny = monthAttendance.length > 0
    const finalPaid = paidDays
    const finalUnpaid = unpaidDays
    const missingDays = Math.max(0, roundTo2(workingDays - paidDays - unpaidDays))
    const isDaily = emp?.salaryType === 'daily'
    const monthlyBase = Number(emp?.salaryAmount || 0)
    const basic = isDaily ? roundTo2(monthlyBase * finalPaid) : roundTo2(monthlyBase)
    const dailyRate = workingDays ? (isDaily ? monthlyBase : monthlyBase / workingDays) : 0
    const absenceDeduction = isDaily ? 0 : roundTo2(dailyRate * finalUnpaid)
    const advanceAdjustment = roundTo2(payments.filter((pay)=>pay.employeeId===employeeId && pay.isAdvance && pay.date.startsWith(p)).reduce((s,x)=>s+x.amount,0))
    return { workingDays, paidDays: roundTo2(finalPaid), unpaidDays: roundTo2(finalUnpaid), missingDays, hasAttendanceRecords: hasAny, basicSalary: basic, deductions: absenceDeduction, advanceAdjustment }
  }

  function openGenerate() {
    const first = activeStaff[0]
    const calc = first ? computeForEmployee(first.id, period) : null
    setForm({
      employeeId: first?.id || '', period,
      workingDays: calc?.workingDays ?? 26,
      paidDays: calc?.paidDays ?? 0,
      unpaidDays: calc?.unpaidDays ?? 0,
      missingDays: calc?.missingDays ?? (calc?.workingDays ?? 26),
      hasAttendanceRecords: calc?.hasAttendanceRecords ?? false,
      basicSalary: calc?.basicSalary || 0, allowances: 0, overtime: 0, bonus: 0, deductions: calc?.deductions || 0, advanceAdjustment: calc?.advanceAdjustment || 0, notes: ''
    })
    setError(null); setOpen(true)
  }

  function onEmployeeChange(employeeId: string) {
    const calc = computeForEmployee(employeeId, form.period)
    setForm((f)=>({ ...f, employeeId, ...calc }))
  }
  function onPeriodChange(p: string) {
    const calc = form.employeeId ? computeForEmployee(form.employeeId, p) : null
    setForm((f)=>({ ...f, period: p, ...(calc || {}) }))
  }

  const netPreview = roundTo2((Number(form.basicSalary)||0)+(Number(form.allowances)||0)+(Number(form.overtime)||0)+(Number(form.bonus)||0)-(Number(form.deductions)||0)-(Number(form.advanceAdjustment)||0))

  async function submit() {
    setError(null)
    try {
      await hrService.generatePayroll({
        employeeId: form.employeeId,
        period: form.period,
        workingDays: Number(form.workingDays),
        paidDays: Number(form.paidDays),
        unpaidDays: Number(form.unpaidDays),
        basicSalary: Number(form.basicSalary),
        allowances: Number(form.allowances),
        overtime: Number(form.overtime),
        bonus: Number(form.bonus),
        deductions: Number(form.deductions),
        advanceAdjustment: Number(form.advanceAdjustment),
        notes: form.notes,
      })
      setOpen(false)
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to generate payroll.') }
  }

  async function markStatus(id: string, status: PayrollRecord['status']) {
    setBusy(id); setError(null)
    try { await hrService.setPayrollStatus(id, status) } catch(e){ setError(e instanceof Error ? e.message : 'Unable to update payroll.') } finally { setBusy(null) }
  }

  const columns: DataTableColumn<(typeof rows)[number]>[] = [
    { id:'no', label:'Payroll #', header:'Payroll #', cell:(r)=> <div className="flex flex-col"><span className="font-medium text-foreground">{r.payrollNumber}</span><span className="text-xs text-muted-foreground">{r.period}</span></div> },
    { id:'emp', label:'Employee', header:'Employee', cell:(r)=> r.employeeName },
    { id:'days', label:'Paid days', header:'Days', cell:(r)=> <span className="tabular-nums">{r.paidDays}/{r.workingDays}</span> },
    { id:'gross', label:'Gross', header:'Gross', className:'text-right tabular-nums', headerClassName:'text-right', cell:(r)=> formatCurrency(r.grossSalary) },
    { id:'ded', label:'Deductions', header:'Deductions', className:'text-right tabular-nums', headerClassName:'text-right', cell:(r)=> formatCurrency(r.deductions + r.advanceAdjustment) },
    { id:'net', label:'Net', header:'Net salary', className:'text-right tabular-nums font-medium', headerClassName:'text-right', cell:(r)=> formatCurrency(r.netSalary) },
    { id:'status', label:'Status', header:'Status', cell:(r)=> <StatusBadge tone={r.status==='processed'?'success':r.status==='approved'?'info':'warning'}>{PAYROLL_STATUS_LABELS[r.status]}</StatusBadge> },
    { id:'out', label:'Outstanding', header:'Outstanding', className:'text-right tabular-nums', headerClassName:'text-right', cell:(r)=> formatCurrency(r.outstanding) },
    { id:'actions', label:'Actions', header:'Actions', cell:(r)=> <div className="flex gap-1">{r.status==='draft' && <Button size="sm" variant="outline" disabled={busy===r.id} onClick={()=>void markStatus(r.id,'approved')}>Approve</Button>}{r.status==='approved' && <Button size="sm" disabled={busy===r.id} onClick={()=>void markStatus(r.id,'processed')}>Mark processed</Button>}</div> },
  ]

  return (
    <PageContainer>
      <PageHeader title="Payroll" description="Monthly payroll generation using attendance/leave inputs and configurable salary rules. No duplicate payroll per employee per period." actions={<div className="flex flex-wrap gap-2"><ExportCsvButton filename={`payroll-${period}.csv`} headers={['Payroll #','Period','Employee','Paid Days','Working Days','Gross','Deductions+Advance','Net Salary','Outstanding','Status']} rows={rows.map((r)=>[r.payrollNumber,r.period,r.employeeName,r.paidDays,r.workingDays,r.grossSalary,r.deductions+r.advanceAdjustment,r.netSalary,r.outstanding,PAYROLL_STATUS_LABELS[r.status]])} /><Button onClick={openGenerate}><PlusIcon className="size-4" />Generate payroll</Button></div>} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Employees (period)" value={String(stats.employees)} tone="primary" />
        <StatCard label="Gross salary" value={formatCurrency(stats.gross)} tone="default" />
        <StatCard label="Deductions/Advances" value={formatCurrency(stats.deductions)} tone="warning" />
        <StatCard label="Net salary" value={formatCurrency(stats.net)} tone="success" />
        <StatCard label="Pending payroll" value={String(stats.pending)} tone={stats.pending? 'warning':'success'} />
      </div>
      {error ? <InlineAlert tone="error">{error}</InlineAlert> : null}
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm"><span className="text-muted-foreground">Payroll period</span><Input type="month" value={period} onChange={(e)=>setPeriod(e.target.value)} className="w-44" /></label>
        <ListToolbar searchValue={query} onSearchChange={setQuery} searchLabel="Search payroll" searchPlaceholder="Search employee/payroll..." showReset={Boolean(query)} onReset={()=>setQuery('')} />
      </div>
      <DataTable caption="Payroll records" columns={columns} data={rows} getRowId={(r)=>r.id} />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader><DialogTitle>Generate payroll</DialogTitle><DialogDescription>Review calculated values before saving. Formula: Net = Basic + Allowances + Overtime + Bonus - Deductions - Advance adjustments.</DialogDescription></DialogHeader>
          {error ? <InlineAlert tone="error">{error}</InlineAlert> : null}
          {(!form.hasAttendanceRecords || form.missingDays > 0) && (
            <InlineAlert tone="warning">
              {!form.hasAttendanceRecords
                ? 'No attendance records found for this employee/period. Missing attendance is not assumed as fully paid.'
                : `Missing attendance for ${form.missingDays} working day(s). Review attendance before final approval.`}
            </InlineAlert>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="flex flex-col gap-1 text-sm sm:col-span-2 lg:col-span-1"><span>Employee</span><NativeSelect value={form.employeeId} onChange={(e)=>onEmployeeChange(e.target.value)}><option value="">Select employee</option>{activeStaff.map((s)=><option key={s.id} value={s.id}>{s.name}</option>)}</NativeSelect></label>
            <label className="flex flex-col gap-1 text-sm"><span>Period</span><Input type="month" value={form.period} onChange={(e)=>onPeriodChange(e.target.value)} /></label>
            <label className="flex flex-col gap-1 text-sm"><span>Working days</span><Input type="number" value={form.workingDays} onChange={(e)=>setForm({...form, workingDays:Number(e.target.value)})} /></label>
            <label className="flex flex-col gap-1 text-sm"><span>Paid days</span><Input type="number" step="0.5" value={form.paidDays} onChange={(e)=>setForm({...form, paidDays:Number(e.target.value)})} /></label>
            <label className="flex flex-col gap-1 text-sm"><span>Unpaid days</span><Input type="number" step="0.5" value={form.unpaidDays} onChange={(e)=>setForm({...form, unpaidDays:Number(e.target.value)})} /></label>
            <label className="flex flex-col gap-1 text-sm"><span>Missing attendance days</span><Input type="number" step="0.5" value={form.missingDays} readOnly /></label>
            <label className="flex flex-col gap-1 text-sm"><span>Basic salary (â‚¹)</span><Input type="number" value={form.basicSalary} onChange={(e)=>setForm({...form, basicSalary:Number(e.target.value)})} /></label>
            <label className="flex flex-col gap-1 text-sm"><span>Allowances (â‚¹)</span><Input type="number" value={form.allowances} onChange={(e)=>setForm({...form, allowances:Number(e.target.value)})} /></label>
            <label className="flex flex-col gap-1 text-sm"><span>Overtime (â‚¹)</span><Input type="number" value={form.overtime} onChange={(e)=>setForm({...form, overtime:Number(e.target.value)})} /></label>
            <label className="flex flex-col gap-1 text-sm"><span>Bonus (â‚¹)</span><Input type="number" value={form.bonus} onChange={(e)=>setForm({...form, bonus:Number(e.target.value)})} /></label>
            <label className="flex flex-col gap-1 text-sm"><span>Deductions (â‚¹)</span><Input type="number" value={form.deductions} onChange={(e)=>setForm({...form, deductions:Number(e.target.value)})} /></label>
            <label className="flex flex-col gap-1 text-sm"><span>Advance adjustment (â‚¹)</span><Input type="number" value={form.advanceAdjustment} onChange={(e)=>setForm({...form, advanceAdjustment:Number(e.target.value)})} /></label>
            <label className="flex flex-col gap-1 text-sm sm:col-span-2 lg:col-span-3"><span>Notes</span><Input value={form.notes} onChange={(e)=>setForm({...form, notes:e.target.value})} /></label>
          </div>
          <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm"><span className="text-muted-foreground">Net salary preview: </span><span className="font-semibold tabular-nums text-foreground">{formatCurrency(netPreview)}</span></div>
          <DialogFooter><Button variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button onClick={()=>void submit()}><CalculatorIcon className="size-4" />Generate</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}
