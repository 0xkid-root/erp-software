'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeftIcon, PencilIcon, Trash2Icon } from 'lucide-react'

import {
  DetailList,
  FormSection,
  InlineAlert,
  StatusBadge,
  type StatusTone,
} from '@/common/components/data'
import { ConfirmationDialog } from '@/common/components/feedback'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { Button, buttonVariants } from '@/common/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/common/components/ui/card'
import {
  cn,
  formatCurrency,
  formatDate,
  formatNumber,
} from '@/common/utils'
import {
  getTileConversion,
  splitPiecesIntoBoxes,
} from '@/industries/tiles-sanitaryware/tiles'
import {
  SANITARYWARE_PRODUCT_TYPE_LABELS,
} from '@/industries/tiles-sanitaryware/sanitaryware'
import { useMockDb } from '@/mocks/react'

import { productService } from '../services/product.service'
import type { ProductStatus } from '../types/product.types'
import {
  buildProductView,
  getDefaultProductImage,
  PRODUCT_STATUS_LABELS,
  PRODUCT_TYPE_LABELS,
} from '../utils/product-views'

const STATUS_TONES: Record<ProductStatus, StatusTone> = {
  active: 'success',
  inactive: 'neutral',
  discontinued: 'warning',
}

export interface ProductDetailPageProps {
  productId: string
}

