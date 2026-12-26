'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ClipboardListIcon,
  EyeIcon,
  FileCheck2Icon,
  PencilIcon,
  PlusIcon,
  ReceiptIcon,
  Trash2Icon,
  WalletIcon,
  XCircleIcon,
} from 'lucide-react'

import {
  ActionMenu,
  InlineAlert,
  ListToolbar,
  StatCard,
  StatusBadge,
  type ActionMenuItem,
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
import { getSalesOrderAdvance } from '@/features/payments/utils/payment-selectors'
import { useMockDb } from '@/mocks/react'

import { salesOrderService } from '../services/sales-order.service'
import {
  SALES_ORDER_STATUS_LABELS,
  type SalesOrderStatus,
} from '../types/sales-order.types'
import { SALES_ORDER_STATUS_TONES } from '../utils/sales-order-status'

interface OrderRow {
  id: string
  orderNumber: string
  customerId: string
  customerName: string
  orderDate: string
  expectedDeliveryDate: string
  status: SalesOrderStatus
  grandTotal: number
  advanceReceived: number
  balance: number
  invoiceId?: string
  invoiceNumber?: string
  hasInvoice: boolean
  hasActiveDelivery: boolean
  quotationNumber: string
}

type PendingAction = { type: 'confirm' | 'process' | 'cancel' | 'invoice' | 'delete'; order: OrderRow }

const ACTION_TITLES: Record<PendingAction['type'], { title: string; confirm: string; variant: 'default' | 'destructive' }> = {
  confirm: { title: 'Confirm this sales order?', confirm: 'Confirm order', variant: 'default' },
  process: { title: 'Start processing this order?', confirm: 'Move to processing', variant: 'default' },
  cancel: { title: 'Cancel this sales order?', confirm: 'Cancel order', variant: 'destructive' },
  invoice: { title: 'Create GST invoice?', confirm: 'Create invoice', variant: 'default' },
  delete: { title: 'Delete draft sales order?', confirm: 'Delete draft', variant: 'destructive' },
}

export function SalesOrderListPage() {
  const router = useRouter()
  const salesOrders = useMockDb((state) => state.salesOrders)
  const customers = useMockDb((state) => state.customers)
  const invoices = useMockDb((state) => state.invoices)
  const payments = useMockDb((state) => state.payments)
  const deliveries = useMockDb((state) => state.deliveries)

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const rows = useMemo<OrderRow[]>(
    () =>
      salesOrders
        .map((order) => {
          const customer = customers.find((item) => item.id === order.customerId)
          const totals = calculateDocument(order.items, {
            supplyType: order.supplyType,
            invoiceDiscountPercent: order.invoiceDiscountPercent,
          })
          const advanceReceived = getSalesOrderAdvance(payments, order.id)
          const linkedInvoice =
            (order.invoiceId ? invoices.find((item) => item.id === order.invoiceId) : undefined) ??
            invoices.find((item) => item.salesOrderId === order.id)
          return {
            id: order.id,
            orderNumber: order.orderNumber,
            customerId: order.customerId,
            customerName: customer?.businessName || customer?.name || 'Unknown customer',
            orderDate: order.orderDate,
            expectedDeliveryDate: order.expectedDeliveryDate,
            status: order.status,
            grandTotal: totals.grandTotal,
            advanceReceived,
            balance: Math.max(0, totals.grandTotal - advanceReceived),
            invoiceId: order.invoiceId ?? linkedInvoice?.id,
            invoiceNumber: linkedInvoice?.invoiceNumber,
            hasInvoice: Boolean(linkedInvoice || order.invoiceId),
            hasActiveDelivery: deliveries.some(
              (delivery) => delivery.salesOrderId === order.id && delivery.status !== 'cancelled',
            ),
            quotationNumber: order.quotationNumber,
          }
        })
        .sort((a, b) => b.orderDate.localeCompare(a.orderDate)),
    [salesOrders, customers, invoices, payments, deliveries],
  )

  const filters = useMemo<ListFilterConfig<OrderRow>[]>(
    () => [
      { key: 'status', getValue: (row) => row.status },
      { key: 'customer', getValue: (row) => row.customerId },
      { key: 'invoiced', getValue: (row) => (row.invoiceId ? 'yes' : 'no') },
    ],
    [],
  )

  const list = useListController<OrderRow>({
    items: rows,
    getSearchText: (row) =>
      `${row.orderNumber} ${row.customerName} ${row.quotationNumber} ${row.invoiceNumber ?? ''}`,
    filters,
    getSortValue: (row, sortId) => {
      switch (sortId) {
        case 'number':
          return row.orderNumber
        case 'customer':
          return row.customerName
        case 'date':
          return row.orderDate
        case 'delivery':
          return row.expectedDeliveryDate
        case 'total':
          return row.grandTotal
        case 'advance':
          return row.advanceReceived
        case 'balance':
          return row.balance
        default:
          return null
      }
    },
    initialSort: { id: 'date', direction: 'desc' },
  })

  const stats = useMemo(() => {
    const active = rows.filter((row) => row.status !== 'cancelled')
    return {
      total: rows.length,
      open: active.filter((row) => row.status !== 'delivered').length,
      value: active.reduce((sum, row) => sum + row.grandTotal, 0),
      advances: active.reduce((sum, row) => sum + row.advanceReceived, 0),
    }
  }, [rows])

  async function runPendingAction() {
    if (!pendingAction) return
    setIsWorking(true)
    setActionError(null)
    try {
      const { type, order } = pendingAction
      if (type === 'invoice') {
        const invoice = await salesOrderService.createInvoice(order.id)
        setPendingAction(null)
        router.push(`/invoices/${invoice.id}`)
        return
      }
      if (type === 'delete') {
        await salesOrderService.remove(order.id)
      } else if (type === 'confirm') {
        await salesOrderService.setStatus(order.id, 'confirmed')
      } else if (type === 'process') {
        await salesOrderService.setStatus(order.id, 'processing')
      } else {
        await salesOrderService.setStatus(order.id, 'cancelled')
      }
      setPendingAction(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update sales order.')
      setPendingAction(null)
    } finally {
      setIsWorking(false)
    }
  }

  function rowActions(order: OrderRow) {
    const actions: ActionMenuItem[] = [
      {
        id: 'view',
        label: 'View order',
        icon: EyeIcon,
        onSelect: () => router.push(`/sales-orders/${order.id}`),
      },
    ]
    const canEditOrder =
      order.status === 'draft' ||
      (order.status === 'confirmed' &&
        !order.hasInvoice &&
        !order.hasActiveDelivery &&
        order.advanceReceived === 0)
    if (canEditOrder) {
      actions.push({
        id: 'edit',
        label: 'Edit order',
        icon: PencilIcon,
        onSelect: () => router.push(`/sales-orders/${order.id}/edit`),
      })
    }
    if (order.status === 'draft') {
      actions.push({
        id: 'confirm',
        label: 'Confirm order',
        icon: FileCheck2Icon,
        onSelect: () => setPendingAction({ type: 'confirm', order }),
      })
    }
    if (order.status === 'confirmed') {
      actions.push({
        id: 'process',
        label: 'Start processing',
        icon: ClipboardListIcon,
        onSelect: () => setPendingAction({ type: 'process', order }),
      })
    }
    if (
      !order.hasInvoice &&
      ['confirmed', 'processing', 'partially-delivered', 'delivered'].includes(order.status)
    ) {
      actions.push({
        id: 'invoice',
        label: 'Create invoice',
        icon: ReceiptIcon,
        onSelect: () => setPendingAction({ type: 'invoice', order }),
      })
    }
    if (
      ['draft', 'confirmed', 'processing'].includes(order.status) &&
      !order.hasInvoice &&
      !order.hasActiveDelivery &&
      order.advanceReceived === 0
    ) {
      actions.push({
        id: 'cancel',
        label: 'Cancel order',
        icon: XCircleIcon,
        variant: 'destructive' as const,
        separatorBefore: true,
        onSelect: () => setPendingAction({ type: 'cancel', order }),
      })
    }
    if (order.status === 'draft') {
      actions.push({
        id: 'delete',
        label: 'Delete draft',
        icon: Trash2Icon,
        variant: 'destructive' as const,
        onSelect: () => setPendingAction({ type: 'delete', order }),
      })
    }
    return <ActionMenu label={`Actions for ${order.orderNumber}`} actions={actions} />
  }

  const columns: DataTableColumn<OrderRow>[] = [
    {
      id: 'number',
      label: 'Sales order',
      header: 'Sales order',
      sortable: true,
      cell: (row) => (
        <div className="flex flex-col">
          <Link
            href={`/sales-orders/${row.id}`}
            className="font-medium text-foreground outline-none hover:text-primary focus-visible:underline"
          >
            {row.orderNumber}
          </Link>
          <span className="text-xs text-muted-foreground">
            {row.quotationNumber ? `From ${row.quotationNumber}` : 'Direct order'}
            {row.invoiceNumber ? ` · ${row.invoiceNumber}` : ''}
          </span>
        </div>
      ),
    },
    {
      id: 'customer',
      label: 'Customer',
      header: 'Customer',
      sortable: true,
      cell: (row) => row.customerName,
    },
    {
      id: 'date',
      label: 'Order date',
      header: 'Order date',
      sortable: true,
      cell: (row) => (
        <div className="flex flex-col whitespace-nowrap">
          <span>{formatDate(row.orderDate)}</span>
          <span className="text-xs text-muted-foreground">
            Expected {formatDate(row.expectedDeliveryDate)}
          </span>
        </div>
      ),
    },
    {
      id: 'total',
      label: 'Order total',
      header: 'Total',
      sortable: true,
      className: 'text-right tabular-nums',
      headerClassName: 'text-right',
      cell: (row) => formatCurrency(row.grandTotal),
    },
    {
      id: 'advance',
      label: 'Advance received',
      header: 'Advance',
      sortable: true,
      className: 'text-right tabular-nums',
      headerClassName: 'text-right',
      cell: (row) => formatCurrency(row.advanceReceived),
    },
    {
      id: 'balance',
      label: 'Balance',
      header: 'Balance',
      sortable: true,
      className: 'text-right font-medium tabular-nums',
      headerClassName: 'text-right',
      cell: (row) => formatCurrency(row.balance),
    },
    {
      id: 'status',
      label: 'Status',
      header: 'Status',
      cell: (row) => (
        <StatusBadge tone={SALES_ORDER_STATUS_TONES[row.status]}>
          {SALES_ORDER_STATUS_LABELS[row.status]}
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
        title="Sales Orders"
        description="Confirmed customer orders moving through processing, delivery and invoicing."
        actions={
          <Link href="/sales-orders/new" className={cn(buttonVariants())}>
            <PlusIcon aria-hidden="true" />
            New sales order
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total orders" value={formatNumber(stats.total)} icon={<ClipboardListIcon />} tone="primary" />
        <StatCard label="Open orders" value={formatNumber(stats.open)} hint="Not yet fully delivered" icon={<FileCheck2Icon />} tone="warning" />
        <StatCard label="Order value" value={formatCurrency(stats.value, { fractionDigits: 0 })} hint="Excludes cancelled orders" icon={<ReceiptIcon />} tone="primary" />
        <StatCard label="Advances received" value={formatCurrency(stats.advances, { fractionDigits: 0 })} icon={<WalletIcon />} tone="success" />
      </div>

      {actionError ? <InlineAlert tone="error">{actionError}</InlineAlert> : null}

      <div className="flex flex-col gap-4">
        <ListToolbar
          searchValue={list.query}
          onSearchChange={list.setQuery}
          searchLabel="Search sales orders"
          searchPlaceholder="Search order number, customer, quotation or invoice…"
          showReset={list.hasActiveFilters}
          onReset={list.resetFilters}
          filters={
            <>
              <NativeSelect
                aria-label="Filter by status"
                className="sm:w-48"
                value={list.filterValues.status}
                onChange={(event) => list.setFilter('status', event.target.value)}
              >
                <option value="">All statuses</option>
                {(Object.keys(SALES_ORDER_STATUS_LABELS) as SalesOrderStatus[]).map((status) => (
                  <option key={status} value={status}>
                    {SALES_ORDER_STATUS_LABELS[status]}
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
              <NativeSelect
                aria-label="Filter by invoice status"
                className="sm:w-40"
                value={list.filterValues.invoiced}
                onChange={(event) => list.setFilter('invoiced', event.target.value)}
              >
                <option value="">Any invoice state</option>
                <option value="yes">Invoiced</option>
                <option value="no">Not invoiced</option>
              </NativeSelect>
            </>
          }
        />

        <DataTable
          caption="Sales orders with customer, dates, totals, advances and status"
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
        title={pendingAction ? ACTION_TITLES[pendingAction.type].title : ''}
        description={
          pendingAction
            ? pendingAction.type === 'invoice'
              ? `A GST invoice will be created for ${pendingAction.order.orderNumber} with the same lines and GST treatment, and linked back to the order.`
              : pendingAction.type === 'cancel'
                ? `${pendingAction.order.orderNumber} will be cancelled. Delivered or already invoiced orders should be handled from their detail pages.`
                : pendingAction.type === 'delete'
                  ? `${pendingAction.order.orderNumber} will be permanently removed from the mock data.`
                  : 'This moves the order to the next allowed status.'
            : undefined
        }
        confirmLabel={pendingAction ? ACTION_TITLES[pendingAction.type].confirm : 'Confirm'}
        variant={pendingAction ? ACTION_TITLES[pendingAction.type].variant : 'default'}
        isConfirming={isWorking}
        onConfirm={runPendingAction}
      />
    </PageContainer>
  )
}
