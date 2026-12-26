'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  AlertTriangleIcon,
  EyeIcon,
  LayoutGridIcon,
  ListIcon,
  PackageIcon,
  PackagePlusIcon,
  PackageXIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from 'lucide-react'

import {
  ActionMenu,
  InlineAlert,
  ListToolbar,
  StatCard,
  StatusBadge,
  type StatusTone,
} from '@/common/components/data'
import { ConfirmationDialog } from '@/common/components/feedback'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import {
  DataTable,
  TablePagination,
  type DataTableColumn,
} from '@/common/components/tables'
import { Button, buttonVariants } from '@/common/components/ui/button'
import { NativeSelect } from '@/common/components/ui/native-select'
import {
  useListController,
  type ListFilterConfig,
} from '@/common/hooks/use-list-controller'
import { cn, formatCurrency, formatNumber } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import { productService } from '../services/product.service'
import type { ProductStatus } from '../types/product.types'
import {
  buildProductViews,
  getDefaultProductImage,
  PRODUCT_STATUS_LABELS,
  PRODUCT_TYPE_LABELS,
  type ProductView,
} from '../utils/product-views'

const STATUS_TONES: Record<ProductStatus, StatusTone> = {
  active: 'success',
  inactive: 'neutral',
  discontinued: 'warning',
}

const STOCK_LABELS = {
  'in-stock': 'In stock',
  low: 'Low stock',
  'out-of-stock': 'Out of stock',
} as const

const STOCK_TONES = {
  'in-stock': 'success',
  low: 'warning',
  'out-of-stock': 'danger',
} as const

