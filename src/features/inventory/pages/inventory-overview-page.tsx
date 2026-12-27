'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangleIcon,
  ArrowLeftRightIcon,
  BoxesIcon,
  ClipboardListIcon,
  HistoryIcon,
  WarehouseIcon,
} from 'lucide-react'

import {
  ExportCsvButton,
  ListToolbar,
  StatCard,
  StatusBadge,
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
import { cn, formatCurrency, formatNumber } from '@/common/utils'
import type { Product } from '@/features/products/types/product.types'
import { PRODUCT_UNIT_LABELS } from '@/features/products/utils/product-views'
import { useMockDb } from '@/mocks/react'

import {
  formatStockQuantity,
  getAvailableQuantity,
  getStockStatus,
  getStockUnitLabel,
  getTileStockBreakdown,
  type StockStatus,
} from '../utils/stock-units'

interface StockRow {
  product: Product
  warehouseId: string
  warehouseName: string
  warehouseStatus: 'active' | 'inactive'
  shadeCode: string | null
  caliberCode: string | null
  batchNumber: string | null
  lotId: string
  quantity: number
  quantityLabel: string
  status: StockStatus
  stockValue: number
}

const STOCK_TONES = {
  'in-stock': 'success',
  low: 'warning',
  'out-of-stock': 'danger',
} as const

const STOCK_LABELS = {
  'in-stock': 'In stock',
  low: 'Low stock',
  'out-of-stock': 'Out of stock',
} as const

export function InventoryOverviewPage() {
  const products = useMockDb((state) => state.products)
  const lots = useMockDb((state) => state.inventoryLots)
  const warehouses = useMockDb((state) => state.warehouses)

  const [view, setView] = useState<'product' | 'lot'>('lot')

  const warehouseById = useMemo(
    () => new Map(warehouses.map((warehouse) => [warehouse.id, warehouse])),
    [warehouses],
  )

  const lotRows = useMemo<StockRow[]>(() => {
    return lots
      .map((lot): StockRow | null => {
        const product = products.find((item) => item.id === lot.productId)
        if (!product) return null
        const warehouse = warehouseById.get(lot.warehouseId)
        return {
          product,
          warehouseId: lot.warehouseId,
          warehouseName: warehouse?.name ?? 'Unknown warehouse',
          warehouseStatus: warehouse?.status ?? 'inactive',
          shadeCode: lot.shadeCode,
          caliberCode: lot.caliberCode,
          batchNumber: lot.batchNumber,
          lotId: lot.id,
          quantity: lot.quantity,
          quantityLabel: formatStockQuantity(product, lot.quantity),
          status: getStockStatus(lot.quantity, product.reorderLevel),
          stockValue: lot.quantity * product.purchasePrice,
        }
      })
      .filter((row): row is StockRow => row !== null)
      .sort((a, b) => a.product.name.localeCompare(b.product.name))
  }, [lots, products, warehouseById])

  const productRows = useMemo<StockRow[]>(() => {
    return products
      .map((product): StockRow => {
        const available = getAvailableQuantity(lots, product.id)
        const breakdownLots = lots.filter((lot) => lot.productId === product.id)
        return {
          product,
          warehouseId: '',
          warehouseName: `${breakdownLots.length} lot(s)`,
          warehouseStatus: 'active',
          shadeCode: null,
          caliberCode: null,
          batchNumber: null,
          lotId: product.id,
          quantity: available,
          quantityLabel: formatStockQuantity(product, available),
          status: getStockStatus(available, product.reorderLevel),
          stockValue: available * product.purchasePrice,
        }
      })
      .sort((a, b) => a.product.name.localeCompare(b.product.name))
  }, [products, lots])

  const activeRows = view === 'lot' ? lotRows : productRows

  const filters = useMemo<ListFilterConfig<StockRow>[]>(
    () => [
      { key: 'warehouse', getValue: (row) => row.warehouseId },
      { key: 'status', getValue: (row) => row.status },
      { key: 'productType', getValue: (row) => row.product.productType },
    ],
    [],
  )

  const list = useListController<StockRow>({
    items: activeRows,
    getSearchText: (row) =>
      `${row.product.name} ${row.product.sku} ${row.product.brand} ${row.warehouseName} ${row.shadeCode ?? ''} ${row.caliberCode ?? ''} ${row.batchNumber ?? ''}`,
    filters,
    getSortValue: (row, sortId) => {
      switch (sortId) {
        case 'product':
          return row.product.name
        case 'warehouse':
          return row.warehouseName
        case 'quantity':
          return row.quantity
        case 'value':
          return row.stockValue
        default:
          return null
      }
    },
    initialSort: { id: 'product', direction: 'asc' },
  })

  const stats = useMemo(() => {
    const productLevel = products.map((product) => ({
      product,
      available: getAvailableQuantity(lots, product.id),
    }))
    const low = productLevel.filter(({ product, available }) => {
      const status = getStockStatus(available, product.reorderLevel)
      return status === 'low' || status === 'out-of-stock'
    }).length
    const stockValue = lotRows.reduce((sum, row) => sum + row.stockValue, 0)
    const tileLots = lotRows.filter((row) => row.product.productType === 'tile').length
    return { products: products.length, low, stockValue, tileLots, lots: lotRows.length }
  }, [products, lots, lotRows])

  const columns: DataTableColumn<StockRow>[] = [
    {
      id: 'product',
      label: 'Product',
      header: 'Product',
      sortable: true,
      cell: (row) => (
        <div className="flex min-w-56 flex-col">
          <Link
            href={`/products/${row.product.id}`}
            className="font-medium text-foreground outline-none hover:text-primary focus-visible:underline"
          >
            {row.product.name}
          </Link>
          <span className="text-xs text-muted-foreground">
            {row.product.sku} Â· {row.product.brand}
          </span>
        </div>
      ),
    },
    {
      id: 'warehouse',
      label: 'Warehouse',
      header: 'Warehouse',
      sortable: true,
      cell: (row) =>
        view === 'lot' ? (
          <div className="flex flex-col">
            <span>{row.warehouseName}</span>
            {row.warehouseStatus === 'inactive' ? (
              <span className="text-xs text-muted-foreground">Inactive warehouse</span>
            ) : null}
          </div>
        ) : (
          <span className="text-muted-foreground">{row.warehouseName}</span>
        ),
    },
    {
      id: 'attributes',
      label: 'Shade / caliber / batch',
      header: 'Shade Â· Caliber Â· Batch',
      cell: (row) => {
        if (view !== 'lot' || row.product.productType !== 'tile') {
          return <span className="text-muted-foreground">â€”</span>
        }
        return (
          <div className="flex flex-col text-xs">
            <span className="font-medium text-foreground">
              Shade {row.shadeCode ?? 'â€”'} Â· Caliber {row.caliberCode ?? 'â€”'}
            </span>
            <span className="text-muted-foreground">Batch {row.batchNumber ?? 'â€”'}</span>
          </div>
        )
      },
    },
    {
      id: 'quantity',
      label: 'Stock on hand',
      header: 'Stock on hand',
      sortable: true,
      cell: (row) => (
        <div className="flex flex-col gap-1">
          <span className="font-medium tabular-nums">{row.quantityLabel}</span>
          {row.product.productType === 'tile' ? (
            (() => {
              const breakdown = getTileStockBreakdown(row.product, row.quantity)
              return breakdown ? (
                <span className="text-xs text-muted-foreground">
                  {formatNumber(breakdown.totalPieces)} PCS Â· {formatNumber(breakdown.sqft)} SQFT
                </span>
              ) : null
            })()
          ) : (
            <span className="text-xs text-muted-foreground">
              Stock unit {getStockUnitLabel(row.product)}
            </span>
          )}
        </div>
      ),
    },
    {
      id: 'value',
      label: 'Stock value',
      header: 'Value at cost',
      sortable: true,
      className: 'text-right tabular-nums',
      headerClassName: 'text-right',
      cell: (row) => formatCurrency(row.stockValue, { fractionDigits: 0 }),
    },
    {
      id: 'status',
      label: 'Status',
      header: 'Status',
      cell: (row) => (
        <StatusBadge tone={STOCK_TONES[row.status]}>{STOCK_LABELS[row.status]}</StatusBadge>
      ),
    },
  ]

  const statusFilter = (
    <NativeSelect
      aria-label="Filter by stock status"
      className="sm:w-40"
      value={list.filterValues.status}
      onChange={(event) => list.setFilter('status', event.target.value)}
    >
      <option value="">All stock</option>
      <option value="in-stock">In stock</option>
      <option value="low">Low stock</option>
      <option value="out-of-stock">Out of stock</option>
    </NativeSelect>
  )

  return (
    <PageContainer>
      <PageHeader
        title="Inventory"
        description="Stock on hand by product and by warehouse lot. Tile shade, caliber and batch are never merged into one balance."
        actions={
          <>
            <ExportCsvButton filename={view === 'lot' ? 'stock-by-lot.csv' : 'stock-summary.csv'} headers={view === 'lot' ? ['Product','SKU','Type','Warehouse','Shade','Caliber','Batch','Quantity','Unit','Stock Status','Stock Value'] : ['Product','SKU','Type','Total Quantity','Unit','Stock Status','Stock Value','Lots']} rows={(view === 'lot' ? lotRows : productRows).map((r)=> view === 'lot' ? [r.product.name,r.product.sku,r.product.productType,r.warehouseName,r.shadeCode||'',r.caliberCode||'',r.batchNumber||'',r.quantity,PRODUCT_UNIT_LABELS[r.product.unit],STOCK_LABELS[r.status],r.stockValue] : [r.product.name,r.product.sku,r.product.productType,r.quantity,PRODUCT_UNIT_LABELS[r.product.unit],STOCK_LABELS[r.status],r.stockValue,r.warehouseName])} />
            <Link href="/inventory/adjustments" className={cn(buttonVariants({ variant: 'outline' }))}>
              <ClipboardListIcon aria-hidden="true" />
              Stock adjustments
            </Link>
            <Link href="/inventory/movements" className={cn(buttonVariants({ variant: 'outline' }))}>
              <HistoryIcon aria-hidden="true" />
              Movement history
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Products tracked" value={formatNumber(stats.products)} icon={<BoxesIcon />} tone="primary" />
        <StatCard label="Stock lots" value={formatNumber(stats.lots)} hint={`${formatNumber(stats.tileLots)} tile lots by shade & caliber`} icon={<WarehouseIcon />} tone="default" />
        <StatCard label="Low / out of stock" value={formatNumber(stats.low)} hint="At or below product reorder level" icon={<AlertTriangleIcon />} tone="warning" />
        <StatCard label="Stock value at cost" value={formatCurrency(stats.stockValue, { fractionDigits: 0 })} hint="Purchase price Ã— stock on hand" icon={<ArrowLeftRightIcon />} tone="primary" />
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1" role="group" aria-label="Stock view">
            {(
              [
                { id: 'lot', label: 'By warehouse lot' },
                { id: 'product', label: 'By product' },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={view === option.id}
                onClick={() => {
                  setView(option.id)
                  list.resetFilters()
                }}
                className={cn(
                  'rounded-md px-3 py-1.5 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50',
                  view === option.id
                    ? 'bg-secondary text-secondary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Tiles: {PRODUCT_UNIT_LABELS.box} / {PRODUCT_UNIT_LABELS.piece} / {PRODUCT_UNIT_LABELS.sqft} / {PRODUCT_UNIT_LABELS.sqm} conversions use each product&apos;s configuration.
          </p>
        </div>

        <ListToolbar
          searchValue={list.query}
          onSearchChange={list.setQuery}
          searchLabel="Search inventory"
          searchPlaceholder="Search product, SKU, shade, caliber or batchâ€¦"
          showReset={list.hasActiveFilters}
          onReset={list.resetFilters}
          filters={
            <>
              {view === 'lot' ? (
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
              ) : null}
              <NativeSelect
                aria-label="Filter by product type"
                className="sm:w-40"
                value={list.filterValues.productType}
                onChange={(event) => list.setFilter('productType', event.target.value)}
              >
                <option value="">All product types</option>
                <option value="tile">Tiles</option>
                <option value="sanitaryware">Sanitaryware</option>
                <option value="bath-fitting">Bath fittings</option>
                <option value="adhesive">Adhesives</option>
              </NativeSelect>
              {statusFilter}
            </>
          }
        />

        <DataTable
          caption="Stock on hand by product and warehouse lot with shade, caliber, batch and value"
          columns={columns}
          data={list.pageItems}
          getRowId={(row) => `${view === 'lot' ? row.lotId : row.product.id}-${row.warehouseId}`}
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
    </PageContainer>
  )
}
