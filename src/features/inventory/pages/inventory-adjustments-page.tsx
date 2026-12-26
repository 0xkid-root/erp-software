'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowDownRightIcon, ArrowLeftIcon, ArrowUpRightIcon, ClipboardListIcon, PlusIcon, TriangleAlertIcon } from 'lucide-react'

import { ListToolbar, StatCard, StatusBadge, type StatusTone } from '@/common/components/data'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import {
  DataTable,
  TablePagination,
  type DataTableColumn,
} from '@/common/components/tables'
import { Button } from '@/common/components/ui/button'
import { NativeSelect } from '@/common/components/ui/native-select'
import {
  useListController,
  type ListFilterConfig,
} from '@/common/hooks/use-list-controller'
import { formatDate, formatNumber } from '@/common/utils'
import { PRODUCT_UNIT_LABELS } from '@/features/products/utils/product-views'
import { useMockDb } from '@/mocks/react'

import { AdjustmentFormDialog } from '../components/adjustment-form-dialog'
import {
  STOCK_MOVEMENT_LABELS,
  type StockAdjustmentType,
} from '../types/inventory.types'

interface AdjustmentRow {
  id: string
  adjustmentNumber: string
  date: string
  warehouseId: string
  warehouseName: string
  productName: string
  sku: string
  adjustmentType: StockAdjustmentType
  quantity: number
  inputUnit: string
  baseQuantity: number
  shadeCode: string | null
  caliberCode: string | null
  batchNumber: string | null
  reason: string
  notes: string
}

const TYPE_LABELS: Record<StockAdjustmentType, string> = {
  increase: 'Increase',
  decrease: 'Decrease',
  damage: 'Damaged',
}

const TYPE_TONES: Record<StockAdjustmentType, StatusTone> = {
  increase: 'success',
  decrease: 'warning',
  damage: 'danger',
}