export function ProductListPage() {
  const router = useRouter()
  const products = useMockDb((state) => state.products)
  const categories = useMockDb((state) => state.categories)
  const lots = useMockDb((state) => state.inventoryLots)

  const [view, setView] = useState<'table' | 'grid'>('table')
  const [deleteTarget, setDeleteTarget] = useState<ProductView | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const views = useMemo(
    () => buildProductViews(products, categories, lots),
    [products, categories, lots],
  )

  const brands = useMemo(
    () => Array.from(new Set(products.map((product) => product.brand))).sort(),
    [products],
  )

  const filters = useMemo<ListFilterConfig<ProductView>[]>(
    () => [
      { key: 'category', getValue: (product) => product.categoryId },
      { key: 'brand', getValue: (product) => product.brand },
      { key: 'stock', getValue: (product) => product.stockStatus },
      { key: 'status', getValue: (product) => product.status },
    ],
    [],
  )

  const list = useListController<ProductView>({
    items: views,
    getSearchText: (product) =>
      `${product.name} ${product.sku} ${product.barcode} ${product.brand} ${product.categoryName}`,
    filters,
    getSortValue: (product, sortId) => {
      switch (sortId) {
        case 'name':
          return product.name
        case 'brand':
          return product.brand
        case 'category':
          return product.categoryName
        case 'sellingPrice':
          return product.sellingPrice
        case 'purchasePrice':
          return product.purchasePrice
        case 'stock':
          return product.availableQuantity
        default:
          return null
      }
    },
    initialSort: { id: 'name', direction: 'asc' },
  })

  const stats = useMemo(
    () => ({
      total: views.length,
      active: views.filter((product) => product.status === 'active').length,
      lowStock: views.filter((product) => product.stockStatus === 'low').length,
      outOfStock: views.filter((product) => product.stockStatus === 'out-of-stock').length,
    }),
    [views],
  )

  async function confirmDelete() {
    if (!deleteTarget) return
    setIsDeleting(true)
    setActionError(null)
    try {
      await productService.remove(deleteTarget.id)
      setDeleteTarget(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to delete product.')
      setDeleteTarget(null)
    } finally {
      setIsDeleting(false)
    }
  }

  function rowActions(product: ProductView) {
    return (
      <ActionMenu
        label={`Actions for ${product.name}`}
        actions={[
          {
            id: 'view',
            label: 'View details',
            icon: EyeIcon,
            onSelect: () => router.push(`/products/${product.id}`),
          },
          {
            id: 'edit',
            label: 'Edit product',
            icon: PencilIcon,
            onSelect: () => router.push(`/products/${product.id}/edit`),
          },
          {
            id: 'delete',
            label: 'Delete product',
            icon: Trash2Icon,
            variant: 'destructive',
            separatorBefore: true,
            onSelect: () => setDeleteTarget(product),
          },
        ]}
      />
    )
  }

  const columns: DataTableColumn<ProductView>[] = [
    {
      id: 'name',
      label: 'Product',
      header: 'Product',
      sortable: true,
      cell: (product) => (
        <div className="flex min-w-56 items-center gap-3">
          <Image
            src={product.imageUrl || getDefaultProductImage(product.productType)}
            alt=""
            width={44}
            height={44}
            className="size-11 shrink-0 rounded-lg border border-border bg-muted object-cover"
          />
          <div className="flex min-w-0 flex-col">
            <Link
              href={`/products/${product.id}`}
              className="truncate font-medium text-foreground outline-none hover:text-primary focus-visible:underline"
            >
              {product.name}
            </Link>
            <span className="truncate text-xs text-muted-foreground">
              {product.sku} · {PRODUCT_TYPE_LABELS[product.productType]}
            </span>
          </div>
        </div>
      ),
    },
    {
      id: 'brand',
      label: 'Brand',
      header: 'Brand',
      sortable: true,
      cell: (product) => product.brand,
    },
    {
      id: 'category',
      label: 'Category',
      header: 'Category',
      sortable: true,
      cell: (product) => product.categoryName,
    },
    {
      id: 'sellingPrice',
      label: 'Selling price',
      header: 'Selling price',
      sortable: true,
      className: 'text-right tabular-nums',
      headerClassName: 'text-right',
      cell: (product) => (
        <div className="flex flex-col items-end">
          <span className="font-medium">{formatCurrency(product.sellingPrice, { fractionDigits: 0 })}</span>
          <span className="text-xs text-muted-foreground">
            per {product.productType === 'tile' ? 'BOX' : product.stockUnit}
          </span>
        </div>
      ),
    },
    {
      id: 'purchasePrice',
      label: 'Purchase price',
      header: 'Purchase price',
      sortable: true,
      className: 'text-right tabular-nums',
      headerClassName: 'text-right',
      cell: (product) =>
        product.productType === 'tile' || product.productType === 'sanitaryware' || product.productType === 'bath-fitting'
          ? formatCurrency(product.purchasePrice, { fractionDigits: 0 })
          : '—',
    },
    {
      id: 'stock',
      label: 'Available stock',
      header: 'Stock',
      sortable: true,
      cell: (product) => (
        <div className="flex flex-col gap-1">
          <span className="font-medium tabular-nums">{product.stockLabel}</span>
          <StatusBadge tone={STOCK_TONES[product.stockStatus]} className="w-fit">
            {STOCK_LABELS[product.stockStatus]}
          </StatusBadge>
        </div>
      ),
    },
    {
      id: 'status',
      label: 'Status',
      header: 'Status',
      cell: (product) => (
        <StatusBadge tone={STATUS_TONES[product.status]}>
          {PRODUCT_STATUS_LABELS[product.status]}
        </StatusBadge>
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      header: <span className="sr-only">Actions</span>,
      className: 'w-10 text-right',
      headerClassName: 'w-10',
      cell: (product) => <div className="flex justify-end">{rowActions(product)}</div>,
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="Products"
        description="Tiles, sanitaryware, bath fittings and consumables with pricing, GST and live stock across warehouses."
        actions={
          <>
            <Link
              href="/products/categories"
              className={cn(buttonVariants({ variant: 'outline' }))}
            >
              Manage categories
            </Link>
            <Link href="/products/new" className={cn(buttonVariants())}>
              <PlusIcon aria-hidden="true" />
              Add product
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total products" value={formatNumber(stats.total)} icon={<PackageIcon />} tone="primary" />
        <StatCard label="Active products" value={formatNumber(stats.active)} icon={<PackagePlusIcon />} tone="success" />
        <StatCard label="Low stock" value={formatNumber(stats.lowStock)} hint="At or below reorder level" icon={<AlertTriangleIcon />} tone="warning" />
        <StatCard label="Out of stock" value={formatNumber(stats.outOfStock)} icon={<PackageXIcon />} tone="danger" />
      </div>

      {actionError ? <InlineAlert tone="error">{actionError}</InlineAlert> : null}

      <div className="flex flex-col gap-4">
        <ListToolbar
          searchValue={list.query}
          onSearchChange={list.setQuery}
          searchLabel="Search products"
          searchPlaceholder="Search name, SKU, brand or barcode…"
          showReset={list.hasActiveFilters}
          onReset={list.resetFilters}
          actions={
            <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1" role="group" aria-label="View mode">
              <Button
                type="button"
                variant={view === 'table' ? 'secondary' : 'ghost'}
                size="icon-sm"
                aria-pressed={view === 'table'}
                aria-label="Table view"
                onClick={() => setView('table')}
              >
                <ListIcon aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant={view === 'grid' ? 'secondary' : 'ghost'}
                size="icon-sm"
                aria-pressed={view === 'grid'}
                aria-label="Grid view"
                onClick={() => setView('grid')}
              >
                <LayoutGridIcon aria-hidden="true" />
              </Button>
            </div>
          }
          filters={
            <>
              <NativeSelect
                aria-label="Filter by category"
                className="sm:w-44"
                value={list.filterValues.category}
                onChange={(event) => list.setFilter('category', event.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                aria-label="Filter by brand"
                className="sm:w-44"
                value={list.filterValues.brand}
                onChange={(event) => list.setFilter('brand', event.target.value)}
              >
                <option value="">All brands</option>
                {brands.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                aria-label="Filter by stock status"
                className="sm:w-40"
                value={list.filterValues.stock}
                onChange={(event) => list.setFilter('stock', event.target.value)}
              >
                <option value="">All stock</option>
                <option value="in-stock">In stock</option>
                <option value="low">Low stock</option>
                <option value="out-of-stock">Out of stock</option>
              </NativeSelect>
              <NativeSelect
                aria-label="Filter by product status"
                className="sm:w-40"
                value={list.filterValues.status}
                onChange={(event) => list.setFilter('status', event.target.value)}
              >
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="discontinued">Discontinued</option>
              </NativeSelect>
            </>
          }
        />

        {view === 'table' ? (
          <DataTable
            caption="Product catalogue with brand, category, pricing and available stock"
            columns={columns}
            data={list.pageItems}
            getRowId={(product) => product.id}
            sort={list.sort}
            onSortChange={list.toggleSort}
            emptyState={
              <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card p-10 text-center">
                <PackageIcon aria-hidden="true" className="size-6 text-muted-foreground" />
                <p className="font-medium text-foreground">No products found</p>
                <p className="text-sm text-muted-foreground">
                  Try a different search or clear the filters to see the full catalogue.
                </p>
              </div>
            }
          />
        ) : list.pageItems.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card p-10 text-center">
            <PackageIcon aria-hidden="true" className="size-6 text-muted-foreground" />
            <p className="font-medium text-foreground">No products found</p>
            <p className="text-sm text-muted-foreground">Adjust the search or filters to see products.</p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.pageItems.map((product) => (
              <li
                key={product.id}
                className="flex flex-col overflow-hidden rounded-xl bg-card text-sm text-card-foreground ring-1 ring-foreground/10"
              >
                <div className="flex gap-3 p-3">
                  <Image
                    src={product.imageUrl || getDefaultProductImage(product.productType)}
                    alt={product.name}
                    width={80}
                    height={80}
                    className="size-20 shrink-0 rounded-lg border border-border bg-muted object-cover"
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/products/${product.id}`}
                        className="line-clamp-2 font-medium text-foreground outline-none hover:text-primary focus-visible:underline"
                      >
                        {product.name}
                      </Link>
                      {rowActions(product)}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {product.brand} · {product.categoryName}
                    </p>
                    <p className="text-xs text-muted-foreground">SKU {product.sku}</p>
                  </div>
                </div>
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-border bg-muted/40 px-3 py-2">
                  <div>
                    <p className="font-semibold tabular-nums">
                      {formatCurrency(product.sellingPrice, { fractionDigits: 0 })}
                    </p>
                    <p className="text-xs text-muted-foreground">{product.stockLabel}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <StatusBadge tone={STOCK_TONES[product.stockStatus]}>
                      {STOCK_LABELS[product.stockStatus]}
                    </StatusBadge>
                    <StatusBadge tone={STATUS_TONES[product.status]}>
                      {PRODUCT_STATUS_LABELS[product.status]}
                    </StatusBadge>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        <TablePagination
          page={list.page}
          pageSize={list.pageSize}
          totalItems={list.totalItems}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </div>

      <ConfirmationDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title="Delete product?"
        description={
          deleteTarget
            ? `${deleteTarget.name} will be removed from the catalogue. Products with stock or trade documents cannot be deleted.`
            : undefined
        }
        confirmLabel="Delete product"
        variant="destructive"
        isConfirming={isDeleting}
        onConfirm={confirmDelete}
      />
    </PageContainer>
  )
}
