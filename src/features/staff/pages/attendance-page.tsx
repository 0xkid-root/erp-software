'use client'

import { useMemo, useState } from 'react'
import { CalendarCheck2Icon, Clock3Icon, UserCheckIcon, UserXIcon, UsersIcon } from 'lucide-react'

import { ExportCsvButton, InlineAlert, ListToolbar, StatCard, StatusBadge } from '@/common/components/data'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { DataTable, type DataTableColumn } from '@/common/components/tables'
import { Button } from '@/common/components/ui/button'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { formatDate, todayISO } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import { ATTENDANCE_STATUS_LABELS, type AttendanceStatus } from '../types/hr.types'
import { hrService } from '../services/hr.service'

export function AttendancePage() {
  const allStaff = useMockDb((s) => s.staff)
  const attendance = useMockDb((s) => s.attendance)
  const staff = useMemo(() => allStaff.filter((m) => m.status === 'active'), [allStaff])
  const [date, setDate] = useState(todayISO())
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [savingId, setSavingId] = useState<string | null>(null)

  const rows = useMemo(() => {
    return staff
      .map((employee) => {
        const record = attendance.find((a) => a.employeeId === employee.id && a.date === date)
        return {
          employeeId: employee.id,
          name: employee.name,
          department: employee.department || '-',
          status: (record?.status ?? 'absent') as AttendanceStatus,
          checkIn: record?.checkIn ?? '',
          checkOut: record?.checkOut ?? '',
          notes: record?.notes ?? '',
          hasRecord: Boolean(record),
        }
      })
      .filter((r) => (statusFilter ? r.status === statusFilter : true))
      .filter((r) => `${r.name} ${r.department} ${r.status}`.toLowerCase().includes(query.toLowerCase()))
  }, [staff, attendance, date, query, statusFilter])

  const stats = useMemo(() => {
    const day = attendance.filter((a) => a.date === date)
    const present = day.filter((a) => a.status === 'present').length
    const absent = Math.max(0, staff.length - day.filter((a) => a.status === 'present' || a.status === 'half-day' || a.status === 'leave' || a.status === 'weekly-off').length)
    const half = day.filter((a) => a.status === 'half-day').length
    const leave = day.filter((a) => a.status === 'leave').length
    const pct = staff.length ? Math.round(((present + half * 0.5) / staff.length) * 100) : 0
    return { present, absent, half, leave, pct }
  }, [attendance, date, staff.length])

  async function mark(employeeId: string, status: AttendanceStatus, patch?: { checkIn?: string; checkOut?: string; notes?: string }) {
    setError(null)
    setSavingId(employeeId)
    try {
      const current = rows.find((r) => r.employeeId === employeeId)
      await hrService.markAttendance({
        employeeId,
        date,
        status,
        checkIn: patch?.checkIn ?? current?.checkIn,
        checkOut: patch?.checkOut ?? current?.checkOut,
        notes: patch?.notes ?? current?.notes,
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to update attendance.')
    } finally {
      setSavingId(null)
    }
  }

  const columns: DataTableColumn<(typeof rows)[number]>[] = [
    { id: 'name', label: 'Employee', header: 'Employee', cell: (r) => <div className="flex flex-col"><span className="font-medium text-foreground">{r.name}</span><span className="text-xs text-muted-foreground">{r.department}</span></div> },
    { id: 'status', label: 'Status', header: 'Status', cell: (r) => <StatusBadge tone={r.status==='present'?'success':r.status==='absent'?'danger':r.status==='half-day'?'warning':r.status==='leave'?'info':'neutral'}>{ATTENDANCE_STATUS_LABELS[r.status]}</StatusBadge> },
    { id: 'in', label: 'Check-in', header: 'Check-in', cell: (r) => <Input type="time" value={r.checkIn} onChange={(e) => void mark(r.employeeId, r.status === 'absent' ? 'present' : r.status, { checkIn: e.target.value })} className="h-8 w-28" /> },
    { id: 'out', label: 'Check-out', header: 'Check-out', cell: (r) => <Input type="time" value={r.checkOut} onChange={(e) => void mark(r.employeeId, r.status === 'absent' ? 'present' : r.status, { checkOut: e.target.value })} className="h-8 w-28" /> },
    { id: 'actions', label: 'Actions', header: 'Mark', cell: (r) => (
      <div className="flex flex-wrap gap-1">
        <Button type="button" size="sm" variant={r.status==='present'?'default':'outline'} disabled={savingId===r.employeeId} onClick={() => void mark(r.employeeId,'present')}>Present</Button>
        <Button type="button" size="sm" variant={r.status==='absent'?'default':'outline'} disabled={savingId===r.employeeId} onClick={() => void mark(r.employeeId,'absent')}>Absent</Button>
        <Button type="button" size="sm" variant={r.status==='half-day'?'default':'outline'} disabled={savingId===r.employeeId} onClick={() => void mark(r.employeeId,'half-day')}>Half day</Button>
      </div>
    )},
  ]

  const month = date.slice(0,7)
  const monthRows = attendance.filter((a) => a.date.startsWith(month))

  return (
    <PageContainer>
      <PageHeader title="Attendance" description="Daily attendance, check-in/out and monthly summary. Attendance is recorded manually by authorized staff."
        actions={<ExportCsvButton filename={`attendance-${month}.csv`} headers={['Date','Employee','Status','Check In','Check Out','Notes']} rows={monthRows.sort((a,b)=>b.date.localeCompare(a.date)||a.employeeId.localeCompare(b.employeeId)).map((r)=>{ const emp=allStaff.find((s)=>s.id===r.employeeId); return [r.date, emp?.name||r.employeeId, ATTENDANCE_STATUS_LABELS[r.status], r.checkIn||'', r.checkOut||'', r.notes||''] })} />} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Present" value={String(stats.present)} icon={<UserCheckIcon />} tone="success" />
        <StatCard label="Absent" value={String(stats.absent)} icon={<UserXIcon />} tone="danger" />
        <StatCard label="Half day" value={String(stats.half)} icon={<Clock3Icon />} tone="warning" />
        <StatCard label="On leave" value={String(stats.leave)} icon={<CalendarCheck2Icon />} tone="default" />
        <StatCard label="Attendance %" value={`${stats.pct}%`} icon={<UsersIcon />} tone="primary" hint={`${formatDate(date)}`} />
      </div>
      {error ? <InlineAlert tone="error">{error}</InlineAlert> : null}
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm"><span className="text-muted-foreground">Date</span><Input type="date" value={date} onChange={(e)=>setDate(e.target.value)} className="w-44" /></label>
        <ListToolbar searchValue={query} onSearchChange={setQuery} searchLabel="Search employees" searchPlaceholder="Search employee..." showReset={Boolean(query||statusFilter)} onReset={()=>{setQuery('');setStatusFilter('')}} filters={
          <NativeSelect aria-label="Status filter" className="sm:w-40" value={statusFilter} onChange={(e)=>setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            {Object.entries(ATTENDANCE_STATUS_LABELS).map(([k,v])=><option key={k} value={k}>{v}</option>)}
          </NativeSelect>
        } />
      </div>
      <DataTable caption="Daily attendance" columns={columns} data={rows} getRowId={(r)=>r.employeeId} />
      <div className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold text-foreground">Monthly attendance history ({month})</h2>
        <p className="mt-1 text-xs text-muted-foreground">Employee-wise records for the selected month (audit-friendly: updates overwrite the day record with timestamp).</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase"><tr><th className="px-3 py-2">Date</th><th className="px-3 py-2">Employee</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">In</th><th className="px-3 py-2">Out</th><th className="px-3 py-2">Notes</th></tr></thead>
            <tbody>{monthRows.sort((a,b)=>b.date.localeCompare(a.date)||a.employeeId.localeCompare(b.employeeId)).slice(0,60).map((r)=>{ const emp=staff.find(s=>s.id===r.employeeId); return <tr key={r.id} className="border-t border-border"><td className="px-3 py-2">{formatDate(r.date)}</td><td className="px-3 py-2">{emp?.name || r.employeeId}</td><td className="px-3 py-2">{ATTENDANCE_STATUS_LABELS[r.status]}</td><td className="px-3 py-2">{r.checkIn||'-'}</td><td className="px-3 py-2">{r.checkOut||'-'}</td><td className="px-3 py-2 text-muted-foreground">{r.notes||'-'}</td></tr> })}</tbody>
          </table>
        </div>
      </div>
    </PageContainer>
  )
}

