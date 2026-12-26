'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  CheckCircle2Icon,
  EyeIcon,
  PackageCheckIcon,
  PlusIcon,
  SendIcon,
  TruckIcon,
  XCircleIcon,
} from 'lucide-react'

import {
  ActionMenu,
  ListToolbar,
  StatCard,
  StatusBadge,
  type ActionMenuItem,
  type StatusTone,
} from '@/common/components/data'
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
import { cn, formatDate, formatNumber } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import {
  DELIVERY_STATUS_LABELS,
  type DeliveryStatus,
} from '../types/delivery.types'

const STATUS_TONES: Record<DeliveryStatus, StatusTone> = {
  scheduled: 'neutral',
  ready: 'info',
  dispatched: 'warning',
  'partially-delivered': 'warning',
  delivered: 'success',
  cancelled: 'danger',
}

interface DeliveryRow {
  id: string
  deliveryNumber: string
  salesOrderId: string
  salesOrderNumber: string
  customerId: string
  customerName: string
  deliveryAddress: string
  scheduledDate: string
  status: DeliveryStatus
  itemCount: number
  deliveredItemCount: number
  notes: string
}

export function DeliveryListPage() {
  const router = useRouter()
  const deliveries = useMockDb((state) => state.deliveries)
  const customers = useMockDb((state) => state.customers)

  const rows = useMemo<DeliveryRow[]>(
    () =>
      deliveries
        .map((delivery) => {
          const customer = customers.find((item) => item.id === delivery.customerId)
          return {
            id: delivery.id,
            deliveryNumber: delivery.deliveryNumber,
            salesOrderId: delivery.salesOrderId,
            salesOrderNumber: delivery.salesOrderNumber,
            customerId: delivery.customerId,
            customerName: customer?.businessName || customer?.name || 'Unknown customer',
            deliveryAddress: delivery.deliveryAddress,
            scheduledDate: delivery.scheduledDate,
            status: delivery.status,
            itemCount: delivery.items.length,
            deliveredItemCount: delivery.items.filter(
              (item) => item.deliveredQuantity + 0.0001 >= item.orderedQuantity,
            ).length,
            notes: delivery.notes,
          }
        })
        .sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate)),
    [deliveries, customers],
  )

  const filters = useMemo<ListFilterConfig<DeliveryRow>[]>(
    () => [
      { key: 'status', getValue: (row) => row.status },
      { key: 'customer', getValue: (row) => row.customerId },
    ],
    [],
  )

  const list = useListController<DeliveryRow>({
    items: rows,
    getSearchText: (row) =>
      `${row.deliveryNumber} ${row.salesOrderNumber} ${row.customerName} ${row.deliveryAddress}`,
    filters,
    getSortValue: (row, sortId) => {
      switch (sortId) {
        case 'number':
          return row.deliveryNumber
        case 'order':
          return row.salesOrderNumber
        case 'customer':
          return row.customerName
        case 'date':
          return row.scheduledDate
        default:
          return null
      }
    },
    initialSort: { id: 'date', direction: 'desc' },
  })

  const stats = useMemo(
    () => ({
      total: rows.length,
      active: rows.filter((row) => ['scheduled', 'ready', 'dispatched'].includes(row.status)).length,
      partial: rows.filter((row) => row.status === 'partially-delivered').length,
      delivered: rows.filter((row) => row.status === 'delivered').length,
    }),
    [rows],
  )

  function rowActions(row: DeliveryRow) {
    const actions: ActionMenuItem[] = [
      {
        id: 'view',
        label: 'View delivery',
        icon: EyeIcon,
        onSelect: () => router.push(`/deliveries/${row.id}`),
      },
    ]
    if (row.status === 'scheduled' || row.status === 'ready') {
      actions.push({
        id: 'order',
        label: 'Open sales order',
        icon: TruckIcon,
        onSelect: () => router.push(`/sales-orders/${row.salesOrderId}`),
      })
    }
    return <ActionMenu label={`Actions for ${row.deliveryNumber}`} actions={actions} />
  }

  const columns: DataTableColumn<DeliveryRow>[] = [
    {
      id: 'number',
      label: 'Delivery',
      header: 'Delivery',
      sortable: true,
      cell: (row) => (
        <div className="flex flex-col">
          <Link
            href={`/deliveries/${row.id}`}
            className="font-medium text-foreground outline-none hover:text-primary focus-visible:underline"
          >
            {row.deliveryNumber}
          </Link>
          <span className="text-xs text-muted-foreground">
            SO {row.salesOrderNumber}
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
          <span className="text-foreground">{row.customerName}</span>
          <span className="max-w-56 truncate text-xs text-muted-foreground">
            {row.deliveryAddress}
          </span>
        </div>
      ),
    },
    {
      id: 'date',
      label: 'Scheduled date',
      header: 'Scheduled',
      sortable: true,
      cell: (row) => formatDate(row.scheduledDate),
    },
    {
      id: 'items',
      label: 'Progress',
      header: 'Lines delivered',
      cell: (row) => (
        <span className="tabular-nums">
          {formatNumber(row.deliveredItemCount)} / {formatNumber(row.itemCount)} lines
        </span>
      ),
    },
    {
      id: 'status',
      label: 'Status',
      header: 'Status',
      cell: (row) => (
        <StatusBadge tone={STATUS_TONES[row.status]}>
          {DELIVERY_STATUS_LABELS[row.status]}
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
        title="Deliveries"
        description="Delivery challans created from sales orders with dispatch status, partial delivery quantities and challan preview."
        actions={
          <>
            <Link href="/sales-orders" className={cn(buttonVariants({ variant: 'outline' }))}>
              Sales orders
            </Link>
            <Link href="/sales-orders" className={cn(buttonVariants())}>
              <PlusIcon aria-hidden="true" />
              Create from sales order
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total deliveries" value={formatNumber(stats.total)} icon={<TruckIcon />} tone="primary" />
        <StatCard label="In progress" value={formatNumber(stats.active)} hint="Scheduled, ready or dispatched" icon={<SendIcon />} tone="primary" />
        <StatCard label="Partially delivered" value={formatNumber(stats.partial)} hint="Balance quantities still pending" icon={<PackageCheckIcon />} tone="warning" />
        <StatCard label="Delivered" value={formatNumber(stats.delivered)} icon={<CheckCircle2Icon />} tone="success" />
      </div>

      <div className="flex flex-col gap-4">
        <ListToolbar
          searchValue={list.query}
          onSearchChange={list.setQuery}
          searchLabel="Search deliveries"
          searchPlaceholder="Search delivery number, sales order, customer or address…"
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
                {(Object.keys(DELIVERY_STATUS_LABELS) as DeliveryStatus[]).map((status) => (
                  <option key={status} value={status}>
                    {DELIVERY_STATUS_LABELS[status]}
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
          caption="Delivery challans with sales order, customer, scheduled date and status"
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

      <p className="text-xs text-muted-foreground">
        <XCircleIcon aria-hidden="true" className="mr-1 inline size-3.5 align-[-3px]" />
        Deliveries are created from a confirmed sales order. Deliverable stock is issued from the
        primary warehouse lots when quantities are recorded as delivered.
      </p>
    </PageContainer>
  )
}
