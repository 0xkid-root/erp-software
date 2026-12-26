'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  EyeIcon,
  FileTextIcon,
  PencilIcon,
  PlusIcon,
  SendIcon,
  Trash2Icon,
  XCircleIcon,
} from 'lucide-react'

import {
  ActionMenu,
  InlineAlert,
  ListToolbar,
  StatCard,
  StatusBadge,
  type ActionMenuItem,
  type StatusTone,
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
import { cn, formatCurrency, formatDate, formatNumber } from '@/common/utils'
import { calculateDocument } from '@/features/billing/utils/gst-calculations'
import { salesOrderService } from '@/features/sales-orders/services/sales-order.service'
import { useMockDb } from '@/mocks/react'

import { quotationService } from '../services/quotation.service'
import {
  QUOTATION_CONVERTIBLE_STATUSES,
  QUOTATION_STATUS_LABELS,
  type QuotationStatus,
} from '../types/quotation.types'

const STATUS_TONES: Record<QuotationStatus, StatusTone> = {
  draft: 'neutral',
  sent: 'info',
  accepted: 'success',
  rejected: 'danger',
  expired: 'warning',
  converted: 'success',
}

interface QuotationRow {
  id: string
  quotationNumber: string
  quotationDate: string
  validUntil: string
  customerId: string
  customerName: string
  placeOfSupply: string
  status: QuotationStatus
  itemCount: number
  grandTotal: number
}

type PendingAction = { type: 'send' | 'delete' | 'convert'; quotation: QuotationRow }

export function QuotationListPage() {
  const router = useRouter()
  const quotations = useMockDb((state) => state.quotations)
  const customers = useMockDb((state) => state.customers)

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const rows = useMemo<QuotationRow[]>(
    () =>
      quotations
        .map((quotation) => {
          const customer = customers.find((item) => item.id === quotation.customerId)
          const totals = calculateDocument(quotation.items, {
            supplyType: quotation.supplyType,
            invoiceDiscountPercent: quotation.invoiceDiscountPercent,
          })
          return {
            id: quotation.id,
            quotationNumber: quotation.quotationNumber,
            quotationDate: quotation.quotationDate,
            validUntil: quotation.validUntil,
            customerId: quotation.customerId,
            customerName: customer?.businessName || customer?.name || 'Unknown customer',
            placeOfSupply: quotation.placeOfSupply,
            status: quotation.status,
            itemCount: quotation.items.length,
            grandTotal: totals.grandTotal,
          }
        })
        .sort((a, b) => b.quotationDate.localeCompare(a.quotationDate)),
    [quotations, customers],
  )

  const filters = useMemo<ListFilterConfig<QuotationRow>[]>(
    () => [
      { key: 'status', getValue: (row) => row.status },
      { key: 'customer', getValue: (row) => row.customerId },
    ],
    [],
  )

  const list = useListController<QuotationRow>({
    items: rows,
    getSearchText: (row) =>
      `${row.quotationNumber} ${row.customerName} ${row.placeOfSupply}`,
    filters,
    getSortValue: (row, sortId) => {
      switch (sortId) {
        case 'number':
          return row.quotationNumber
        case 'customer':
          return row.customerName
        case 'date':
          return row.quotationDate
        case 'validUntil':
          return row.validUntil
        case 'total':
          return row.grandTotal
        default:
          return null
      }
    },
    initialSort: { id: 'date', direction: 'desc' },
  })

  const stats = useMemo(
    () => ({
      total: rows.length,
      value: rows
        .filter((row) => row.status !== 'rejected' && row.status !== 'expired')
        .reduce((sum, row) => sum + row.grandTotal, 0),
      converted: rows.filter((row) => row.status === 'converted').length,
      open: rows.filter((row) => row.status === 'draft' || row.status === 'sent' || row.status === 'accepted').length,
    }),
    [rows],
  )

  async function runPendingAction() {
    if (!pendingAction) return
    setIsWorking(true)
    setActionError(null)
    try {
      const { type, quotation } = pendingAction
      if (type === 'send') {
        await quotationService.setStatus(quotation.id, 'sent')
        setPendingAction(null)
      } else if (type === 'delete') {
        await quotationService.remove(quotation.id)
        setPendingAction(null)
      } else {
        const order = await salesOrderService.createFromQuotation(quotation.id)
        setPendingAction(null)
        router.push(`/sales-orders/${order.id}`)
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update quotation.')
      setPendingAction(null)
    } finally {
      setIsWorking(false)
    }
  }

  function rowActions(row: QuotationRow) {
    const actions: ActionMenuItem[] = [
      {
        id: 'view',
        label: 'View quotation',
        icon: EyeIcon,
        onSelect: () => router.push(`/quotations/${row.id}`),
      },
    ]
    if (row.status === 'draft' || row.status === 'sent') {
      actions.push({
        id: 'edit',
        label: 'Edit quotation',
        icon: PencilIcon,
        onSelect: () => router.push(`/quotations/${row.id}/edit`),
      })
    }
    if (row.status === 'draft') {
      actions.push({
        id: 'send',
        label: 'Mark as sent',
        icon: SendIcon,
        onSelect: () => setPendingAction({ type: 'send', quotation: row }),
      })
    }
    if (QUOTATION_CONVERTIBLE_STATUSES.includes(row.status)) {
      actions.push({
        id: 'convert',
        label: 'Convert to sales order',
        icon: ArrowRightIcon,
        onSelect: () => setPendingAction({ type: 'convert', quotation: row }),
      })
    }
    if (row.status === 'draft') {
      actions.push({
        id: 'delete',
        label: 'Delete draft',
        icon: Trash2Icon,
        variant: 'destructive' as const,
        separatorBefore: true,
        onSelect: () => setPendingAction({ type: 'delete', quotation: row }),
      })
    }
    return <ActionMenu label={`Actions for ${row.quotationNumber}`} actions={actions} />
  }

  const columns: DataTableColumn<QuotationRow>[] = [
    {
      id: 'number',
      label: 'Quotation',
      header: 'Quotation',
      sortable: true,
      cell: (row) => (
        <div className="flex flex-col">
          <Link
            href={`/quotations/${row.id}`}
            className="font-medium text-foreground outline-none hover:text-primary focus-visible:underline"
          >
            {row.quotationNumber}
          </Link>
          <span className="text-xs text-muted-foreground">
            {formatNumber(row.itemCount)} line(s)
          </span>
        </div>
      ),
    },
    {
      id: 'customer',
      label: 'Customer',
      header: 'Customer',
      sortable: true,
      cell: (row) => (
        <div className="flex min-w-40 flex-col">
          <span>{row.customerName}</span>
          <span className="text-xs text-muted-foreground">{row.placeOfSupply}</span>
        </div>
      ),
    },
    {
      id: 'date',
      label: 'Quotation date',
      header: 'Date',
      sortable: true,
      cell: (row) => (
        <div className="flex flex-col whitespace-nowrap">
          <span>{formatDate(row.quotationDate)}</span>
          <span className="text-xs text-muted-foreground">Valid till {formatDate(row.validUntil)}</span>
        </div>
      ),
    },
    {
      id: 'total',
      label: 'Grand total',
      header: 'Grand total',
      sortable: true,
      className: 'text-right font-medium tabular-nums',
      headerClassName: 'text-right',
      cell: (row) => formatCurrency(row.grandTotal),
    },
    {
      id: 'status',
      label: 'Status',
      header: 'Status',
      cell: (row) => (
        <StatusBadge tone={STATUS_TONES[row.status]}>
          {QUOTATION_STATUS_LABELS[row.status]}
        </StatusBadge>
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      header: <span className="sr-only">Actions</span>,
      className: 'w-10 text-right',
      headerClassName: 'w-10',
      cell: (row) => <div className="flex justify-end">{rowActions(row)}</div>,
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="Quotations"
        description="Price estimates for customers that convert into sales orders once accepted."
        actions={
          <Link href="/quotations/new" className={cn(buttonVariants())}>
            <PlusIcon aria-hidden="true" />
            New quotation
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total quotations" value={formatNumber(stats.total)} icon={<FileTextIcon />} tone="primary" />
        <StatCard label="Quoted value" value={formatCurrency(stats.value, { fractionDigits: 0 })} hint="Excludes rejected and expired" icon={<CheckCircle2Icon />} tone="primary" />
        <StatCard label="Open quotations" value={formatNumber(stats.open)} hint="Draft, sent or accepted" icon={<XCircleIcon />} tone="warning" />
        <StatCard label="Converted" value={formatNumber(stats.converted)} hint="Now sales orders" icon={<ArrowRightIcon />} tone="success" />
      </div>

      {actionError ? <InlineAlert tone="error">{actionError}</InlineAlert> : null}

      <div className="flex flex-col gap-4">
        <ListToolbar
          searchValue={list.query}
          onSearchChange={list.setQuery}
          searchLabel="Search quotations"
          searchPlaceholder="Search quotation number, customer or state…"
          showReset={list.hasActiveFilters}
          onReset={list.resetFilters}
          filters={
            <>
              <NativeSelect
                aria-label="Filter by status"
                className="sm:w-40"
                value={list.filterValues.status}
                onChange={(event) => list.setFilter('status', event.target.value)}
              >
                <option value="">All statuses</option>
                {(Object.keys(QUOTATION_STATUS_LABELS) as QuotationStatus[]).map((status) => (
                  <option key={status} value={status}>
                    {QUOTATION_STATUS_LABELS[status]}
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
          caption="Quotations with customer, validity, grand total and status"
          columns={columns}
          data={list.pageItems}
          getRowId={(row) => row.id}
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
        title={
          pendingAction?.type === 'convert'
            ? 'Convert to sales order?'
            : pendingAction?.type === 'send'
              ? 'Mark quotation as sent?'
              : 'Delete draft quotation?'
        }
        description={
          pendingAction?.type === 'convert'
            ? `${pendingAction.quotation.quotationNumber} will be locked as converted and a confirmed sales order will be created with the same products and totals.`
            : pendingAction?.type === 'send'
              ? `${pendingAction.quotation.quotationNumber} will be marked sent. You can still edit it until the customer responds.`
              : pendingAction
                ? `${pendingAction.quotation.quotationNumber} will be permanently removed from the mock data.`
                : undefined
        }
        confirmLabel={
          pendingAction?.type === 'convert'
            ? 'Create sales order'
            : pendingAction?.type === 'send'
              ? 'Mark as sent'
              : 'Delete draft'
        }
        variant={pendingAction?.type === 'delete' ? 'destructive' : 'default'}
        isConfirming={isWorking}
        onConfirm={runPendingAction}
      />
    </PageContainer>
  )
}
