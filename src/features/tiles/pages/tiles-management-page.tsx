'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  BoxesIcon,
  CalculatorIcon,
  LayersIcon,
  LockIcon,
  RulerIcon,
  WalletIcon,
} from 'lucide-react'

import {
  FormSection,
  InlineAlert,
  ListToolbar,
  StatCard,
} from '@/common/components/data'
import { Field } from '@/common/components/forms'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import {
  DataTable,
  TablePagination,
  type DataTableColumn,
} from '@/common/components/tables'
import { Button, buttonVariants } from '@/common/components/ui/button'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/common/components/ui/dialog'
import { useListController, type ListFilterConfig } from '@/common/hooks/use-list-controller'
import { cn, formatCurrency, formatNumber, todayISO } from '@/common/utils'
import { inventoryService } from '@/features/inventory/services/inventory.service'
import type { InventoryLot } from '@/features/inventory/types/inventory.types'
import type { Product } from '@/features/products/types/product.types'
import {
  formatTileStock,
  fromPieces,
  getSqftPerPiece,
  getSqmPerPiece,
  getTileConversion,
  splitPiecesIntoBoxes,
  TILE_UNIT_LABELS,
  toPieces,
  type TileUnit,
} from '@/industries/tiles-sanitaryware/tiles'
import { useMockDb } from '@/mocks/react'

type TileProduct = Product & { tileSpec: NonNullable<Product['tileSpec']> }

function isTileProductComplete(product: Product): product is TileProduct {
  return product.productType === 'tile' && Boolean(product.tileSpec)
}

interface TileLotRow {
  lotId: string
  productId: string
  productName: string
  sku: string
  sizeLabel: string
  warehouseId: string
  warehouseName: string
  shadeCode: string
  caliberCode: string
  batchNumber: string
  quantity: number
  reserved: number
  available: number
  boxes: number
  loosePieces: number
  sqft: number
  sqm: number
}

const SELL_UNITS: readonly TileUnit[] = ['box', 'piece', 'sqft', 'sqm']

