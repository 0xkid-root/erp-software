'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { ArrowLeftIcon, ArrowLeftRightIcon, HistoryIcon, ArrowDownToLineIcon, ArrowUpFromLineIcon } from 'lucide-react'

import { ListToolbar, StatCard, StatusBadge, type StatusTone } from '@/common/components/data'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import {
  DataTable,
  TablePagination,
  type DataTableColumn,
} from '@/common/components/tables'
import { NativeSelect } from '@/common/components/ui/native-select'
import {
  useListController,
  type ListFilterConfig,
} from '@/common/hooks/use-list-controller'
import { formatDate, formatNumber } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import {
  STOCK_MOVEMENT_LABELS,
  type StockMovementType,
} from '../types/inventory.types'

interface MovementRow {
  id: string
  date: string
  type: StockMovementType
  productName: string
  sku: string
  warehouseId: string
  warehouseName: string
  quantity: number
  unitLabel: string
  shadeCode: string | null
  caliberCode: string | null
  batchNumber: string | null
  reference: string
  notes: string
}

const TYPE_TONES: Record<StockMovementType, StatusTone> = {
  opening: 'neutral',
  purchase: 'success',
  sale: 'info',
  'adjustment-increase': 'success',
  'adjustment-decrease': 'warning',
  damage: 'danger',
  'transfer-out': 'warning',
  'transfer-in': 'success',
  return: 'info',
}

const INBOUND_TYPES: readonly StockMovementType[] = [
  'opening',
  'purchase',
  'adjustment-increase',
  'transfer-in',
  'return',
]

