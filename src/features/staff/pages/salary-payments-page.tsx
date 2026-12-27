'use client'

import { useMemo, useState } from 'react'
import { PlusIcon } from 'lucide-react'

import { ExportCsvButton, InlineAlert, ListToolbar, StatCard, StatusBadge } from '@/common/components/data'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { DataTable, type DataTableColumn } from '@/common/components/tables'
import { Button } from '@/common/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/common/components/ui/dialog'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { formatCurrency, formatDate, todayISO } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import { PAYMENT_METHOD_LABELS, type SalaryPaymentMethod } from '../types/hr.types'
import { getPayrollOutstanding, hrService } from '../services/hr.service'

export function SalaryPaymentsPage() {
  const staff = useMockDb((s) => s.staff)
  const payroll = useMockDb((s) => s.payrollRecords)
  const payments = useMockDb((s) => s.salaryPayments)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({ payrollId: '', employeeId: '', date: todayISO(), amount: 0, method: 'cash' as SalaryPaymentMethod, reference: '', notes: '', isAdvance: false })

  const rows = useMemo(() => payments
    .map((p) => ({ ...p, employeeName: staff.find((s)=>s.id===p.employeeId)?.name || 'Unknown', payrollNumber: payroll.find((r)=>r.id===p.payrollId)?.payrollNumber || (p.isAdvance ? 'Advance' : '-') }))
    .filter((p) => `${p.employeeName} ${p.payrollNumber} ${p.reference} ${p.method}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a,b)=> b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)), [payments, staff, payroll, query])

  const stats = useMemo(() => {
    const payable = payroll.reduce((s,p)=>s+p.netSalary,0)
    const paid = payments.filter((p)=>!p.isAdvance && p.payrollId).reduce((s,p)=>s+p.amount,0)
    const advances = payments.filter((p)=>p.isAdvance).reduce((s,p)=>s+p.amount,0)
    return { payable, paid, pending: Math.max(0, payable - paid), advances }
  }, [payroll, payments])

  const outstandingForSelected = useMemo(() => {
    const pr = payroll.find((p)=>p.id===form.payrollId)
    return pr ? getPayrollOutstanding(pr, payments) : 0
  }, [form.payrollId, payroll, payments])

  function openNew() {
    setError(null)
    const first = payroll.find((p)=> getPayrollOutstanding(p, payments) > 0)
    setForm({ payrollId: first?.id || '', employeeId: first?.employeeId || staff[0]?.id || '', date: todayISO(), amount: first ? getPayrollOutstanding(first, payments) : 0, method:'bank-transfer', reference:'', notes:'', isAdvance:false })
    setOpen(true)
  }

  function onPayrollChange(payrollId: string) {
    const pr = payroll.find((p)=>p.id===payrollId)
    setForm((f)=>({ ...f, payrollId, employeeId: pr?.employeeId || f.employeeId, amount: pr ? getPayrollOutstanding(pr, payments) : f.amount, isAdvance: false }))
  }

  async function submit() {
    setError(null)
    try {
      await hrService.addSalaryPayment({
        payrollId: form.isAdvance ? '' : form.payrollId,
        employeeId: form.employeeId,
        date: form.date,
        amount: Number(form.amount),
        method: form.method,
        reference: form.reference,
        notes: form.notes,
        isAdvance: form.isAdvance,
      })
      setOpen(false)
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to record payment.') }
  }

  const columns: DataTableColumn<(typeof rows)[number]>[] = [
    { id:'date', label:'Date', header:'Date', cell:(r)=> formatDate(r.date) },
    { id:'emp', label:'Employee', header:'Employee', cell:(r)=> <div className="flex flex-col"><span className="font-medium text-foreground">{r.employeeName}</span><span className="text-xs text-muted-foreground">{r.payrollNumber}</span></div> },
    { id:'type', label:'Type', header:'Type', cell:(r)=> <StatusBadge tone={r.isAdvance?'warning':'success'}>{r.isAdvance ? 'Advance' : 'Salary payment'}</StatusBadge> },
    { id:'method', label:'Method', header:'Method', cell:(r)=> PAYMENT_METHOD_LABELS[r.method] },
    { id:'ref', label:'Reference', header:'Reference', cell:(r)=> r.reference || '-' },
    { id:'amount', label:'Amount', header:'Amount', className:'text-right tabular-nums font-medium', headerClassName:'text-right', cell:(r)=> formatCurrency(r.amount) },
    { id:'notes', label:'Notes', header:'Notes', cell:(r)=> <span className="text-muted-foreground">{r.notes || '-'}</span> },
  ]

  return (
    <PageContainer>
      <PageHeader title="Salary Payments" description="Salary payouts, partial payments and advances. Salary is marked paid only when fully settled." actions={<div className="flex flex-wrap gap-2"><ExportCsvButton filename="salary-payments.csv" headers={['Date','Employee','Payroll #','Type','Method','Reference','Amount','Notes']} rows={rows.map((r)=>[r.date,r.employeeName,r.payrollNumber,r.isAdvance?'Advance':'Salary payment',PAYMENT_METHOD_LABELS[r.method],r.reference||'',r.amount,r.notes||''])} /><Button onClick={openNew}><PlusIcon className="size-4" />Record payment</Button></div>} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total salary payable" value={formatCurrency(stats.payable)} tone="primary" />
        <StatCard label="Total salary paid" value={formatCurrency(stats.paid)} tone="success" />
        <StatCard label="Pending salary" value={formatCurrency(stats.pending)} tone={stats.pending>0?'warning':'success'} />
        <StatCard label="Advances paid" value={formatCurrency(stats.advances)} tone="default" />
      </div>
      {error ? <InlineAlert tone="error">{error}</InlineAlert> : null}
      <ListToolbar searchValue={query} onSearchChange={setQuery} searchLabel="Search payments" searchPlaceholder="Search employee/reference..." showReset={Boolean(query)} onReset={()=>setQuery('')} />
      <DataTable caption="Salary payments" columns={columns} data={rows} getRowId={(r)=>r.id} />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Record salary payment</DialogTitle><DialogDescription>Record a full/partial salary payment or an advance. Partial payments do not mark salary as fully paid.</DialogDescription></DialogHeader>
          {error ? <InlineAlert tone="error">{error}</InlineAlert> : null}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={form.isAdvance} onChange={(e)=>setForm({...form, isAdvance:e.target.checked, payrollId: e.target.checked ? '' : form.payrollId})} />Salary advance (not linked to payroll)</label>
            {!form.isAdvance && <label className="flex flex-col gap-1 text-sm sm:col-span-2"><span>Payroll record</span><NativeSelect value={form.payrollId} onChange={(e)=>onPayrollChange(e.target.value)}><option value="">Select payroll</option>{payroll.map((p)=>{ const emp=staff.find(s=>s.id===p.employeeId); const out=getPayrollOutstanding(p,payments); return <option key={p.id} value={p.id}>{p.payrollNumber} - {emp?.name} (Outstanding {formatCurrency(out)})</option> })}</NativeSelect></label>}
            <label className="flex flex-col gap-1 text-sm sm:col-span-2"><span>Employee</span><NativeSelect value={form.employeeId} onChange={(e)=>setForm({...form, employeeId:e.target.value})}><option value="">Select employee</option>{staff.map((s)=><option key={s.id} value={s.id}>{s.name}</option>)}</NativeSelect></label>
            <label className="flex flex-col gap-1 text-sm"><span>Date</span><Input type="date" value={form.date} onChange={(e)=>setForm({...form, date:e.target.value})} /></label>
            <label className="flex flex-col gap-1 text-sm"><span>Amount (â‚¹)</span><Input type="number" min={0} value={form.amount} onChange={(e)=>setForm({...form, amount:Number(e.target.value)})} /></label>
            <label className="flex flex-col gap-1 text-sm"><span>Method</span><NativeSelect value={form.method} onChange={(e)=>setForm({...form, method:e.target.value as SalaryPaymentMethod})}>{Object.entries(PAYMENT_METHOD_LABELS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</NativeSelect></label>
            <label className="flex flex-col gap-1 text-sm"><span>Reference</span><Input value={form.reference} onChange={(e)=>setForm({...form, reference:e.target.value})} /></label>
            <label className="flex flex-col gap-1 text-sm sm:col-span-2"><span>Notes</span><Input value={form.notes} onChange={(e)=>setForm({...form, notes:e.target.value})} /></label>
            {!form.isAdvance && form.payrollId && <p className="text-xs text-muted-foreground sm:col-span-2">Outstanding for selected payroll: <span className="font-medium text-foreground">{formatCurrency(outstandingForSelected)}</span></p>}
          </div>
          <DialogFooter><Button variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button onClick={()=>void submit()}>Save payment</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}