export function InventoryAdjustmentsPage() {
  const adjustments = useMockDb((state) => state.stockAdjustments)
  const products = useMockDb((state) => state.products)
  const warehouses = useMockDb((state) => state.warehouses)

  const [dialogOpen, setDialogOpen] = useState(false)

  const rows = useMemo<AdjustmentRow[]>(
    () =>
      adjustments
        .map((adjustment) => {
          const product = products.find((item) => item.id === adjustment.productId)
          return {
            id: adjustment.id,
            adjustmentNumber: adjustment.adjustmentNumber,
            date: adjustment.date,
            warehouseId: adjustment.warehouseId,
            warehouseName:
              warehouses.find((warehouse) => warehouse.id === adjustment.warehouseId)?.name ??
              'Unknown warehouse',
            productName: product?.name ?? 'Deleted product',
            sku: product?.sku ?? '—',
            adjustmentType: adjustment.adjustmentType,
            quantity: adjustment.quantity,
            inputUnit: PRODUCT_UNIT_LABELS[adjustment.inputUnit] ?? adjustment.inputUnit,
            baseQuantity: adjustment.baseQuantity,
            shadeCode: adjustment.shadeCode,
            caliberCode: adjustment.caliberCode,
            batchNumber: adjustment.batchNumber,
            reason: adjustment.reason,
            notes: adjustment.notes,
          }
        })
        .sort((a, b) => b.date.localeCompare(a.date) || b.adjustmentNumber.localeCompare(a.adjustmentNumber)),
    [adjustments, products, warehouses],
  )

  const filters = useMemo<ListFilterConfig<AdjustmentRow>[]>(
    () => [
      { key: 'type', getValue: (row) => row.adjustmentType },
      { key: 'warehouse', getValue: (row) => row.warehouseId },
    ],
    [],
  )

  const list = useListController<AdjustmentRow>({
    items: rows,
    getSearchText: (row) =>
      `${row.adjustmentNumber} ${row.productName} ${row.sku} ${row.reason} ${row.batchNumber ?? ''}`,
    filters,
    getSortValue: (row, sortId) => {
      switch (sortId) {
        case 'number':
          return row.adjustmentNumber
        case 'date':
          return row.date
        case 'product':
          return row.productName
        case 'type':
          return TYPE_LABELS[row.adjustmentType]
        default:
          return null
      }
    },
    initialSort: { id: 'date', direction: 'desc' },
  })

  const stats = useMemo(
    () => ({
      total: rows.length,
      increase: rows.filter((row) => row.adjustmentType === 'increase').length,
      decrease: rows.filter((row) => row.adjustmentType === 'decrease').length,
      damage: rows.filter((row) => row.adjustmentType === 'damage').length,
    }),
    [rows],
  )

  const columns: DataTableColumn<AdjustmentRow>[] = [
    {
      id: 'number',
      label: 'Adjustment',
      header: 'Adjustment',
      sortable: true,
      cell: (row) => (
        <div className="flex flex-col">
          <span className="font-medium text-foreground">{row.adjustmentNumber}</span>
          <span className="text-xs text-muted-foreground">{formatDate(row.date)}</span>
        </div>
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
      id: 'type',
      label: 'Type',
      header: 'Type',
      sortable: true,
      cell: (row) => (
        <StatusBadge tone={TYPE_TONES[row.adjustmentType]}>
          {TYPE_LABELS[row.adjustmentType]}
        </StatusBadge>
      ),
    },
    {
      id: 'quantity',
      label: 'Quantity',
      header: 'Quantity',
      cell: (row) => (
        <div className="flex flex-col tabular-nums">
          <span className="font-medium text-foreground">
            {row.adjustmentType === 'increase' ? '+' : '−'}
            {formatNumber(row.quantity)} {row.inputUnit}
          </span>
          <span className="text-xs text-muted-foreground">
            Stock impact {row.adjustmentType === 'increase' ? '+' : '−'}
            {formatNumber(row.baseQuantity)} base
          </span>
        </div>
      ),
    },
    {
      id: 'lot',
      label: 'Shade / caliber / batch',
      header: 'Shade · Caliber · Batch',
      cell: (row) =>
        row.shadeCode || row.caliberCode || row.batchNumber ? (
          <div className="flex flex-col text-xs">
            <span className="text-foreground">
              {row.shadeCode ? `Shade ${row.shadeCode}` : '—'}
              {row.caliberCode ? ` · Caliber ${row.caliberCode}` : ''}
            </span>
            <span className="text-muted-foreground">
              {row.batchNumber ? `Batch ${row.batchNumber}` : 'No batch'}
            </span>
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      id: 'reason',
      label: 'Reason',
      header: 'Reason',
      cell: (row) => (
        <div className="flex max-w-56 flex-col">
          <span className="text-sm text-foreground">{row.reason}</span>
          {row.notes ? (
            <span className="truncate text-xs text-muted-foreground">{row.notes}</span>
          ) : null}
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
          title="Stock adjustments"
          description="Increase, decrease or write off stock with a traced reason. Every adjustment updates the lot balance and movement history."
          actions={
            <Button type="button" onClick={() => setDialogOpen(true)}>
              <PlusIcon aria-hidden="true" />
              New adjustment
            </Button>
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total adjustments" value={formatNumber(stats.total)} icon={<ClipboardListIcon />} tone="primary" />
        <StatCard label="Stock increases" value={formatNumber(stats.increase)} icon={<ArrowUpRightIcon />} tone="success" />
        <StatCard label="Stock decreases" value={formatNumber(stats.decrease)} icon={<ArrowDownRightIcon />} tone="warning" />
        <StatCard label="Damaged stock entries" value={formatNumber(stats.damage)} icon={<TriangleAlertIcon />} tone="danger" />
      </div>

      <div className="flex flex-col gap-4">
        <ListToolbar
          searchValue={list.query}
          onSearchChange={list.setQuery}
          searchLabel="Search stock adjustments"
          searchPlaceholder="Search adjustment number, product, reason or batch…"
          showReset={list.hasActiveFilters}
          onReset={list.resetFilters}
          filters={
            <>
              <NativeSelect
                aria-label="Filter by adjustment type"
                className="sm:w-40"
                value={list.filterValues.type}
                onChange={(event) => list.setFilter('type', event.target.value)}
              >
                <option value="">All types</option>
                <option value="increase">Increase</option>
                <option value="decrease">Decrease</option>
                <option value="damage">Damaged</option>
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
          caption="Stock adjustments with product, warehouse, quantity, lot attributes and reason"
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

      <p className="text-xs text-muted-foreground">
        Adjustments are ledger entries and cannot be edited or deleted.{' '}
        {STOCK_MOVEMENT_LABELS['adjustment-increase']} / {STOCK_MOVEMENT_LABELS['adjustment-decrease']} appear in movement history.
      </p>

      <AdjustmentFormDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </PageContainer>
  )
}