export function ProductDetailPage({ productId }: ProductDetailPageProps) {
  const router = useRouter()
  const products = useMockDb((state) => state.products)
  const categories = useMockDb((state) => state.categories)
  const lots = useMockDb((state) => state.inventoryLots)
  const warehouses = useMockDb((state) => state.warehouses)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const product = products.find((item) => item.id === productId)

  const view = useMemo(
    () => (product ? buildProductView(product, categories, lots) : null),
    [product, categories, lots],
  )

  const productLots = useMemo(
    () =>
      lots
        .filter((lot) => lot.productId === productId)
        .map((lot) => ({
          ...lot,
          warehouseName:
            warehouses.find((warehouse) => warehouse.id === lot.warehouseId)?.name ??
            'Unknown warehouse',
        })),
    [lots, productId, warehouses],
  )

  async function handleDelete() {
    setIsDeleting(true)
    setActionError(null)
    try {
      await productService.remove(productId)
      router.push('/products')
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to delete product.')
      setConfirmOpen(false)
    } finally {
      setIsDeleting(false)
    }
  }

  if (!product || !view) {
    return (
      <PageContainer>
        <PageHeader
          title="Product not found"
          description="The product may have been deleted, or the page was reloaded which restores the mock data."
        />
        <div>
          <Link href="/products" className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Back to products
          </Link>
        </div>
      </PageContainer>
    )
  }

  const tileBreakdown =
    product.tileSpec && product.productType === 'tile'
      ? splitPiecesIntoBoxes(view.availableQuantity, getTileConversion(product.tileSpec))
      : null

  const marginPercent =
    product.sellingPrice > 0
      ? ((product.sellingPrice - product.purchasePrice) / product.sellingPrice) * 100
      : 0

  return (
    <PageContainer>
      <div className="flex flex-col gap-3">
        <Link
          href="/products"
          className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-4" />
          All products
        </Link>
        <PageHeader
          title={product.name}
          description={`${product.brand} · ${view.categoryName} · SKU ${product.sku}`}
          actions={
            <>
              <Link
                href={`/products/${product.id}/edit`}
                className={cn(buttonVariants({ variant: 'outline' }))}
              >
                <PencilIcon aria-hidden="true" />
                Edit
              </Link>
              <Button
                type="button"
                variant="destructive"
                onClick={() => setConfirmOpen(true)}
              >
                <Trash2Icon aria-hidden="true" />
                Delete
              </Button>
            </>
          }
        />
      </div>

      {actionError ? <InlineAlert tone="error">{actionError}</InlineAlert> : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="flex flex-col gap-5 lg:col-span-2">
          <FormSection title="Product information" description="Common catalogue details.">
            <div className="flex flex-col gap-5 sm:flex-row">
              <Image
                src={product.imageUrl || getDefaultProductImage(product.productType)}
                alt={product.name}
                width={160}
                height={160}
                className="size-36 shrink-0 self-start rounded-xl border border-border bg-muted object-cover sm:size-40"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone={STATUS_TONES[product.status]}>
                    {PRODUCT_STATUS_LABELS[product.status]}
                  </StatusBadge>
                  <StatusBadge tone="info">{PRODUCT_TYPE_LABELS[product.productType]}</StatusBadge>
                  <StatusBadge tone="neutral">{view.categoryName}</StatusBadge>
                </div>
                <p className="text-sm leading-relaxed text-pretty text-body">
                  {product.description || 'No description added for this product yet.'}
                </p>
                <DetailList
                  className="sm:grid-cols-2 lg:grid-cols-2"
                  items={[
                    { term: 'SKU / product code', value: product.sku },
                    { term: 'Barcode', value: product.barcode || '—' },
                    { term: 'Brand', value: product.brand },
                    { term: 'Selling unit', value: view.stockUnit === 'PCS' && product.productType === 'tile' ? 'BOX' : view.stockUnit },
                    { term: 'HSN code', value: product.hsnCode },
                    { term: 'GST rate', value: `${product.gstRate}%` },
                    { term: 'Added on', value: formatDate(product.createdAt) },
                    { term: 'Last updated', value: formatDate(product.updatedAt) },
                  ]}
                />
              </div>
            </div>
          </FormSection>

          <FormSection title="Pricing & margin" description="Rates are stored per selling unit, excluding GST.">
            <DetailList
              items={[
                { term: 'Selling price', value: formatCurrency(product.sellingPrice) },
                { term: 'Purchase price', value: formatCurrency(product.purchasePrice) },
                { term: 'MRP', value: product.mrp > 0 ? formatCurrency(product.mrp) : '—' },
                {
                  term: 'Gross margin',
                  value: `${marginPercent.toFixed(1)}% · ${formatCurrency(product.sellingPrice - product.purchasePrice)}`,
                },
              ]}
            />
          </FormSection>

          {product.tileSpec && product.productType === 'tile' ? (
            <FormSection
              title="Tile specifications"
              description="Tiles industry extension · box, piece, sqft and sqm conversions come from these values."
            >
              <DetailList
                items={[
                  { term: 'Brand', value: product.tileSpec.brand },
                  { term: 'Design', value: product.tileSpec.design },
                  { term: 'Size', value: product.tileSpec.sizeLabel },
                  { term: 'Finish', value: product.tileSpec.finish },
                  { term: 'Colour', value: product.tileSpec.colour },
                  { term: 'Collection', value: product.tileSpec.collection },
                  {
                    term: 'Dimensions (L × W × T)',
                    value: `${product.tileSpec.lengthMm} × ${product.tileSpec.widthMm} × ${product.tileSpec.thicknessMm} mm`,
                  },
                  { term: 'Pieces per box', value: formatNumber(product.tileSpec.piecesPerBox) },
                  { term: 'Sqft per box', value: formatNumber(product.tileSpec.sqftPerBox) },
                  { term: 'Sqm per box', value: formatNumber(product.tileSpec.sqmPerBox) },
                  { term: 'Shade tracking', value: product.tileSpec.shadeApplicable ? 'Applicable' : 'Not applicable' },
                  { term: 'Caliber tracking', value: product.tileSpec.caliberApplicable ? 'Applicable' : 'Not applicable' },
                ]}
              />
              <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                1 BOX = {product.tileSpec.piecesPerBox} PCS = {product.tileSpec.sqftPerBox} SQFT ={' '}
                {product.tileSpec.sqmPerBox} SQM · 1 PCS ={' '}
                {(product.tileSpec.sqftPerBox / product.tileSpec.piecesPerBox).toFixed(2)} SQFT (
                {(product.tileSpec.sqmPerBox / product.tileSpec.piecesPerBox).toFixed(3)} SQM)
              </p>
            </FormSection>
          ) : null}

          {product.sanitarywareSpec ? (
            <FormSection
              title={
                product.productType === 'bath-fitting'
                  ? 'Bath fitting specifications'
                  : 'Sanitaryware specifications'
              }
              description="Sanitaryware industry extension · model, warranty and serial tracking."
            >
              <DetailList
                items={[
                  {
                    term: 'Product type',
                    value: SANITARYWARE_PRODUCT_TYPE_LABELS[product.sanitarywareSpec.productType],
                  },
                  { term: 'Brand', value: product.sanitarywareSpec.brand },
                  { term: 'Model number', value: product.sanitarywareSpec.modelNumber },
                  { term: 'Size', value: product.sanitarywareSpec.size },
                  { term: 'Colour', value: product.sanitarywareSpec.colour },
                  { term: 'Finish', value: product.sanitarywareSpec.finish },
                  { term: 'Material', value: product.sanitarywareSpec.material },
                  {
                    term: 'Warranty',
                    value:
                      product.sanitarywareSpec.warrantyMonths > 0
                        ? `${product.sanitarywareSpec.warrantyMonths} months`
                        : 'No warranty',
                  },
                  {
                    term: 'Serial tracking',
                    value: product.sanitarywareSpec.serialTracked ? 'Required' : 'Not required',
                  },
                ]}
              />
            </FormSection>
          ) : null}

          <FormSection title="Variants" description="Sizes and finishes available under this product code.">
            {product.variants.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No variants configured. This product is sold as a single variant.
              </p>
            ) : (
              <div className="overflow-hidden rounded-lg border border-border">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
                      <tr>
                        <th scope="col" className="px-3 py-2 font-medium">Variant</th>
                        <th scope="col" className="px-3 py-2 font-medium">Variant SKU</th>
                        <th scope="col" className="px-3 py-2 font-medium">Size</th>
                        <th scope="col" className="px-3 py-2 font-medium">Finish</th>
                        <th scope="col" className="px-3 py-2 text-right font-medium">Price</th>
                      </tr>
                    </thead>
                    <tbody>
                      {product.variants.map((variant) => (
                        <tr key={variant.id} className="border-t border-border">
                          <td className="px-3 py-2 font-medium text-foreground">{variant.name}</td>
                          <td className="px-3 py-2 text-muted-foreground">{variant.sku}</td>
                          <td className="px-3 py-2 text-muted-foreground">{variant.size || '—'}</td>
                          <td className="px-3 py-2 text-muted-foreground">{variant.finish || '—'}</td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {variant.sellingPrice ? formatCurrency(variant.sellingPrice) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </FormSection>
        </div>

        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Stock summary</CardTitle>
              <CardDescription>Live balance across all warehouses.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <p className="text-2xl font-semibold tracking-tight text-foreground">
                  {view.stockLabel}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge
                    tone={
                      view.stockStatus === 'in-stock'
                        ? 'success'
                        : view.stockStatus === 'low'
                          ? 'warning'
                          : 'danger'
                    }
                  >
                    {view.stockStatus === 'in-stock'
                      ? 'In stock'
                      : view.stockStatus === 'low'
                        ? 'Low stock'
                        : 'Out of stock'}
                  </StatusBadge>
                  <span className="text-xs text-muted-foreground">
                    Reorder level {formatNumber(product.reorderLevel)} {view.stockUnit}
                  </span>
                </div>
              </div>

              {tileBreakdown ? (
                <DetailList
                  className="sm:grid-cols-2 lg:grid-cols-2"
                  items={[
                    { term: 'Full boxes', value: formatNumber(tileBreakdown.fullBoxes) },
                    { term: 'Loose pieces', value: formatNumber(tileBreakdown.loosePieces) },
                    { term: 'Total pieces', value: `${formatNumber(tileBreakdown.totalPieces)} PCS` },
                    { term: 'Total area', value: `${formatNumber(tileBreakdown.sqft)} SQFT · ${formatNumber(tileBreakdown.sqm)} SQM` },
                  ]}
                />
              ) : null}

              <div className="flex flex-col gap-2">
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Stock lots
                </p>
                {productLots.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No stock lots recorded for this product yet.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {productLots.map((lot) => (
                      <li
                        key={lot.id}
                        className="flex flex-col gap-1 rounded-lg border border-border px-3 py-2"
                      >
                        <span className="text-sm font-medium text-foreground">
                          {lot.warehouseName}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {lot.shadeCode ? `Shade ${lot.shadeCode}` : 'No shade'} ·{' '}
                          {lot.caliberCode ? `Caliber ${lot.caliberCode}` : 'No caliber'}
                          {lot.batchNumber ? ` · Batch ${lot.batchNumber}` : ''}
                        </span>
                        <span className="text-sm font-medium tabular-nums text-foreground">
                          {product.productType === 'tile' && product.tileSpec
                            ? `${formatNumber(lot.quantity)} PCS · ${formatNumber((lot.quantity / product.tileSpec.piecesPerBox))} BOX`
                            : `${formatNumber(lot.quantity)} ${view.stockUnit}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <Link
                href="/inventory"
                className={cn(buttonVariants({ variant: 'outline' }), 'justify-center')}
              >
                Open inventory
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmationDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete product?"
        description={`${product.name} will be removed from the catalogue. Products with stock or trade documents cannot be deleted.`}
        confirmLabel="Delete product"
        variant="destructive"
        isConfirming={isDeleting}
        onConfirm={handleDelete}
      />
    </PageContainer>
  )
}
