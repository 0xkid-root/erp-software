'use client'

import { useMemo, useState } from 'react'
import { PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'

import { ActionMenu, ExportCsvButton, InlineAlert, ListToolbar, StatCard, StatusBadge, type ActionMenuItem } from '@/common/components/data'
import { ConfirmationDialog } from '@/common/components/feedback'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { DataTable, type DataTableColumn } from '@/common/components/tables'
import { Button } from '@/common/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/common/components/ui/dialog'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { formatCurrency, formatDate, todayISO } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import { EXPENSE_CATEGORY_LABELS, PAYMENT_METHOD_LABELS, type BusinessExpense, type ExpenseCategory, type SalaryPaymentMethod } from '../types/hr.types'
import { hrService } from '../services/hr.service'

const empty = { date: todayISO(), category: 'other' as ExpenseCategory, amount: 0, paymentMethod: 'cash' as SalaryPaymentMethod, vendor: '', description: '', receiptName: '' }

export function ExpensesPage() {
  const expenses = useMockDb((s) => s.expenses)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [month, setMonth] = useState(todayISO().slice(0,7))
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<BusinessExpense | null>(null)
  const [form, setForm] = useState(empty)
  const [error, setError] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<BusinessExpense | null>(null)

  const rows = useMemo(() => expenses
    .filter((e) => (month ? e.date.startsWith(month) : true))
    .filter((e) => (category ? e.category === category : true))
    .filter((e) => `${e.description} ${e.vendor} ${e.category}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a,b)=> b.date.localeCompare(a.date)), [expenses, month, category, query])

  const stats = useMemo(() => {
    const monthTotal = expenses.filter((e)=>e.date.startsWith(month)).reduce((s,e)=>s+e.amount,0)
    const total = rows.reduce((s,e)=>s+e.amount,0)
    return { monthTotal, total, count: rows.length }
  }, [expenses, rows, month])

  function openCreate() { setEditing(null); setForm(empty); setError(null); setOpen(true) }
  function openEdit(e: BusinessExpense) { setEditing(e); setForm({ date:e.date, category:e.category, amount:e.amount, paymentMethod:e.paymentMethod, vendor:e.vendor, description:e.description, receiptName:e.receiptName||'' }); setError(null); setOpen(true) }

  async function save() {
    setError(null)
    try { await hrService.saveExpense({ ...(editing ? { id: editing.id } : {}), ...form }); setOpen(false) }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to save expense.') }
  }
  async function confirmDelete() {
    if (!deleteTarget) return
    try { await hrService.deleteExpense(deleteTarget.id); setDeleteTarget(null) } catch(e){ setError(e instanceof Error ? e.message : 'Unable to delete expense.'); setDeleteTarget(null) }
  }

  const columns: DataTableColumn<BusinessExpense>[] = [
    { id:'date', label:'Date', header:'Date', cell:(r)=> formatDate(r.date) },
    { id:'category', label:'Category', header:'Category', cell:(r)=> <StatusBadge tone="neutral">{EXPENSE_CATEGORY_LABELS[r.category]}</StatusBadge> },
    { id:'desc', label:'Description', header:'Description', cell:(r)=> <div className="flex flex-col"><span className="text-foreground">{r.description}</span><span className="text-xs text-muted-foreground">{r.vendor || '-'}</span></div> },
    { id:'method', label:'Method', header:'Method', cell:(r)=> PAYMENT_METHOD_LABELS[r.paymentMethod] },
    { id:'amount', label:'Amount', header:'Amount', className:'text-right tabular-nums font-medium', headerClassName:'text-right', cell:(r)=> formatCurrency(r.amount) },
    { id:'receipt', label:'Receipt', header:'Receipt', cell:(r)=> r.receiptName ? <span className="text-xs text-primary">{r.receiptName}</span> : <span className="text-xs text-muted-foreground">-</span> },
    { id:'actions', label:'Actions', header:<span className="sr-only">Actions</span>, className:'w-10 text-right', headerClassName:'w-10', cell:(r)=> {
      const actions: ActionMenuItem[] = [
        { id:'edit', label:'Edit expense', icon:PencilIcon, onSelect:()=>openEdit(r) },
        { id:'delete', label:'Delete expense', icon:Trash2Icon, variant:'destructive', separatorBefore:true, onSelect:()=>setDeleteTarget(r) },
      ]
      return <div className="flex justify-end"><ActionMenu label={`Actions for ${r.description}`} actions={actions} /></div>
    }},
  ]

  return (
    <PageContainer>
      <PageHeader title="Business Expenses" description="Operating expenses tracked separately from employee salary/payroll. No expense is included in payroll calculations." actions={<div className="flex flex-wrap gap-2"><ExportCsvButton filename={`expenses-${month || 'all'}.csv`} headers={['Date','Category','Description','Vendor','Method','Amount','Receipt']} rows={rows.map((e)=>[e.date, EXPENSE_CATEGORY_LABELS[e.category], e.description, e.vendor, PAYMENT_METHOD_LABELS[e.paymentMethod], e.amount, e.receiptName||''])} /><Button onClick={openCreate}><PlusIcon className="size-4" />Add expense</Button></div>} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Monthly expenses" value={formatCurrency(stats.monthTotal)} tone="primary" hint={month} />
        <StatCard label="Filtered total" value={formatCurrency(stats.total)} tone="warning" />
        <StatCard label="Expense entries" value={String(stats.count)} tone="default" />
      </div>
      {error ? <InlineAlert tone="error">{error}</InlineAlert> : null}
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm"><span className="text-muted-foreground">Month</span><Input type="month" value={month} onChange={(e)=>setMonth(e.target.value)} className="w-44" /></label>
        <ListToolbar searchValue={query} onSearchChange={setQuery} searchLabel="Search expenses" searchPlaceholder="Search description/vendor..." showReset={Boolean(query||category)} onReset={()=>{setQuery('');setCategory('')}} filters={
          <NativeSelect aria-label="Category" className="sm:w-44" value={category} onChange={(e)=>setCategory(e.target.value)}>
            <option value="">All categories</option>{Object.entries(EXPENSE_CATEGORY_LABELS).map(([k,v])=><option key={k} value={k}>{v}</option>)}
          </NativeSelect>
        } />
      </div>
      <DataTable caption="Business expenses" columns={columns} data={rows} getRowId={(r)=>r.id} />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>{editing ? 'Edit expense' : 'Add expense'}</DialogTitle><DialogDescription>Business operating expense (separate from payroll).</DialogDescription></DialogHeader>
          {error ? <InlineAlert tone="error">{error}</InlineAlert> : null}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm"><span>Date</span><Input type="date" value={form.date} onChange={(e)=>setForm({...form,date:e.target.value})} /></label>
            <label className="flex flex-col gap-1 text-sm"><span>Category</span><NativeSelect value={form.category} onChange={(e)=>setForm({...form,category:e.target.value as ExpenseCategory})}>{Object.entries(EXPENSE_CATEGORY_LABELS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</NativeSelect></label>
            <label className="flex flex-col gap-1 text-sm"><span>Amount (â‚¹)</span><Input type="number" min={0} value={form.amount} onChange={(e)=>setForm({...form,amount:Number(e.target.value)})} /></label>
            <label className="flex flex-col gap-1 text-sm"><span>Payment method</span><NativeSelect value={form.paymentMethod} onChange={(e)=>setForm({...form,paymentMethod:e.target.value as SalaryPaymentMethod})}>{Object.entries(PAYMENT_METHOD_LABELS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</NativeSelect></label>
            <label className="flex flex-col gap-1 text-sm"><span>Vendor / payee</span><Input value={form.vendor} onChange={(e)=>setForm({...form,vendor:e.target.value})} /></label>
            <label className="flex flex-col gap-1 text-sm"><span>Receipt (filename/UI)</span><Input value={form.receiptName} onChange={(e)=>setForm({...form,receiptName:e.target.value})} placeholder="e.g. rent-dec.pdf" /></label>
            <label className="flex flex-col gap-1 text-sm sm:col-span-2"><span>Description</span><Input value={form.description} onChange={(e)=>setForm({...form,description:e.target.value})} /></label>
          </div>
          <DialogFooter><Button variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button onClick={()=>void save()}>{editing ? 'Save changes' : 'Add expense'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog open={!!deleteTarget} onOpenChange={(o)=>{ if(!o) setDeleteTarget(null) }} title="Delete expense?" description={deleteTarget ? `Delete "${deleteTarget.description}" (${formatCurrency(deleteTarget.amount)})?` : undefined} confirmLabel="Delete expense" variant="destructive" onConfirm={confirmDelete} />
    </PageContainer>
  )
}
