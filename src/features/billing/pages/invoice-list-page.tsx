'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  CircleDollarSignIcon,
  EyeIcon,
  FileCheck2Icon,
  PencilIcon,
  PlusIcon,
  ReceiptIcon,
  SendIcon,
  Trash2Icon,
  WalletIcon,
} from 'lucide-react'

import {
  ActionMenu,
  InlineAlert,
  ListToolbar,
  StatCard,
  StatusBadge,
} from '@/common/components/data'
import { ConfirmationDialog } from '@/common/components/feedback'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import {
  DataTable,
  TablePagination,
  type DataTableColumn,
} from '@/common/components/tables'
import { buttonVariants } from '@/common/components/ui/button'
import { NativeSelect } from '@/common/components/ui/native-select'
import {
  useListController,
  type ListFilterConfig,
} from '@/common/hooks/use-list-controller'
import { cn, formatCurrency, formatDate, formatNumber, todayISO } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import { invoiceService } from '../services/invoice.service'
import type { InvoicePaymentStatus, InvoiceView } from '../types/billing.types'
import { sumMoney } from '@/common/utils/money'

import { INVOICE_STATUS_TONES } from '../utils/invoice-status'
import {
  buildInvoiceView,
  INVOICE_PAYMENT_STATUS_LABELS,
} from '../utils/invoice-views'

type PendingAction = { type: 'issue' | 'cancel' | 'delete'; invoice: InvoiceView }