export function TilesManagementPage() {
  const products = useMockDb((state) => state.products)
  const lots = useMockDb((state) => state.inventoryLots)
  const warehouses = useMockDb((state) => state.warehouses)

  const tileProducts = useMemo(
    () => products.filter(isTileProductComplete).sort((a, b) => a.name.localeCompare(b.name)),
    [products],
  )

  const rows = useMemo<TileLotRow[]>(() => {
    const productById = new Map(tileProducts.map((product) => [product.id, product]))
    const warehouseById = new Map(warehouses.map((warehouse) => [warehouse.id, warehouse]))
    return lots
      .map((lot): TileLotRow | null => {
        const product = productById.get(lot.productId)
        if (!product) return null
        const breakdown = splitPiecesIntoBoxes(lot.quantity, getTileConversion(product.tileSpec))
        const reserved = lot.reservedQuantity ?? 0
        return {
          lotId: lot.id,
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          sizeLabel: product.tileSpec.sizeLabel,
          warehouseId: lot.warehouseId,
          warehouseName: warehouseById.get(lot.warehouseId)?.name ?? 'Unknown warehouse',
          shadeCode: lot.shadeCode ?? '—',
          caliberCode: lot.caliberCode ?? '—',
          batchNumber: lot.batchNumber ?? '—',
          quantity: lot.quantity,
          reserved,
          available: Math.max(0, Math.round((lot.quantity - reserved) * 100) / 100),
          boxes: breakdown.fullBoxes,
          loosePieces: breakdown.loosePieces,
          sqft: breakdown.sqft,
          sqm: breakdown.sqm,
        }
      })
      .filter((row): row is TileLotRow => row !== null)
      .sort(
        (a, b) =>
          a.productName.localeCompare(b.productName) ||
          a.shadeCode.localeCompare(b.shadeCode) ||
          a.caliberCode.localeCompare(b.caliberCode),
      )
  }, [lots, tileProducts, warehouses])

  const filters = useMemo<ListFilterConfig<TileLotRow>[]>(
    () => [
      { key: 'product', getValue: (row) => row.productId },
      { key: 'warehouse', getValue: (row) => row.warehouseId },
    ],
    [],
  )

  const list = useListController<TileLotRow>({
    items: rows,
    getSearchText: (row) =>
      `${row.productName} ${row.sku} ${row.shadeCode} ${row.caliberCode} ${row.batchNumber} ${row.warehouseName}`,
    filters,
    getSortValue: (row, sortId) => {
      switch (sortId) {
        case 'product':
          return row.productName
        case 'shade':
          return row.shadeCode
        case 'quantity':
          return row.quantity
        case 'available':
          return row.available
        default:
          return null
      }
    },
    initialSort: { id: 'product', direction: 'asc' },
  })

  const [reserveTarget, setReserveTarget] = useState<TileLotRow | null>(null)
  const [reserveValue, setReserveValue] = useState(0)
  const [reserveError, setReserveError] = useState<string | null>(null)
  const [isReserving, setIsReserving] = useState(false)

  // Partial-box sale workflow
  const [saleProductId, setSaleProductId] = useState('')
  const [saleLotId, setSaleLotId] = useState('')
  const [saleUnit, setSaleUnit] = useState<TileUnit>('box')
  const [saleQuantity, setSaleQuantity] = useState(1)
  const [saleCustomer, setSaleCustomer] = useState('')
  const [saleError, setSaleError] = useState<string | null>(null)
  const [saleSuccess, setSaleSuccess] = useState<string | null>(null)
  const [isSelling, setIsSelling] = useState(false)

  const saleProduct = tileProducts.find((product) => product.id === saleProductId)
  const saleLots = useMemo(
    () =>
      lots
        .filter((lot) => lot.productId === saleProductId && lot.quantity > 0)
        .sort((a, b) => (a.shadeCode ?? '').localeCompare(b.shadeCode ?? '')),
    [lots, saleProductId],
  )
  const saleLot: InventoryLot | undefined = saleLots.find((lot) => lot.id === saleLotId)

  const saleCalc = useMemo(() => {
    if (!saleProduct) return null
    const config = getTileConversion(saleProduct.tileSpec)
    const safeQuantity = Number.isFinite(saleQuantity) && saleQuantity > 0 ? saleQuantity : 0
    const pieces = toPieces(safeQuantity, saleUnit, config)
    const pricePerUnit =
      saleUnit === 'box'
        ? saleProduct.sellingPrice
        : saleUnit === 'piece'
          ? saleProduct.sellingPrice / config.piecesPerBox
          : saleUnit === 'sqft'
            ? saleProduct.sellingPrice / config.sqftPerBox
            : saleProduct.sellingPrice / config.sqmPerBox
    return {
      config,
      pieces,
      boxesEquivalent: fromPieces(pieces, 'box', config),
      sqft: fromPieces(pieces, 'sqft', config),
      sqm: fromPieces(pieces, 'sqm', config),
      pricePerUnit,
      amount: safeQuantity * pricePerUnit,
    }
  }, [saleProduct, saleUnit, saleQuantity])

  async function submitSale() {
    setSaleError(null)
    setSaleSuccess(null)
    if (!saleProduct || !saleLot || !saleCalc) {
      setSaleError('Select a tile product and a shade/caliber lot first.')
      return
    }
    if (saleCalc.pieces <= 0) {
      setSaleError('Enter a sale quantity greater than zero.')
      return
    }
    setIsSelling(true)
    try {
      const remaining = Math.round((saleLot.quantity - saleCalc.pieces) * 100) / 100
      await inventoryService.recordCounterSale({
        productId: saleProduct.id,
        lotId: saleLot.id,
        unit: saleUnit,
        quantity: saleQuantity,
        customerName: saleCustomer,
        date: todayISO(),
      })
      setSaleSuccess(
        `Recorded ${formatNumber(saleQuantity)} ${TILE_UNIT_LABELS[saleUnit]} (${formatNumber(saleCalc.pieces)} PCS) from shade ${saleLot.shadeCode ?? '—'} / caliber ${saleLot.caliberCode ?? '—'}. Remaining in lot: ${formatTileStock(remaining, getTileConversion(saleProduct.tileSpec))}.`,
      )
      setSaleQuantity(1)
      setSaleCustomer('')
    } catch (error) {
      setSaleError(error instanceof Error ? error.message : 'Unable to record counter sale.')
    } finally {
      setIsSelling(false)
    }
  }

  async function submitReservation() {
    if (!reserveTarget) return
    setReserveError(null)
    setIsReserving(true)
    try {
      await inventoryService.setLotReservation(reserveTarget.lotId, reserveValue)
      setReserveTarget(null)
    } catch (error) {
      setReserveError(error instanceof Error ? error.message : 'Unable to update reservation.')
    } finally {
      setIsReserving(false)
    }
  }

  const stats = useMemo(() => {
    const totalPieces = rows.reduce((sum, row) => sum + row.quantity, 0)
    const reserved = rows.reduce((sum, row) => sum + row.reserved, 0)
    const stockValue = rows.reduce((sum, row) => {
      const product = tileProducts.find((item) => item.id === row.productId)
      return sum + row.quantity * (product?.purchasePrice ?? 0) * (1 / (product?.tileSpec.piecesPerBox ?? 1))
    }, 0)
    return { products: tileProducts.length, lots: rows.length, totalPieces, reserved, stockValue }
  }, [rows, tileProducts])

  const columns: DataTableColumn<TileLotRow>[] = [
    {
      id: 'product',
      label: 'Tile',
      header: 'Tile',
      sortable: true,
      cell: (row) => (
        <div className="flex min-w-52 flex-col">
          <Link
            href={`/products/${row.productId}`}
            className="font-medium text-foreground outline-none hover:text-primary focus-visible:underline"
          >
            {row.productName}
          </Link>
          <span className="text-xs text-muted-foreground">
            {row.sizeLabel} · {row.sku}
          </span>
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
      id: 'shade',
      label: 'Shade',
      header: 'Shade',
      sortable: true,
      cell: (row) => <span className="font-mono text-xs">{row.shadeCode}</span>,
    },
    {
      id: 'caliber',
      label: 'Caliber',
      header: 'Caliber',
      cell: (row) => <span className="font-mono text-xs">{row.caliberCode}</span>,
    },
    {
      id: 'batch',
      label: 'Batch',
      header: 'Batch / lot',
      cell: (row) => <span className="font-mono text-xs">{row.batchNumber}</span>,
    },
    {
      id: 'quantity',
      label: 'Stock on hand',
      header: 'Stock on hand',
      sortable: true,
      cell: (row) => (
        <div className="flex flex-col">
          <span className="font-medium text-foreground">
            {formatNumber(row.boxes)} BOX
            {row.loosePieces > 0 ? ` + ${formatNumber(row.loosePieces)} PCS` : ''}
          </span>
          <span className="text-xs text-muted-foreground">
            {formatNumber(row.quantity)} PCS · {formatNumber(row.sqft)} SQFT · {formatNumber(row.sqm)} SQM
          </span>
        </div>
      ),
    },
    {
      id: 'reserved',
      label: 'Reserved',
      header: 'Reserved',
      cell: (row) => (
        <div className="flex flex-col tabular-nums">
          <span>{formatNumber(row.reserved)} PCS</span>
          {row.reserved > 0 ? (
            <span className="text-xs text-muted-foreground">Held for orders</span>
          ) : null}
        </div>
      ),
    },
    {
      id: 'available',
      label: 'Available to sell',
      header: 'Available',
      sortable: true,
      cell: (row) => (
        <span className="font-medium tabular-nums">{formatNumber(row.available)} PCS</span>
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      header: <span className="sr-only">Actions</span>,
      className: 'w-24 text-right',
      headerClassName: 'w-24',
      cell: (row) => (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setReserveError(null)
              setReserveValue(row.reserved)
              setReserveTarget(row)
            }}
          >
            Reserve
          </Button>
        </div>
      ),
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="Tiles Management"
        description="Shade, caliber and batch-wise tile stock with per-product box conversion, partial-box counter sales and reservations."
        actions={
          <Link href="/inventory" className={cn(buttonVariants({ variant: 'outline' }))}>
            Open inventory
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Tile products" value={formatNumber(stats.products)} icon={<RulerIcon />} tone="primary" />
        <StatCard label="Shade / caliber lots" value={formatNumber(stats.lots)} hint={`${formatNumber(stats.totalPieces)} PCS on hand`} icon={<LayersIcon />} tone="primary" />
        <StatCard label="Reserved stock" value={`${formatNumber(stats.reserved)} PCS`} hint="Not available for counter sale" icon={<LockIcon />} tone="warning" />
        <StatCard label="Tile stock value" value={formatCurrency(stats.stockValue, { fractionDigits: 0 })} hint="Stock converted to boxes × purchase price" icon={<WalletIcon />} tone="default" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <FormSection
          title="Partial-box counter sale"
          description="Sell in BOX, PCS, SQFT or SQM. The quantity is converted to pieces using this tile's own box configuration and deducted from the chosen shade/caliber lot."
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Tile product" htmlFor="tile-sale-product" required>
              <NativeSelect
                id="tile-sale-product"
                value={saleProductId}
                onChange={(event) => {
                  setSaleProductId(event.target.value)
                  setSaleLotId('')
                  setSaleUnit('box')
                  setSaleError(null)
                  setSaleSuccess(null)
                }}
              >
                <option value="">Select tile</option>
                {tileProducts.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} · {product.tileSpec.sizeLabel}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Shade & caliber lot" htmlFor="tile-sale-lot" required hint="Lots are never combined across shades or calibers.">
              <NativeSelect
                id="tile-sale-lot"
                value={saleLotId}
                disabled={!saleProductId}
                onChange={(event) => {
                  setSaleLotId(event.target.value)
                  setSaleSuccess(null)
                }}
              >
                <option value="">Select lot</option>
                {saleLots.map((lot) => (
                  <option key={lot.id} value={lot.id}>
                    Shade {lot.shadeCode ?? '—'} · Caliber {lot.caliberCode ?? '—'} ·{' '}
                    {formatNumber(lot.quantity - (lot.reservedQuantity ?? 0))} available
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Sell unit" htmlFor="tile-sale-unit" required>
              <NativeSelect
                id="tile-sale-unit"
                value={saleUnit}
                onChange={(event) => setSaleUnit(event.target.value as TileUnit)}
              >
                {SELL_UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {TILE_UNIT_LABELS[unit]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Quantity" htmlFor="tile-sale-quantity" required>
              <Input
                id="tile-sale-quantity"
                type="number"
                min={0}
                step="0.01"
                value={saleQuantity}
                onChange={(event) => setSaleQuantity(Number(event.target.value))}
              />
            </Field>
            <Field label="Customer (optional)" htmlFor="tile-sale-customer" className="sm:col-span-2">
              <Input
                id="tile-sale-customer"
                value={saleCustomer}
                onChange={(event) => setSaleCustomer(event.target.value)}
                placeholder="Walk-in customer name"
              />
            </Field>
          </div>

          {saleCalc && saleProduct ? (
            <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
              <p className="font-medium text-foreground">Conversion for {saleProduct.name}</p>
              <p>
                1 BOX = {formatNumber(saleCalc.config.piecesPerBox)} PCS ={' '}
                {formatNumber(saleCalc.config.sqftPerBox)} SQFT ={' '}
                {formatNumber(saleCalc.config.sqmPerBox)} SQM · 1 PCS ={' '}
                {getSqftPerPiece(saleCalc.config).toFixed(2)} SQFT ({getSqmPerPiece(saleCalc.config).toFixed(3)} SQM)
              </p>
              <p>
                Selling {formatNumber(saleQuantity)} {TILE_UNIT_LABELS[saleUnit]} deducts{' '}
                <span className="font-medium text-foreground">{formatNumber(saleCalc.pieces)} PCS</span>{' '}
                ({saleCalc.boxesEquivalent.toFixed(2)} BOX · {formatNumber(saleCalc.sqft)} SQFT ·{' '}
                {formatNumber(saleCalc.sqm)} SQM).
              </p>
              <p>
                Price {formatCurrency(saleCalc.pricePerUnit)} per {TILE_UNIT_LABELS[saleUnit]} ·
                Estimated amount <span className="font-medium text-foreground">{formatCurrency(saleCalc.amount)}</span>
              </p>
              {saleLot ? (
                <p>
                  After this sale the lot keeps{' '}
                  <span className="font-medium text-foreground">
                    {formatNumber(saleLot.quantity - saleCalc.pieces)} PCS
                  </span>{' '}
                  ({formatTileStock(Math.max(0, saleLot.quantity - saleCalc.pieces), saleCalc.config)}). Reserved{' '}
                  {formatNumber(saleLot.reservedQuantity ?? 0)} PCS stays held.
                </p>
              ) : null}
            </div>
          ) : null}

          {saleError ? <InlineAlert tone="error">{saleError}</InlineAlert> : null}
          {saleSuccess ? <InlineAlert tone="success">{saleSuccess}</InlineAlert> : null}

          <div className="flex justify-end">
            <Button type="button" onClick={() => void submitSale()} disabled={isSelling}>
              <CalculatorIcon aria-hidden="true" />
              {isSelling ? 'Recording…' : 'Record counter sale'}
            </Button>
          </div>
        </FormSection>

        <FormSection
          title="Unit conversion reference"
          description="Every tile product carries its own conversion — nothing is hardcoded across products."
        >
          <div className="overflow-hidden rounded-lg border border-border">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-sm">
                <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">Tile</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">1 BOX</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">1 PCS</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {tileProducts.map((product) => {
                    const config = getTileConversion(product.tileSpec)
                    return (
                      <tr key={product.id} className="border-t border-border">
                        <td className="px-3 py-2">
                          <p className="font-medium text-foreground">{product.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {product.tileSpec.sizeLabel} · {product.tileSpec.finish}
                          </p>
                        </td>
                        <td className="px-3 py-2 text-right text-xs tabular-nums whitespace-nowrap">
                          {formatNumber(config.piecesPerBox)} PCS
                          <br />
                          {formatNumber(config.sqftPerBox)} SQFT · {formatNumber(config.sqmPerBox)} SQM
                        </td>
                        <td className="px-3 py-2 text-right text-xs tabular-nums whitespace-nowrap">
                          {getSqftPerPiece(config).toFixed(2)} SQFT
                          <br />
                          {getSqmPerPiece(config).toFixed(3)} SQM
                        </td>
                        <td className="px-3 py-2 text-right text-xs tabular-nums whitespace-nowrap">
                          {formatCurrency(product.sellingPrice, { fractionDigits: 0 })}/BOX
                          <br />
                          {formatCurrency(product.sellingPrice / config.piecesPerBox)}/PCS
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </FormSection>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">
            Stock by product · shade · caliber · batch
          </h2>
          <span className="text-xs text-muted-foreground">
            <BoxesIcon aria-hidden="true" className="mr-1 inline size-3.5 align-[-3px]" />
            Incompatible shade or caliber lots are never merged.
          </span>
        </div>
        <ListToolbar
          searchValue={list.query}
          onSearchChange={list.setQuery}
          searchLabel="Search tile stock lots"
          searchPlaceholder="Search tile, shade, caliber or batch…"
          showReset={list.hasActiveFilters}
          onReset={list.resetFilters}
          filters={
            <>
              <NativeSelect
                aria-label="Filter by tile product"
                className="sm:w-52"
                value={list.filterValues.product}
                onChange={(event) => list.setFilter('product', event.target.value)}
              >
                <option value="">All tiles</option>
                {tileProducts.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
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
          caption="Tile stock separated by product, shade, caliber and batch with conversion breakdown"
          columns={columns}
          data={list.pageItems}
          getRowId={(row) => row.lotId}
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

      <Dialog
        open={reserveTarget !== null}
        onOpenChange={(open) => {
          if (!open) setReserveTarget(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reserve stock on lot</DialogTitle>
            <DialogDescription>
              {reserveTarget
                ? `${reserveTarget.productName} · Shade ${reserveTarget.shadeCode} · Caliber ${reserveTarget.caliberCode} · Batch ${reserveTarget.batchNumber}. Lot balance ${formatNumber(reserveTarget.quantity)} PCS.`
                : ''}
            </DialogDescription>
          </DialogHeader>
          {reserveError ? <InlineAlert tone="error">{reserveError}</InlineAlert> : null}
          <Field
            label="Reserved quantity (PCS)"
            htmlFor="reserve-quantity"
            hint="Reserved pieces stay in the lot but are not available for counter sales."
          >
            <Input
              id="reserve-quantity"
              type="number"
              min={0}
              max={reserveTarget?.quantity ?? 0}
              step="1"
              value={reserveValue}
              onChange={(event) => setReserveValue(Number(event.target.value))}
            />
          </Field>
          <DialogFooter className="-mx-4 -mb-4">
            <Button type="button" variant="outline" onClick={() => setReserveTarget(null)} disabled={isReserving}>
              Cancel
            </Button>
            <Button type="button" onClick={() => void submitReservation()} disabled={isReserving}>
              {isReserving ? 'Saving…' : 'Save reservation'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}