export function InventoryMovementsPage() {
  const movements = useMockDb((state) => state.stockMovements)
  const warehouses = useMockDb((state) => state.warehouses)

  const rows = useMemo<MovementRow[]>(
    () =>
      movements
        .map((movement) => ({
          id: movement.id,
          date: movement.date,
          type: movement.type,
          productName: movement.productName,
          sku: movement.sku,
          warehouseId: movement.warehouseId,
          warehouseName:
            warehouses.find((warehouse) => warehouse.id === movement.warehouseId)?.name ??
            'Unknown warehouse',
          quantity: movement.quantity,
          unitLabel: movement.unitLabel,
          shadeCode: movement.shadeCode,
          caliberCode: movement.caliberCode,
          batchNumber: movement.batchNumber,
          reference: movement.reference,
          notes: movement.notes,
        }))
        .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)),
    [movements, warehouses],
  )

  const filters = useMemo<ListFilterConfig<MovementRow>[]>(
    () => [
      { key: 'type', getValue: (row) => row.type },
      { key: 'warehouse', getValue: (row) => row.warehouseId },
      { key: 'direction', getValue: (row) => (INBOUND_TYPES.includes(row.type) ? 'in' : 'out') },
    ],
    [],
  )

  const list = useListController<MovementRow>({
    items: rows,
    getSearchText: (row) =>
      `${row.productName} ${row.sku} ${row.reference} ${row.notes} ${row.batchNumber ?? ''} ${row.shadeCode ?? ''}`,
    filters,
    getSortValue: (row, sortId) => {
      switch (sortId) {
        case 'date':
          return row.date
        case 'product':
          return row.productName
        case 'quantity':
          return row.quantity
        case 'reference':
          return row.reference
        default:
          return null
      }
    },
    initialSort: { id: 'date', direction: 'desc' },
  })

  const stats = useMemo(
    () => ({
      total: rows.length,
      inbound: rows.filter((row) => INBOUND_TYPES.includes(row.type)).length,
      outbound: rows.filter((row) => !INBOUND_TYPES.includes(row.type)).length,
      transfers: rows.filter((row) => row.type === 'transfer-in' || row.type === 'transfer-out').length,
    }),
    [rows],
  )

  const columns: DataTableColumn<MovementRow>[] = [
    {
      id: 'date',
      label: 'Date',
      header: 'Date',
      sortable: true,
      cell: (row) => <span className="whitespace-nowrap">{formatDate(row.date)}</span>,
    },
    {
      id: 'type',
      label: 'Movement',
      header: 'Movement',
      cell: (row) => (
        <StatusBadge tone={TYPE_TONES[row.type]}>{STOCK_MOVEMENT_LABELS[row.type]}</StatusBadge>
      ),
    },
    {
      id: 'product',
      label: 'Product',
      header: 'Product',
      sortable: true,
      cell: (row) => (
        <div className="flex min-w-48 flex-col">
          <span className="font-medium text-foreground">{row.productName}</span>
          <span className="text-xs text-muted-foreground">{row.sku}</span>
        </div>
      ),
    },
    {
      id: 'warehouse',
      label: 'Warehouse',
      header: 'Warehouse',
      cell: (row) => row.warehouseName,
    },
    {
      id: 'quantity',
      label: 'Quantity',
      header: 'Quantity',
      sortable: true,
      className: 'text-right tabular-nums whitespace-nowrap',
      headerClassName: 'text-right',
      cell: (row) => (
        <span
          className={
            INBOUND_TYPES.includes(row.type)
              ? 'font-medium text-success'
              : 'font-medium text-foreground'
          }
        >
          {INBOUND_TYPES.includes(row.type) ? '+' : 'âˆ’'}
          {formatNumber(row.quantity)} {row.unitLabel}
        </span>
      ),
    },
    {
      id: 'lot',
      label: 'Shade / caliber / batch',
      header: 'Shade Â· Caliber Â· Batch',
      cell: (row) =>
        row.shadeCode || row.caliberCode || row.batchNumber ? (
          <div className="flex flex-col text-xs">
            <span>
              {row.shadeCode ? `Shade ${row.shadeCode}` : 'â€”'}
              {row.caliberCode ? ` Â· Caliber ${row.caliberCode}` : ''}
            </span>
            <span className="text-muted-foreground">
              {row.batchNumber ? `Batch ${row.batchNumber}` : 'No batch'}
            </span>
          </div>
        ) : (
          <span className="text-muted-foreground">â€”</span>
        ),
    },
    {
      id: 'reference',
      label: 'Reference',
      header: 'Reference',
      sortable: true,
      cell: (row) => (
        <div className="flex max-w-56 flex-col">
          <span className="font-medium text-foreground">{row.reference}</span>
          <span className="truncate text-xs text-muted-foreground">{row.notes}</span>
        </div>
      ),
    },
  ]

  return (
    <PageContainer>
      <div className="flex flex-col gap-3">
        <Link
          href="/inventory"
          className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-4" />
          Inventory
        </Link>
        <PageHeader
          title="Stock movement history"
          description="Every stock in, stock out, damage, transfer and adjustment recorded against the mock inventory ledger."
          actions={
            <Link
              href="/inventory/adjustments"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              <ArrowLeftRightIcon aria-hidden="true" className="size-4" />
              Adjustments
            </Link>
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Movements" value={formatNumber(stats.total)} icon={<HistoryIcon />} tone="primary" />
        <StatCard label="Stock in entries" value={formatNumber(stats.inbound)} hint="Purchases, transfers in, adjustments up" icon={<ArrowDownToLineIcon />} tone="success" />
        <StatCard label="Stock out entries" value={formatNumber(stats.outbound)} hint="Sales, transfers out, damage" icon={<ArrowUpFromLineIcon />} tone="warning" />
        <StatCard label="Stock transfer entries" value={formatNumber(stats.transfers)} icon={<ArrowLeftRightIcon />} tone="default" />
      </div>

      <div className="flex flex-col gap-4">
        <ListToolbar
          searchValue={list.query}
          onSearchChange={list.setQuery}
          searchLabel="Search stock movements"
          searchPlaceholder="Search product, reference, batch or noteâ€¦"
          showReset={list.hasActiveFilters}
          onReset={list.resetFilters}
          filters={
            <>
              <NativeSelect
                aria-label="Filter by movement type"
                className="sm:w-48"
                value={list.filterValues.type}
                onChange={(event) => list.setFilter('type', event.target.value)}
              >
                <option value="">All movement types</option>
                {(Object.keys(STOCK_MOVEMENT_LABELS) as StockMovementType[]).map((type) => (
                  <option key={type} value={type}>
                    {STOCK_MOVEMENT_LABELS[type]}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                aria-label="Filter by direction"
                className="sm:w-36"
                value={list.filterValues.direction}
                onChange={(event) => list.setFilter('direction', event.target.value)}
              >
                <option value="">In &amp; out</option>
                <option value="in">Stock in</option>
                <option value="out">Stock out</option>
              </NativeSelect>
              <NativeSelect
                aria-label="Filter by warehouse"
                className="sm:w-48"
                value={list.filterValues.warehouse}
                onChange={(event) => list.setFilter('warehouse', event.target.value)}
              >
                <option value="">All warehouses</option>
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
          caption="Stock movement history with type, product, warehouse, quantity and reference"
          columns={columns}
          data={list.pageItems}
          getRowId={(row) => row.id}
          sort={list.sort}
          onSortChange={list.toggleSort}
          enableColumnVisibility={false}
        />

        <TablePagination
          page={list.page}
          pageSize={list.pageSize}
          totalItems={list.totalItems}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </div>
    </PageContainer>
  )
}
