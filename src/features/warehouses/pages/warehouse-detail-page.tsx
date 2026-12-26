'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { ArrowLeftIcon, PencilIcon } from 'lucide-react'

import {
  DetailList,
  FormSection,
  StatCard,
  StatusBadge,
} from '@/common/components/data'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { buttonVariants } from '@/common/components/ui/button'
import { cn, formatCurrency, formatDate, formatNumber } from '@/common/utils'
import { formatStockQuantity, getStockUnitLabel } from '@/features/inventory/utils/stock-units'
import { useMockDb } from '@/mocks/react'

import { buildWarehouseViews } from '../utils/warehouse-views'

export interface WarehouseDetailPageProps {
  warehouseId: string
}

export function WarehouseDetailPage({ warehouseId }: WarehouseDetailPageProps) {
  const warehouses = useMockDb((state) => state.warehouses)
  const lots = useMockDb((state) => state.inventoryLots)
  const products = useMockDb((state) => state.products)

  const view = useMemo(
    () => buildWarehouseViews(warehouses, lots, products).find((item) => item.id === warehouseId),
    [warehouses, lots, products, warehouseId],
  )

  const warehouseLots = useMemo(
    () =>
      lots
        .filter((lot) => lot.warehouseId === warehouseId)
        .map((lot) => {
          const product = products.find((item) => item.id === lot.productId)
          return { lot, product }
        })
        .filter((entry): entry is { lot: (typeof entry)['lot']; product: NonNullable<(typeof entry)['product']> } => Boolean(entry.product))
        .sort((a, b) => a.product.name.localeCompare(b.product.name)),
    [lots, products, warehouseId],
  )

  if (!view) {
    return (
      <PageContainer>
        <PageHeader
          title="Warehouse not found"
          description="The warehouse may have been deleted, or the page was reloaded which restores the mock data."
        />
        <div>
          <Link href="/warehouses" className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Back to warehouses
          </Link>
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <div className="flex flex-col gap-3">
        <Link
          href="/warehouses"
          className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-4" />
          All warehouses
        </Link>
        <PageHeader
          title={view.name}
          description={`${view.code} · ${view.city}, ${view.state}${view.isPrimary ? ' · Primary warehouse' : ''}`}
          actions={
            <>
              <Link href="/stock-transfers" className={cn(buttonVariants({ variant: 'outline' }))}>
                Stock transfers
              </Link>
              <Link href={`/warehouses/${view.id}/edit`} className={cn(buttonVariants())}>
                <PencilIcon aria-hidden="true" />
                Edit warehouse
              </Link>
            </>
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Products stocked" value={formatNumber(view.productCount)} tone="primary" />
        <StatCard label="Stock lots" value={formatNumber(view.lotCount)} hint="Shade / caliber / batch separated for tiles" tone="default" />
        <StatCard label="Stock value at cost" value={formatCurrency(view.stockValue, { fractionDigits: 0 })} tone="primary" />
        <StatCard
          label="Status"
          value={
            <StatusBadge tone={view.status === 'active' ? 'success' : 'neutral'} className="text-sm">
              {view.status === 'active' ? 'Active' : 'Inactive'}
            </StatusBadge>
          }
          hint={view.isPrimary ? 'Receives confirmed purchases & deliveries' : 'Secondary location'}
          tone="default"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <FormSection title="Warehouse information" className="lg:col-span-2">
          <DetailList
            items={[
              { term: 'Warehouse name', value: view.name },
              { term: 'Warehouse code', value: <span className="font-mono">{view.code}</span> },
              { term: 'Contact person', value: view.contactPerson },
              { term: 'Mobile', value: view.mobile },
              { term: 'Address', value: view.address, fullWidth: true },
              { term: 'City', value: view.city },
              { term: 'State', value: view.state },
              { term: 'Created on', value: formatDate(view.createdAt) },
            ]}
          />
        </FormSection>

        <FormSection title="Stock note">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Stock balances are held in inventory lots per product, shade, caliber and batch. Use
            stock transfers to move lots between warehouses — dispatch removes stock from the source
            lot and receipt creates or merges the matching lot at the destination.
          </p>
          <Link href="/inventory" className={cn(buttonVariants({ variant: 'outline' }), 'justify-center')}>
            Open inventory
          </Link>
        </FormSection>
      </div>

      <FormSection title="Stock at this warehouse" description="Lots currently held here." contentClassName="gap-3">
        {warehouseLots.length === 0 ? (
          <p className="text-sm text-muted-foreground">No stock lots are recorded at this warehouse.</p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">Product</th>
                    <th scope="col" className="px-3 py-2 font-medium">Shade · Caliber · Batch</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">Stock on hand</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">Value at cost</th>
                  </tr>
                </thead>
                <tbody>
                  {warehouseLots.map(({ lot, product }) => (
                    <tr key={lot.id} className="border-t border-border">
                      <td className="px-3 py-2">
                        <p className="font-medium text-foreground">{product.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {product.sku} · stock unit {getStockUnitLabel(product)}
                        </p>
                      </td>
                      <td className="px-3 py-2 text-xs text-muted-foreground">
                        {lot.shadeCode ? `Shade ${lot.shadeCode}` : 'No shade'} ·{' '}
                        {lot.caliberCode ? `Caliber ${lot.caliberCode}` : 'No caliber'}
                        <br />
                        {lot.batchNumber ? `Batch ${lot.batchNumber}` : 'No batch'}
                      </td>
                      <td className="px-3 py-2 text-right font-medium tabular-nums">
                        {formatStockQuantity(product, lot.quantity)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {formatCurrency(lot.quantity * product.purchasePrice, { fractionDigits: 0 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </FormSection>
    </PageContainer>
  )
}
