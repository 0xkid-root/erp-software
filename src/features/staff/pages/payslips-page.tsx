'use client'

import { useMemo, useState } from 'react'
import { BanknoteIcon, EyeIcon, PrinterIcon, ReceiptTextIcon, WalletIcon } from 'lucide-react'

import { ActionMenu, ListToolbar, StatCard, StatusBadge, type ActionMenuItem } from '@/common/components/data'
import { EmptyState } from '@/common/components/feedback'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { PrintableSheet } from '@/common/components/data'
import { DataTable, type DataTableColumn } from '@/common/components/tables'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/common/components/ui/dialog'
import { NativeSelect } from '@/common/components/ui/native-select'
import { formatCurrency, formatDate, formatNumber } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import { getPayrollOutstanding } from '../services/hr.service'

type PayStatus = 'paid' | 'partial' | 'pending'

function payStatus(row: { outstanding: number; netSalary: number }): PayStatus {
  if (row.outstanding <= 0) return 'paid'
  if (row.outstanding < row.netSalary) return 'partial'
  return 'pending'
}

export function PayslipsPage() {
  const staff = useMockDb((s) => s.staff)
  const payroll = useMockDb((s) => s.payrollRecords)
  const payments = useMockDb((s) => s.salaryPayments)
  const settings = useMockDb((s) => s.settings)

  const [employeeId, setEmployeeId] = useState('')
  const [period, setPeriod] = useState('')
  const [status, setStatus] = useState('')
  const [query, setQuery] = useState('')
  const [previewId, setPreviewId] = useState<string | null>(null)
  const [printId, setPrintId] = useState<string | null>(null)

  const rows = useMemo(() => {
    return payroll
      .filter((p) => (employeeId ? p.employeeId === employeeId : true))
      .filter((p) => (period ? p.period === period : true))
      .map((p) => {
        const employee = staff.find((s) => s.id === p.employeeId)
        const outstanding = getPayrollOutstanding(p, payments)
        const paid = Math.max(0, p.netSalary - outstanding)
        return { ...p, employee, outstanding, paid, paymentStatus: payStatus({ outstanding, netSalary: p.netSalary }) as PayStatus }
      })
      .filter((r) => (status ? r.paymentStatus === status : true))
      .filter((r) => {
        const hay = `${r.payrollNumber} ${r.employee?.name || ''} ${r.employee?.designation || ''} ${r.period}`.toLowerCase()
        return hay.includes(query.toLowerCase())
      })
      .sort((a, b) => b.period.localeCompare(a.period) || b.generatedAt.localeCompare(a.generatedAt))
  }, [payroll, staff, payments, employeeId, period, status, query])

  const previewRow = useMemo(() => rows.find((r) => r.id === previewId) ?? null, [rows, previewId])
  const printRow = useMemo(() => rows.find((r) => r.id === printId) ?? null, [rows, printId])

  const stats = useMemo(() => {
    const totalNet = rows.reduce((s, r) => s + r.netSalary, 0)
    const totalPaid = rows.reduce((s, r) => s + r.paid, 0)
    const pending = rows.reduce((s, r) => s + r.outstanding, 0)
    return { count: rows.length, totalNet, totalPaid, pending }
  }, [rows])

  function openPreview(id: string) {
    setPrintId(null)
    setPreviewId(id)
  }

  function printPayslip(id: string) {
    setPreviewId(null)
    setPrintId(id)
    window.setTimeout(() => window.print(), 150)
  }

  const fmtPeriod = (value: string) => {
    const [y, m] = value.split('-').map(Number)
    if (!y || !m) return value
    return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  }

  const statusLabel = (s: PayStatus) => (s === 'paid' ? 'Paid' : s === 'partial' ? 'Partially paid' : 'Pending')
  const statusTone = (s: PayStatus): 'success' | 'warning' | 'danger' => (s === 'paid' ? 'success' : s === 'partial' ? 'warning' : 'danger')

  const columns: DataTableColumn<(typeof rows)[number]>[] = [
    {
      id: 'employee',
      label: 'Employee',
      header: 'Employee',
      cell: (r) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{r.employee?.name || 'Unknown'}</p>
          <p className="truncate text-xs text-muted-foreground">{r.employee?.designation || r.employee?.department || '-'}</p>
        </div>
      ),
    },
    { id: 'payroll', label: 'Payroll #', header: 'Payroll #', cell: (r) => <span className="whitespace-nowrap text-muted-foreground">{r.payrollNumber}</span> },
    { id: 'period', label: 'Salary period', header: 'Salary period', cell: (r) => <span className="whitespace-nowrap">{fmtPeriod(r.period)}</span> },
    { id: 'net', label: 'Net salary', header: 'Net salary', className: 'text-right tabular-nums whitespace-nowrap', headerClassName: 'text-right', cell: (r) => formatCurrency(r.netSalary) },
    { id: 'status', label: 'Payment status', header: 'Payment status', cell: (r) => <StatusBadge tone={statusTone(r.paymentStatus)}>{statusLabel(r.paymentStatus)}</StatusBadge> },
    {
      id: 'actions',
      label: 'Actions',
      header: <span className="sr-only">Actions</span>,
      className: 'w-12 text-right',
      headerClassName: 'w-12',
      cell: (r) => {
        const actions: ActionMenuItem[] = [
          { id: 'view', label: 'View Payslip', icon: EyeIcon, onSelect: () => openPreview(r.id) },
          { id: 'download', label: 'Download PDF', icon: ReceiptTextIcon, onSelect: () => printPayslip(r.id) },
          { id: 'print', label: 'Print Payslip', icon: PrinterIcon, onSelect: () => printPayslip(r.id) },
        ]
        return <div className="flex justify-end"><ActionMenu label={`Actions for ${r.employee?.name || r.payrollNumber}`} actions={actions} /></div>
      },
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="Payslips"
        description="Manage and download employee salary slips."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Payslips" value={String(stats.count)} hint="In current view" icon={<ReceiptTextIcon />} tone="primary" />
        <StatCard label="Total Net Salary" value={formatCurrency(stats.totalNet)} hint="Filtered total" icon={<BanknoteIcon />} tone="default" />
        <StatCard label="Paid Amount" value={formatCurrency(stats.totalPaid)} hint="Received by employees" icon={<WalletIcon />} tone="success" />
        <StatCard label="Pending Amount" value={formatCurrency(stats.pending)} hint={stats.pending > 0 ? 'Outstanding balance' : 'All settled'} icon={<WalletIcon />} tone={stats.pending > 0 ? 'warning' : 'success'} />
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-end">
          <div className="min-w-0 flex-1">
            <ListToolbar
              searchValue={query}
              onSearchChange={setQuery}
              searchLabel="Search payslips"
              searchPlaceholder="Search employee or payroll number..."
              showReset={Boolean(query || employeeId || period || status)}
              onReset={() => { setQuery(''); setEmployeeId(''); setPeriod(''); setStatus('') }}
              filters={
                <>
                  <NativeSelect className="sm:w-48" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} aria-label="Filter by employee">
                    <option value="">All employees</option>
                    {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </NativeSelect>
                  <NativeSelect className="sm:w-40" value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Filter by salary period">
                    <option value="">All periods</option>
                    {Array.from(new Set(payroll.map((p) => p.period))).sort().reverse().map((p) => <option key={p} value={p}>{p}</option>)}
                  </NativeSelect>
                  <NativeSelect className="sm:w-40" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by payment status">
                    <option value="">All statuses</option>
                    <option value="paid">Paid</option>
                    <option value="partial">Partially paid</option>
                    <option value="pending">Pending</option>
                  </NativeSelect>
                </>
              }
            />
          </div>
        </div>
      </div>

      <DataTable
        caption="Payslips"
        columns={columns}
        data={rows}
        getRowId={(r) => r.id}
        emptyState={<EmptyState title="No payslips found" description="Generate payroll or adjust search filters to see payslips." />}
      />

      <Dialog open={!!previewId} onOpenChange={(open) => { if (!open) setPreviewId(null) }}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-5xl print:max-h-none print:overflow-visible print:border-0 print:p-0 print:shadow-none print:ring-0">
          <DialogHeader className="pr-10 print:hidden">
            <DialogTitle>{previewRow ? `Payslip — ${previewRow.employee?.name || 'Employee'}` : 'Payslip'}</DialogTitle>
            <DialogDescription>
              {previewRow ? `${previewRow.payrollNumber} · ${fmtPeriod(previewRow.period)}` : 'Select a payslip to preview.'}
              {' '}Use browser Print / Save as PDF for PDF download.
            </DialogDescription>
          </DialogHeader>

          {previewRow ? (
            <PrintableSheet
              title={`Payslip ${previewRow.payrollNumber}`}
              className="max-w-none"
            >
              <div className="border-b border-border pb-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-sm font-bold text-primary">
                      {settings.businessName.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
                    </div>
                    <div>
                      <p className="text-base font-semibold text-foreground">{settings.businessName}</p>
                      <p className="text-xs leading-relaxed text-muted-foreground">{settings.addressLine1}, {settings.addressLine2}</p>
                      <p className="text-xs leading-relaxed text-muted-foreground">{settings.city}, {settings.state} {settings.pinCode}</p>
                      <p className="mt-1 text-xs text-muted-foreground">GSTIN: {settings.gstin} · Phone: {settings.phone}</p>
                    </div>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-[11px] font-semibold tracking-[0.18em] text-muted-foreground uppercase">Salary Slip</p>
                    <p className="mt-1 text-sm font-semibold text-foreground">{previewRow.payrollNumber}</p>
                    <p className="text-xs text-muted-foreground">Pay period: {fmtPeriod(previewRow.period)}</p>
                    <p className="text-xs text-muted-foreground">Generated: {formatDate(previewRow.generatedAt.slice(0, 10))}</p>
                  </div>
                </div>
              </div>

              <section className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
                <div><p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Employee name</p><p className="mt-0.5 font-medium text-foreground">{previewRow.employee?.name || '-'}</p></div>
                <div><p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Employee ID</p><p className="mt-0.5 font-mono text-xs text-foreground">{previewRow.employee?.id || '-'}</p></div>
                <div><p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Designation</p><p className="mt-0.5 text-foreground">{previewRow.employee?.designation || '-'}</p></div>
                <div><p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Department</p><p className="mt-0.5 text-foreground">{previewRow.employee?.department || '-'}</p></div>
              </section>

              <section className="rounded-lg border border-border bg-muted/20 p-4">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Attendance summary</p>
                <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                  <div><p className="text-xs text-muted-foreground">Working days</p><p className="font-semibold tabular-nums text-foreground">{formatNumber(previewRow.workingDays)}</p></div>
                  <div><p className="text-xs text-muted-foreground">Paid days</p><p className="font-semibold tabular-nums text-foreground">{formatNumber(previewRow.paidDays)}</p></div>
                  <div><p className="text-xs text-muted-foreground">Unpaid days</p><p className="font-semibold tabular-nums text-foreground">{formatNumber(previewRow.unpaidDays)}</p></div>
                  <div><p className="text-xs text-muted-foreground">Payment status</p><div className="mt-0.5"><StatusBadge tone={statusTone(previewRow.paymentStatus)}>{statusLabel(previewRow.paymentStatus)}</StatusBadge></div></div>
                </div>
              </section>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-border p-4">
                  <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Earnings</p>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between gap-4"><span className="text-muted-foreground">Basic salary</span><span className="tabular-nums text-foreground">{formatCurrency(previewRow.basicSalary)}</span></div>
                    <div className="flex justify-between gap-4"><span className="text-muted-foreground">Allowances</span><span className="tabular-nums text-foreground">{formatCurrency(previewRow.allowances)}</span></div>
                    <div className="flex justify-between gap-4"><span className="text-muted-foreground">Overtime</span><span className="tabular-nums text-foreground">{formatCurrency(previewRow.overtime)}</span></div>
                    <div className="flex justify-between gap-4"><span className="text-muted-foreground">Bonus</span><span className="tabular-nums text-foreground">{formatCurrency(previewRow.bonus)}</span></div>
                    <div className="flex justify-between gap-4 border-t border-border pt-2 font-medium"><span className="text-foreground">Gross earnings</span><span className="tabular-nums text-foreground">{formatCurrency(previewRow.grossSalary)}</span></div>
                  </div>
                </div>
                <div className="rounded-lg border border-border p-4">
                  <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Deductions</p>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between gap-4"><span className="text-muted-foreground">Deductions</span><span className="tabular-nums text-foreground">{formatCurrency(previewRow.deductions)}</span></div>
                    <div className="flex justify-between gap-4"><span className="text-muted-foreground">Advance adjustment</span><span className="tabular-nums text-foreground">{formatCurrency(previewRow.advanceAdjustment)}</span></div>
                    <div className="flex justify-between gap-4 border-t border-border pt-2 font-medium"><span className="text-foreground">Total deductions</span><span className="tabular-nums text-foreground">{formatCurrency(previewRow.deductions + previewRow.advanceAdjustment)}</span></div>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-primary/15 bg-primary/5 px-4 py-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-foreground">Net salary payable</p>
                    <p className="text-xs text-muted-foreground">Gross earnings minus deductions and advance adjustment</p>
                  </div>
                  <p className="text-2xl font-semibold tabular-nums tracking-tight text-foreground">{formatCurrency(previewRow.netSalary)}</p>
                </div>
                <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-border/60 pt-3 text-xs text-muted-foreground">
                  <span>Amount paid: <span className="font-medium tabular-nums text-foreground">{formatCurrency(previewRow.paid)}</span></span>
                  <span>Outstanding: <span className="font-medium tabular-nums text-foreground">{formatCurrency(previewRow.outstanding)}</span></span>
                </div>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-8 border-t border-border pt-6 text-xs text-muted-foreground">
                <div><div className="mb-8 h-px w-40 max-w-full bg-border" /><p>Employee signature</p></div>
                <div className="text-right"><div className="mb-8 ml-auto h-px w-40 max-w-full bg-border" /><p>Authorized signatory</p><p className="mt-1 text-[11px]">{settings.businessName}</p></div>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">System-generated payslip (mock ERP data). For payroll queries, contact HR/accounts.</p>
            </PrintableSheet>
          ) : (
            <div className="p-6 text-sm text-muted-foreground">Select a payslip to preview.</div>
          )}
        </DialogContent>
      </Dialog>

      {printRow && !previewId ? (
        <div className="hidden print:block">
          <PrintableSheet title={`Payslip ${printRow.payrollNumber}`} className="max-w-none">
            <div className="border-b border-border pb-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-sm font-bold text-primary">
                    {settings.businessName.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
                  </div>
                  <div>
                    <p className="text-base font-semibold text-foreground">{settings.businessName}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">{settings.addressLine1}, {settings.addressLine2}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">{settings.city}, {settings.state} {settings.pinCode}</p>
                    <p className="mt-1 text-xs text-muted-foreground">GSTIN: {settings.gstin} · Phone: {settings.phone}</p>
                  </div>
                </div>
                <div className="sm:text-right">
                  <p className="text-[11px] font-semibold tracking-[0.18em] text-muted-foreground uppercase">Salary Slip</p>
                  <p className="mt-1 text-sm font-semibold text-foreground">{printRow.payrollNumber}</p>
                  <p className="text-xs text-muted-foreground">Pay period: {fmtPeriod(printRow.period)}</p>
                  <p className="text-xs text-muted-foreground">Generated: {formatDate(printRow.generatedAt.slice(0, 10))}</p>
                </div>
              </div>
            </div>
            <section className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
              <div><p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Employee name</p><p className="mt-0.5 font-medium text-foreground">{printRow.employee?.name || '-'}</p></div>
              <div><p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Employee ID</p><p className="mt-0.5 font-mono text-xs text-foreground">{printRow.employee?.id || '-'}</p></div>
              <div><p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Designation</p><p className="mt-0.5 text-foreground">{printRow.employee?.designation || '-'}</p></div>
              <div><p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Department</p><p className="mt-0.5 text-foreground">{printRow.employee?.department || '-'}</p></div>
            </section>
            <section className="rounded-lg border border-border bg-muted/20 p-4">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Attendance summary</p>
              <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <div><p className="text-xs text-muted-foreground">Working days</p><p className="font-semibold tabular-nums text-foreground">{formatNumber(printRow.workingDays)}</p></div>
                <div><p className="text-xs text-muted-foreground">Paid days</p><p className="font-semibold tabular-nums text-foreground">{formatNumber(printRow.paidDays)}</p></div>
                <div><p className="text-xs text-muted-foreground">Unpaid days</p><p className="font-semibold tabular-nums text-foreground">{formatNumber(printRow.unpaidDays)}</p></div>
                <div><p className="text-xs text-muted-foreground">Payment status</p><div className="mt-0.5"><StatusBadge tone={statusTone(printRow.paymentStatus)}>{statusLabel(printRow.paymentStatus)}</StatusBadge></div></div>
              </div>
            </section>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-border p-4">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Earnings</p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between gap-4"><span className="text-muted-foreground">Basic salary</span><span className="tabular-nums text-foreground">{formatCurrency(printRow.basicSalary)}</span></div>
                  <div className="flex justify-between gap-4"><span className="text-muted-foreground">Allowances</span><span className="tabular-nums text-foreground">{formatCurrency(printRow.allowances)}</span></div>
                  <div className="flex justify-between gap-4"><span className="text-muted-foreground">Overtime</span><span className="tabular-nums text-foreground">{formatCurrency(printRow.overtime)}</span></div>
                  <div className="flex justify-between gap-4"><span className="text-muted-foreground">Bonus</span><span className="tabular-nums text-foreground">{formatCurrency(printRow.bonus)}</span></div>
                  <div className="flex justify-between gap-4 border-t border-border pt-2 font-medium"><span className="text-foreground">Gross earnings</span><span className="tabular-nums text-foreground">{formatCurrency(printRow.grossSalary)}</span></div>
                </div>
              </div>
              <div className="rounded-lg border border-border p-4">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Deductions</p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between gap-4"><span className="text-muted-foreground">Deductions</span><span className="tabular-nums text-foreground">{formatCurrency(printRow.deductions)}</span></div>
                  <div className="flex justify-between gap-4"><span className="text-muted-foreground">Advance adjustment</span><span className="tabular-nums text-foreground">{formatCurrency(printRow.advanceAdjustment)}</span></div>
                  <div className="flex justify-between gap-4 border-t border-border pt-2 font-medium"><span className="text-foreground">Total deductions</span><span className="tabular-nums text-foreground">{formatCurrency(printRow.deductions + printRow.advanceAdjustment)}</span></div>
                </div>
              </div>
            </div>
            <div className="rounded-lg border border-primary/15 bg-primary/5 px-4 py-4">
              <div className="flex items-center justify-between gap-4">
                <div><p className="text-sm font-medium text-foreground">Net salary payable</p><p className="text-xs text-muted-foreground">Gross earnings minus deductions and advance adjustment</p></div>
                <p className="text-2xl font-semibold tabular-nums tracking-tight text-foreground">{formatCurrency(printRow.netSalary)}</p>
              </div>
              <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-border/60 pt-3 text-xs text-muted-foreground">
                <span>Amount paid: <span className="font-medium tabular-nums text-foreground">{formatCurrency(printRow.paid)}</span></span>
                <span>Outstanding: <span className="font-medium tabular-nums text-foreground">{formatCurrency(printRow.outstanding)}</span></span>
              </div>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-8 border-t border-border pt-6 text-xs text-muted-foreground">
              <div><div className="mb-8 h-px w-40 max-w-full bg-border" /><p>Employee signature</p></div>
              <div className="text-right"><div className="mb-8 ml-auto h-px w-40 max-w-full bg-border" /><p>Authorized signatory</p><p className="mt-1 text-[11px]">{settings.businessName}</p></div>
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">System-generated payslip (mock ERP data). For payroll queries, contact HR/accounts.</p>
          </PrintableSheet>
        </div>
      ) : null}
    </PageContainer>
  )
}