export function InvoiceListPage() {
  const router = useRouter()
  const invoices = useMockDb((state) => state.invoices)
  const customers = useMockDb((state) => state.customers)
  const payments = useMockDb((state) => state.payments)

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const today = useMemo(() => todayISO(), [])

  const views = useMemo(
    () =>
      invoices
        .map((invoice) => buildInvoiceView(invoice, { customers, payments, todayISO: today }))
        .sort((a, b) => b.invoiceDate.localeCompare(a.invoiceDate) || b.invoiceNumber.localeCompare(a.invoiceNumber)),
    [invoices, customers, payments, today],
  )

  const filters = useMemo<ListFilterConfig<InvoiceView>[]>(
    () => [
      { key: 'status', getValue: (invoice) => invoice.paymentStatus },
      { key: 'customer', getValue: (invoice) => invoice.customerId },
    ],
    [],
  )

  const list = useListController<InvoiceView>({
    items: views,
    getSearchText: (invoice) =>
      `${invoice.invoiceNumber} ${invoice.customerName} ${invoice.placeOfSupply} ${invoice.customerGstin ?? ''}`,
    filters,
    getSortValue: (invoice, sortId) => {
      switch (sortId) {
        case 'number':
          return invoice.invoiceNumber
        case 'customer':
          return invoice.customerName
        case 'date':
          return invoice.invoiceDate
        case 'taxable':
          return invoice.totals.taxableAmount
        case 'gst':
          return invoice.totals.totalTax
        case 'total':
          return invoice.totals.grandTotal
        case 'paid':
          return invoice.paidAmount
        case 'balance':
          return invoice.balanceAmount
        default:
          return null
      }
    },
    initialSort: { id: 'date', direction: 'desc' },
  })

  const stats = useMemo(() => {
    const issued = views.filter((invoice) => invoice.status === 'issued')
    const billed = sumMoney(issued.map((invoice) => invoice.totals.grandTotal))
    const paid = sumMoney(issued.map((invoice) => invoice.paidAmount))
    const outstanding = sumMoney(issued.map((invoice) => invoice.balanceAmount))
    const overdue = sumMoney(
      issued
        .filter((invoice) => invoice.paymentStatus === 'overdue')
        .map((invoice) => invoice.balanceAmount),
    )
    return { count: views.length, billed, paid, outstanding, overdue }
  }, [views])

  async function runPendingAction() {
    if (!pendingAction) return
    setIsWorking(true)
    setActionError(null)
    try {
      const { type, invoice } = pendingAction
      if (type === 'issue') {
        await invoiceService.setStatus(invoice.id, 'issued')
      } else if (type === 'cancel') {
        await invoiceService.setStatus(invoice.id, 'cancelled')
      } else {
        await invoiceService.remove(invoice.id)
      }
      setPendingAction(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update invoice.')
      setPendingAction(null)
    } finally {
      setIsWorking(false)
    }
  }

  function rowActions(invoice: InvoiceView) {
    const base = [
      {
        id: 'view',
        label: 'View invoice',
        icon: EyeIcon,
        onSelect: () => router.push(`/invoices/${invoice.id}`),
      },
    ]
    if (invoice.status === 'draft') {
      return (
        <ActionMenu
          label={`Actions for ${invoice.invoiceNumber}`}
          actions={[
            ...base,
            {
              id: 'edit',
              label: 'Edit draft',
              icon: PencilIcon,
              onSelect: () => router.push(`/invoices/${invoice.id}/edit`),
            },
            {
              id: 'issue',
              label: 'Issue invoice',
              icon: SendIcon,
              onSelect: () => setPendingAction({ type: 'issue', invoice }),
            },
            {
              id: 'delete',
              label: 'Delete draft',
              icon: Trash2Icon,
              variant: 'destructive',
              separatorBefore: true,
              onSelect: () => setPendingAction({ type: 'delete', invoice }),
            },
          ]}
        />
      )
    }
    if (invoice.status === 'issued') {
      return (
        <ActionMenu
          label={`Actions for ${invoice.invoiceNumber}`}
          actions={[
            ...base,
            ...(invoice.balanceAmount > 0
              ? [
                  {
                    id: 'payment',
                    label: 'Record payment',
                    icon: WalletIcon,
                    onSelect: () =>
                      router.push(
                        `/payments/new?direction=received&invoiceId=${invoice.id}&customerId=${invoice.customerId}`,
                      ),
                  },
                ]
              : []),
            ...(invoice.paidAmount === 0
              ? [
                  {
                    id: 'cancel',
                    label: 'Cancel invoice',
                    icon: Trash2Icon,
                    variant: 'destructive' as const,
                    separatorBefore: true,
                    onSelect: () => setPendingAction({ type: 'cancel', invoice }),
                  },
                ]
              : []),
          ]}
        />
      )
    }
    return <ActionMenu label={`Actions for ${invoice.invoiceNumber}`} actions={base} />
  }

  const columns: DataTableColumn<InvoiceView>[] = [
    {
      id: 'number',
      label: 'Invoice',
      header: 'Invoice',
      sortable: true,
      cell: (invoice) => (
        <div className="flex flex-col">
          <Link
            href={`/invoices/${invoice.id}`}
            className="font-medium text-foreground outline-none hover:text-primary focus-visible:underline"
          >
            {invoice.invoiceNumber}
          </Link>
          <span className="text-xs text-muted-foreground">
            {invoice.salesOrderId ? 'Linked to sales order' : invoice.status === 'draft' ? 'Draft invoice' : 'Direct invoice'}
          </span>
        </div>
      ),
    },
    {
      id: 'customer',
      label: 'Customer',
      header: 'Customer',
      sortable: true,
      cell: (invoice) => (
        <div className="flex min-w-40 flex-col">
          <span className="text-foreground">{invoice.customerName}</span>
          <span className="text-xs text-muted-foreground">{invoice.placeOfSupply}</span>
        </div>
      ),
    },
    {
      id: 'date',
      label: 'Invoice date',
      header: 'Date',
      sortable: true,
      cell: (invoice) => (
        <div className="flex flex-col whitespace-nowrap">
          <span>{formatDate(invoice.invoiceDate)}</span>
          <span className="text-xs text-muted-foreground">Due {formatDate(invoice.dueDate)}</span>
        </div>
      ),
    },
    {
      id: 'taxable',
      label: 'Taxable value',
      header: 'Taxable',
      sortable: true,
      className: 'text-right tabular-nums',
      headerClassName: 'text-right',
      cell: (invoice) => formatCurrency(invoice.totals.taxableAmount),
    },
    {
      id: 'gst',
      label: 'GST',
      header: 'GST',
      sortable: true,
      className: 'text-right tabular-nums',
      headerClassName: 'text-right',
      cell: (invoice) => formatCurrency(invoice.totals.totalTax),
    },
    {
      id: 'total',
      label: 'Total',
      header: 'Total',
      sortable: true,
      className: 'text-right font-medium tabular-nums',
      headerClassName: 'text-right',
      cell: (invoice) => formatCurrency(invoice.totals.grandTotal),
    },
    {
      id: 'paid',
      label: 'Paid',
      header: 'Paid',
      sortable: true,
      className: 'text-right tabular-nums',
      headerClassName: 'text-right',
      cell: (invoice) => formatCurrency(invoice.paidAmount),
    },
    {
      id: 'balance',
      label: 'Balance',
      header: 'Balance',
      sortable: true,
      className: 'text-right tabular-nums',
      headerClassName: 'text-right',
      cell: (invoice) => formatCurrency(invoice.balanceAmount),
    },
    {
      id: 'status',
      label: 'Payment status',
      header: 'Status',
      cell: (invoice) => (
        <StatusBadge tone={INVOICE_STATUS_TONES[invoice.paymentStatus]}>
          {INVOICE_PAYMENT_STATUS_LABELS[invoice.paymentStatus]}
        </StatusBadge>
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      header: <span className="sr-only">Actions</span>,
      className: 'w-10 text-right',
      headerClassName: 'w-10',
      cell: (invoice) => <div className="flex justify-end">{rowActions(invoice)}</div>,
    },
  ]

  const actionCopy: Record<PendingAction['type'], { title: string; confirm: string; description: (invoice: InvoiceView) => string; variant: 'default' | 'destructive' }> = {
    issue: {
      title: 'Issue this invoice?',
      confirm: 'Issue invoice',
      variant: 'default',
      description: (invoice) =>
        `${invoice.invoiceNumber} will be locked from editing and become payable by ${invoice.customerName}.`,
    },
    cancel: {
      title: 'Cancel this invoice?',
      confirm: 'Cancel invoice',
      variant: 'destructive',
      description: (invoice) =>
        `${invoice.invoiceNumber} will be marked cancelled. Invoices with payments cannot be cancelled.`,
    },
    delete: {
      title: 'Delete draft invoice?',
      confirm: 'Delete draft',
      variant: 'destructive',
      description: (invoice) => `${invoice.invoiceNumber} will be permanently removed from the mock data.`,
    },
  }

  return (
    <PageContainer>
      <PageHeader
        title="GST Invoices"
        description="Create GST invoices with CGST/SGST or IGST, track payments and monitor outstanding balances."
        actions={
          <Link href="/invoices/new" className={cn(buttonVariants())}>
            <PlusIcon aria-hidden="true" />
            Create invoice
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total billed" value={formatCurrency(stats.billed, { fractionDigits: 0 })} hint={`${formatNumber(stats.count)} invoices incl. drafts`} icon={<ReceiptIcon />} tone="primary" />
        <StatCard label="Amount received" value={formatCurrency(stats.paid, { fractionDigits: 0 })} icon={<CircleDollarSignIcon />} tone="success" />
        <StatCard label="Outstanding" value={formatCurrency(stats.outstanding, { fractionDigits: 0 })} icon={<WalletIcon />} tone="warning" />
        <StatCard label="Overdue" value={formatCurrency(stats.overdue, { fractionDigits: 0 })} hint="Past the due date" icon={<FileCheck2Icon />} tone="danger" />
      </div>

      {actionError ? <InlineAlert tone="error">{actionError}</InlineAlert> : null}

      <div className="flex flex-col gap-4">
        <ListToolbar
          searchValue={list.query}
          onSearchChange={list.setQuery}
          searchLabel="Search invoices"
          searchPlaceholder="Search invoice number, customer or state…"
          showReset={list.hasActiveFilters}
          onReset={list.resetFilters}
          filters={
            <>
              <NativeSelect
                aria-label="Filter by payment status"
                className="sm:w-44"
                value={list.filterValues.status}
                onChange={(event) => list.setFilter('status', event.target.value)}
              >
                <option value="">All statuses</option>
                {(Object.keys(INVOICE_PAYMENT_STATUS_LABELS) as InvoicePaymentStatus[]).map((status) => (
                  <option key={status} value={status}>
                    {INVOICE_PAYMENT_STATUS_LABELS[status]}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                aria-label="Filter by customer"
                className="sm:w-52"
                value={list.filterValues.customer}
                onChange={(event) => list.setFilter('customer', event.target.value)}
              >
                <option value="">All customers</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.businessName || customer.name}
                  </option>
                ))}
              </NativeSelect>
            </>
          }
        />

        <DataTable
          caption="GST invoices with taxable value, tax, total, paid amount, balance and payment status"
          columns={columns}
          data={list.pageItems}
          getRowId={(invoice) => invoice.id}
          sort={list.sort}
          onSortChange={list.toggleSort}
        />

        <TablePagination
          page={list.page}
          pageSize={list.pageSize}
          totalItems={list.totalItems}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </div>

      <ConfirmationDialog
        open={pendingAction !== null}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null)
        }}
        title={pendingAction ? actionCopy[pendingAction.type].title : ''}
        description={
          pendingAction ? actionCopy[pendingAction.type].description(pendingAction.invoice) : undefined
        }
        confirmLabel={pendingAction ? actionCopy[pendingAction.type].confirm : 'Confirm'}
        variant={pendingAction ? actionCopy[pendingAction.type].variant : 'default'}
        isConfirming={isWorking}
        onConfirm={runPendingAction}
      />
    </PageContainer>
  )
}
