'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeftRightIcon, ArrowLeftIcon, CheckCircle2Icon, EyeIcon, PlusIcon, SendIcon, TruckIcon, XCircleIcon } from 'lucide-react'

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
import { cn, formatDate, formatNumber } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import { stockTransferService } from '../services/stock-transfer.service'
import {
  STOCK_TRANSFER_STATUS_LABELS,
  type StockTransferStatus,
} from '../types/warehouse.types'

export const STOCK_TRANSFER_STATUS_TONES: Record<StockTransferStatus, StatusTone> = {
  draft: 'neutral',
  'in-transit': 'warning',
  received: 'success',
  cancelled: 'danger',
}

interface TransferRow {
  id: string
  transferNumber: string
  transferDate: string
  sourceWarehouseId: string
  sourceName: string
  destinationName: string
  itemCount: number
  status: StockTransferStatus
  notes: string
}

type PendingAction = { type: 'dispatch' | 'receive' | 'cancel'; transfer: TransferRow }

export function StockTransferListPage() {
  const router = useRouter()
  const transfers = useMockDb((state) => state.stockTransfers)
  const warehouses = useMockDb((state) => state.warehouses)

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const rows = useMemo<TransferRow[]>(
    () =>
      transfers
        .map((transfer) => ({
          id: transfer.id,
          transferNumber: transfer.transferNumber,
          transferDate: transfer.transferDate,
          sourceWarehouseId: transfer.sourceWarehouseId,
          sourceName:
            warehouses.find((warehouse) => warehouse.id === transfer.sourceWarehouseId)?.name ??
            'Unknown warehouse',
          destinationName:
            warehouses.find((warehouse) => warehouse.id === transfer.destinationWarehouseId)?.name ??
            'Unknown warehouse',
          itemCount: transfer.items.length,
          status: transfer.status,
          notes: transfer.notes,
        }))
        .sort((a, b) => b.transferDate.localeCompare(a.transferDate)),
    [transfers, warehouses],
  )

  const filters = useMemo<ListFilterConfig<TransferRow>[]>(
    () => [
      { key: 'status', getValue: (row) => row.status },
      { key: 'source', getValue: (row) => row.sourceWarehouseId },
    ],
    [],
  )

  const list = useListController<TransferRow>({
    items: rows,
    getSearchText: (row) =>
      `${row.transferNumber} ${row.sourceName} ${row.destinationName} ${row.notes}`,
    filters,
    getSortValue: (row, sortId) => {
      switch (sortId) {
        case 'number':
          return row.transferNumber
        case 'date':
          return row.transferDate
        case 'source':
          return row.sourceName
        case 'destination':
          return row.destinationName
        default:
          return null
      }
    },
    initialSort: { id: 'date', direction: 'desc' },
  })

  const stats = useMemo(
    () => ({
      total: rows.length,
      drafts: rows.filter((row) => row.status === 'draft').length,
      inTransit: rows.filter((row) => row.status === 'in-transit').length,
      received: rows.filter((row) => row.status === 'received').length,
    }),
    [rows],
  )

  async function runPendingAction() {
    if (!pendingAction) return
    setIsWorking(true)
    setActionError(null)
    try {
      if (pendingAction.type === 'dispatch') {
        await stockTransferService.dispatch(pendingAction.transfer.id)
      } else if (pendingAction.type === 'receive') {
        await stockTransferService.receive(pendingAction.transfer.id)
      } else {
        await stockTransferService.cancel(pendingAction.transfer.id)
      }
      setPendingAction(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update stock transfer.')
      setPendingAction(null)
    } finally {
      setIsWorking(false)
    }
  }

  function rowActions(transfer: TransferRow) {
    const actions: ActionMenuItem[] = [
      {
        id: 'view',
        label: 'View transfer',
        icon: EyeIcon,
        onSelect: () => router.push(`/stock-transfers/${transfer.id}`),
      },
    ]
    if (transfer.status === 'draft') {
      actions.push({
        id: 'dispatch',
        label: 'Dispatch transfer',
        icon: SendIcon,
        onSelect: () => setPendingAction({ type: 'dispatch', transfer }),
      })
    }
    if (transfer.status === 'in-transit') {
      actions.push({
        id: 'receive',
        label: 'Mark received',
        icon: CheckCircle2Icon,
        onSelect: () => setPendingAction({ type: 'receive', transfer }),
      })
    }
    if (transfer.status === 'draft' || transfer.status === 'in-transit') {
      actions.push({
        id: 'cancel',
        label: 'Cancel transfer',
        icon: XCircleIcon,
        variant: 'destructive',
        separatorBefore: true,
        onSelect: () => setPendingAction({ type: 'cancel', transfer }),
      })
    }
    return <ActionMenu label={`Actions for ${transfer.transferNumber}`} actions={actions} />
  }

  const columns: DataTableColumn<TransferRow>[] = [
    {
      id: 'number',
      label: 'Transfer',
      header: 'Transfer',
      sortable: true,
      cell: (row) => (
        <div className="flex flex-col">
          <Link
            href={`/stock-transfers/${row.id}`}
            className="font-medium text-foreground outline-none hover:text-primary focus-visible:underline"
          >
            {row.transferNumber}
          </Link>
          <span className="text-xs text-muted-foreground">{formatDate(row.transferDate)}</span>
        </div>
      ),
    },
    {
      id: 'source',
      label: 'Source',
      header: 'Source',
      sortable: true,
      cell: (row) => row.sourceName,
    },
    {
      id: 'destination',
      label: 'Destination',
      header: 'Destination',
      sortable: true,
      cell: (row) => row.destinationName,
    },
    {
      id: 'items',
      label: 'Items',
      header: 'Items',
      cell: (row) => `${formatNumber(row.itemCount)} lot(s)`,
    },
    {
      id: 'status',
      label: 'Status',
      header: 'Status',
      cell: (row) => (
        <StatusBadge tone={STOCK_TRANSFER_STATUS_TONES[row.status]}>
          {STOCK_TRANSFER_STATUS_LABELS[row.status]}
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
      <div className="flex flex-col gap-3">
        <Link
          href="/warehouses"
          className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-4" />
          Warehouses
        </Link>
        <PageHeader
          title="Stock Transfers"
          description="Move stock lots between warehouses with draft, in-transit, received and cancelled states. Source and destination must always differ."
          actions={
            <Link href="/stock-transfers/new" className={cn(buttonVariants())}>
              <PlusIcon aria-hidden="true" />
              New stock transfer
            </Link>
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total transfers" value={formatNumber(stats.total)} icon={<ArrowLeftRightIcon />} tone="primary" />
        <StatCard label="Draft transfers" value={formatNumber(stats.drafts)} icon={<TruckIcon />} tone="default" />
        <StatCard label="In transit" value={formatNumber(stats.inTransit)} hint="Stock deducted from source, not yet received" icon={<SendIcon />} tone="warning" />
        <StatCard label="Received" value={formatNumber(stats.received)} icon={<CheckCircle2Icon />} tone="success" />
      </div>

      {actionError ? <InlineAlert tone="error">{actionError}</InlineAlert> : null}

      <div className="flex flex-col gap-4">
        <ListToolbar
          searchValue={list.query}
          onSearchChange={list.setQuery}
          searchLabel="Search stock transfers"
          searchPlaceholder="Search transfer number, warehouse or note…"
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
                {(Object.keys(STOCK_TRANSFER_STATUS_LABELS) as StockTransferStatus[]).map((status) => (
                  <option key={status} value={status}>
                    {STOCK_TRANSFER_STATUS_LABELS[status]}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                aria-label="Filter by source warehouse"
                className="sm:w-48"
                value={list.filterValues.source}
                onChange={(event) => list.setFilter('source', event.target.value)}
              >
                <option value="">All source warehouses</option>
                {warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name}
                  </option>
                ))}
              </NativeSelect>
            </>
          }
        />

        <DataTable
          caption="Stock transfers with source, destination, item count and status"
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
          pendingAction?.type === 'dispatch'
            ? 'Dispatch this transfer?'
            : pendingAction?.type === 'receive'
              ? 'Mark transfer as received?'
              : 'Cancel this transfer?'
        }
        description={
          pendingAction?.type === 'dispatch'
            ? `${pendingAction.transfer.transferNumber} will deduct its quantities from the source lots and record transfer-out movements.`
            : pendingAction?.type === 'receive'
              ? `${pendingAction.transfer.transferNumber} will add its quantities to matching lots at ${pendingAction.transfer.destinationName} and record transfer-in movements.`
              : pendingAction
                ? `${pendingAction.transfer.transferNumber} will be cancelled. In-transit stock is returned to the source warehouse.`
                : undefined
        }
        confirmLabel={
          pendingAction?.type === 'dispatch'
            ? 'Dispatch transfer'
            : pendingAction?.type === 'receive'
              ? 'Mark received'
              : 'Cancel transfer'
        }
        variant={pendingAction?.type === 'cancel' ? 'destructive' : 'default'}
        isConfirming={isWorking}
        onConfirm={runPendingAction}
      />
    </PageContainer>
  )
}
