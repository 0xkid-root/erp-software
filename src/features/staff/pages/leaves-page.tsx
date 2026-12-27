'use client'

import { useMemo, useState } from 'react'
import { CheckIcon, PlusIcon, XIcon } from 'lucide-react'

import { ExportCsvButton, InlineAlert, ListToolbar, StatCard, StatusBadge } from '@/common/components/data'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { DataTable, type DataTableColumn } from '@/common/components/tables'
import { Button } from '@/common/components/ui/button'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/common/components/ui/dialog'
import { formatDate, todayISO } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import { LEAVE_STATUS_LABELS, LEAVE_TYPE_LABELS, type LeaveType } from '../types/hr.types'
import { hrService } from '../services/hr.service'

export function LeavesPage() {
  const staff = useMockDb((s) => s.staff)
  const leaves = useMockDb((s) => s.leaveRequests)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [form, setForm] = useState({ employeeId: '', type: 'casual' as LeaveType, startDate: todayISO(), endDate: todayISO(), reason: '' })
  const [editingId, setEditingId] = useState<string | null>(null)

  const activeStaff = staff.filter((s) => s.status === 'active')
  const rows = useMemo(() => leaves
    .map((l) => ({ ...l, employeeName: staff.find((s) => s.id === l.employeeId)?.name || 'Unknown' }))
    .filter((l) => (status ? l.status === status : true))
    .filter((l) => `${l.employeeName} ${l.type} ${l.status} ${l.reason}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a,b)=> b.requestedAt.localeCompare(a.requestedAt)), [leaves, staff, query, status])

  const stats = useMemo(() => ({
    pending: leaves.filter((l)=>l.status==='pending').length,
    approved: leaves.filter((l)=>l.status==='approved').length,
    rejected: leaves.filter((l)=>l.status==='rejected').length,
  }), [leaves])

  async function submit() {
    setError(null)
    try {
      if (editingId) await hrService.updateLeave(editingId, form)
      else await hrService.applyLeave(form)
      setOpen(false)
      setEditingId(null)
      setForm({ employeeId: '', type: 'casual', startDate: todayISO(), endDate: todayISO(), reason: '' })
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to save leave request.') }
  }

  async function decide(id: string, next: 'approved'|'rejected') {
    setError(null); setBusy(id)
    try { await hrService.decideLeave(id, next, next==='approved' ? 'Approved' : 'Rejected') }
    catch(e){ setError(e instanceof Error ? e.message : 'Unable to update leave.') }
    finally { setBusy(null) }
  }

  const columns: DataTableColumn<(typeof rows)[number]>[] = [
    { id:'emp', label:'Employee', header:'Employee', cell:(r)=><span className="font-medium text-foreground">{r.employeeName}</span> },
    { id:'type', label:'Type', header:'Type', cell:(r)=> LEAVE_TYPE_LABELS[r.type] },
    { id:'dates', label:'Dates', header:'Dates', cell:(r)=> <span className="whitespace-nowrap">{formatDate(r.startDate)} - {formatDate(r.endDate)}</span> },
    { id:'reason', label:'Reason', header:'Reason', cell:(r)=> <span className="text-muted-foreground">{r.reason}</span> },
    { id:'status', label:'Status', header:'Status', cell:(r)=> <StatusBadge tone={r.status==='approved'?'success':r.status==='rejected'?'danger':'warning'}>{LEAVE_STATUS_LABELS[r.status]}</StatusBadge> },
    { id:'actions', label:'Actions', header:'Actions', cell:(r)=> r.status==='pending' ? (
      <div className="flex flex-wrap gap-1">
        <Button size="sm" disabled={busy===r.id} onClick={()=>void decide(r.id,'approved')}><CheckIcon className="size-4" />Approve</Button>
        <Button size="sm" variant="outline" disabled={busy===r.id} onClick={()=>void decide(r.id,'rejected')}><XIcon className="size-4" />Reject</Button>
        <Button size="sm" variant="ghost" disabled={busy===r.id} onClick={()=>{ setError(null); setEditingId(r.id); setForm({ employeeId:r.employeeId, type:r.type, startDate:r.startDate, endDate:r.endDate, reason:r.reason }); setOpen(true) }}>Edit</Button>
      </div>
    ) : <span className="text-xs text-muted-foreground">{r.decisionNote || '-'}</span> },
  ]

  // leave balance (simple configurable rule): 12 paid leaves/year, count approved paid leave days in current year
  const year = todayISO().slice(0,4)
  const balances = activeStaff.map((e) => {
    const used = leaves.filter((l)=>l.employeeId===e.id && l.status==='approved' && l.type!=='unpaid' && l.startDate.startsWith(year))
      .reduce((sum,l)=>{ const a=new Date(l.startDate+'T00:00:00').getTime(); const b=new Date(l.endDate+'T00:00:00').getTime(); return sum + Math.max(1, Math.round((b-a)/86400000)+1) },0)
    return { name: e.name, used, available: Math.max(0, 12-used) }
  })

  return (
    <PageContainer>
      <PageHeader title="Leave Management" description="Leave requests, approvals and balances. Absent days are not auto-marked as unpaid leave." actions={<div className="flex flex-wrap gap-2"><ExportCsvButton filename="leave-report.csv" headers={['Employee','Type','Start Date','End Date','Reason','Status','Decision Note']} rows={rows.map((r)=>[r.employeeName,LEAVE_TYPE_LABELS[r.type],r.startDate,r.endDate,r.reason,LEAVE_STATUS_LABELS[r.status],r.decisionNote||''])} /><Button onClick={()=>{ setError(null); setEditingId(null); setForm({ employeeId:'', type:'casual', startDate:todayISO(), endDate:todayISO(), reason:'' }); setOpen(true) }}><PlusIcon className="size-4" />Apply leave</Button></div>} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Pending requests" value={String(stats.pending)} tone="warning" />
        <StatCard label="Approved" value={String(stats.approved)} tone="success" />
        <StatCard label="Rejected" value={String(stats.rejected)} tone="danger" />
      </div>
      {error ? <InlineAlert tone="error">{error}</InlineAlert> : null}
      <ListToolbar searchValue={query} onSearchChange={setQuery} searchLabel="Search leaves" searchPlaceholder="Search employee/reason..." showReset={Boolean(query||status)} onReset={()=>{setQuery('');setStatus('')}} filters={
        <NativeSelect aria-label="Status" className="sm:w-40" value={status} onChange={(e)=>setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {Object.entries(LEAVE_STATUS_LABELS).map(([k,v])=><option key={k} value={k}>{v}</option>)}
        </NativeSelect>
      } />
      <DataTable caption="Leave requests" columns={columns} data={rows} getRowId={(r)=>r.id} />

      <div className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold text-foreground">Leave balance ({year})</h2>
        <p className="mt-1 text-xs text-muted-foreground">Simple configurable rule: 12 paid leave days per year (unpaid leaves excluded). Adjust policy in backend/config later.</p>
        <div className="mt-3 overflow-x-auto"><table className="w-full text-sm"><thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase"><tr><th className="px-3 py-2">Employee</th><th className="px-3 py-2 text-right">Used (paid)</th><th className="px-3 py-2 text-right">Available</th></tr></thead><tbody>{balances.map((b)=><tr key={b.name} className="border-t border-border"><td className="px-3 py-2">{b.name}</td><td className="px-3 py-2 text-right tabular-nums">{b.used}</td><td className="px-3 py-2 text-right tabular-nums">{b.available}</td></tr>)}</tbody></table></div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>{editingId ? 'Edit leave request' : 'Apply for leave'}</DialogTitle><DialogDescription>{editingId ? 'Update a pending leave request.' : 'Create a leave request for an employee.'}</DialogDescription></DialogHeader>
          {error ? <InlineAlert tone="error">{error}</InlineAlert> : null}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm sm:col-span-2"><span>Employee</span>
              <NativeSelect value={form.employeeId} onChange={(e)=>setForm({...form, employeeId:e.target.value})}><option value="">Select employee</option>{activeStaff.map((s)=><option key={s.id} value={s.id}>{s.name}</option>)}</NativeSelect>
            </label>
            <label className="flex flex-col gap-1 text-sm"><span>Leave type</span>
              <NativeSelect value={form.type} onChange={(e)=>setForm({...form, type:e.target.value as LeaveType})}>{Object.entries(LEAVE_TYPE_LABELS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</NativeSelect>
            </label>
            <label className="flex flex-col gap-1 text-sm"><span>Reason</span><Input value={form.reason} onChange={(e)=>setForm({...form, reason:e.target.value})} /></label>
            <label className="flex flex-col gap-1 text-sm"><span>Start date</span><Input type="date" value={form.startDate} onChange={(e)=>setForm({...form, startDate:e.target.value})} /></label>
            <label className="flex flex-col gap-1 text-sm"><span>End date</span><Input type="date" value={form.endDate} onChange={(e)=>setForm({...form, endDate:e.target.value})} /></label>
          </div>
          <DialogFooter><Button variant="outline" onClick={()=>{ setOpen(false); setEditingId(null) }}>Cancel</Button><Button onClick={()=>void submit()}>{editingId ? 'Save changes' : 'Submit request'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}
