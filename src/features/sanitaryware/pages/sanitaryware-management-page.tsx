'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  BathIcon,
  CheckCircle2Icon,
  PackageIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from 'lucide-react'

import {
  FormSection,
  InlineAlert,
  StatCard,
  StatusBadge,
} from '@/common/components/data'
import { ConfirmationDialog } from '@/common/components/feedback'
import { Field } from '@/common/components/forms'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { Button } from '@/common/components/ui/button'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { Textarea } from '@/common/components/ui/textarea'
import { formatCurrency, formatNumber } from '@/common/utils'
import { formatStockQuantity, getAvailableQuantity } from '@/features/inventory/utils/stock-units'
import type { Product } from '@/features/products/types/product.types'
import {
  SANITARYWARE_PRODUCT_TYPE_LABELS,
} from '@/industries/tiles-sanitaryware/sanitaryware'
import { useMockDb } from '@/mocks/react'
import { createMockId } from '@/services/mock-store'

import { bathroomSetService } from '../services/bathroom-set.service'
import type { BathroomSetItem } from '../types/bathroom-set.types'
import {
  buildBathroomSetViews,
  calculateBathroomSetTotals,
  type BathroomSetView,
} from '../utils/bathroom-set-views'

interface BuilderState {
  editingId: string | null
  setName: string
  description: string
  discountPercent: number
  items: BathroomSetItem[]
}

const EMPTY_BUILDER: BuilderState = {
  editingId: null,
  setName: '',
  description: '',
  discountPercent: 0,
  items: [],
}

export function SanitarywareManagementPage() {
  const products = useMockDb((state) => state.products)
  const lots = useMockDb((state) => state.inventoryLots)
  const bathroomSets = useMockDb((state) => state.bathroomSets)

  const [builder, setBuilder] = useState<BuilderState>(EMPTY_BUILDER)
  const [productToAdd, setProductToAdd] = useState('')
  const [builderError, setBuilderError] = useState<string | null>(null)
  const [builderSuccess, setBuilderSuccess] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<BathroomSetView | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const setProducts = useMemo(
    () =>
      products
        .filter(
          (product) =>
            (product.productType === 'sanitaryware' || product.productType === 'bath-fitting') &&
            product.status !== 'discontinued',
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    [products],
  )

  const sets = useMemo(() => buildBathroomSetViews(bathroomSets), [bathroomSets])

  const totals = useMemo(
    () => calculateBathroomSetTotals(builder.items, builder.discountPercent),
    [builder.items, builder.discountPercent],
  )

  const stats = useMemo(
    () => ({
      sanitaryware: products.filter((product) => product.productType === 'sanitaryware').length,
      fittings: products.filter((product) => product.productType === 'bath-fitting').length,
      serialTracked: products.filter((product) => product.sanitarywareSpec?.serialTracked).length,
      sets: sets.length,
    }),
    [products, sets],
  )

  const serialRows = useMemo(
    () =>
      products
        .filter((product) => product.sanitarywareSpec)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [products],
  )

  function addProduct() {
    const product = products.find((item) => item.id === productToAdd)
    if (!product) {
      setBuilderError('Select a product to add to the bathroom set.')
      return
    }
    setBuilderError(null)
    setBuilderSuccess(null)
    setBuilder((current) => {
      const existing = current.items.find((item) => item.productId === product.id)
      if (existing) {
        return {
          ...current,
          items: current.items.map((item) =>
            item.id === existing.id ? { ...item, quantity: item.quantity + 1 } : item,
          ),
        }
      }
      return {
        ...current,
        items: [
          ...current.items,
          {
            id: createMockId('bset_item'),
            productId: product.id,
            productName: product.name,
            sku: product.sku,
            quantity: 1,
            unitPrice: product.sellingPrice,
          },
        ],
      }
    })
    setProductToAdd('')
  }

  function updateItem(id: string, patch: Partial<BathroomSetItem>) {
    setBuilder((current) => ({
      ...current,
      items: current.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }))
  }

  function removeItem(id: string) {
    setBuilder((current) => ({
      ...current,
      items: current.items.filter((item) => item.id !== id),
    }))
  }

  function loadSet(set: BathroomSetView) {
    setBuilder({
      editingId: set.id,
      setName: set.setName,
      description: set.description,
      discountPercent: set.discountPercent,
      items: set.items.map((item) => ({ ...item })),
    })
    setBuilderError(null)
    setBuilderSuccess(null)
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  async function saveSet() {
    setBuilderError(null)
    setBuilderSuccess(null)
    setIsSaving(true)
    try {
      const input = {
        setName: builder.setName,
        description: builder.description,
        discountPercent: builder.discountPercent,
        items: builder.items,
      }
      const saved = builder.editingId
        ? await bathroomSetService.update(builder.editingId, input)
        : await bathroomSetService.create(input)
      setBuilderSuccess(
        `${saved.setName} saved as a reusable bathroom package. This is a frontend prototype stored in mock data.`,
      )
      setBuilder(EMPTY_BUILDER)
    } catch (error) {
      setBuilderError(error instanceof Error ? error.message : 'Unable to save bathroom set.')
    } finally {
      setIsSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      await bathroomSetService.remove(deleteTarget.id)
      if (builder.editingId === deleteTarget.id) {
        setBuilder(EMPTY_BUILDER)
      }
      setDeleteTarget(null)
    } catch (error) {
      setBuilderError(error instanceof Error ? error.message : 'Unable to delete bathroom set.')
      setDeleteTarget(null)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <PageContainer>
      <PageHeader
        title="Sanitaryware Management"
        description="Bathroom product models, warranty and serial tracking, and a bathroom set builder that groups sanitaryware and fittings into packages."
        actions={
          <Link href="/products" className="inline-flex h-8 items-center rounded-lg border border-border bg-background px-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted">
            Product catalogue
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Sanitaryware products" value={formatNumber(stats.sanitaryware)} icon={<BathIcon />} tone="primary" />
        <StatCard label="Bath fittings" value={formatNumber(stats.fittings)} icon={<PackageIcon />} tone="primary" />
        <StatCard label="Serial-tracked products" value={formatNumber(stats.serialTracked)} hint="Serial number required at dispatch" icon={<CheckCircle2Icon />} tone="warning" />
        <StatCard label="Bathroom sets" value={formatNumber(stats.sets)} hint="Saved packages" icon={<BathIcon />} tone="success" />
      </div>

      <FormSection
        title={builder.editingId ? 'Edit bathroom set' : 'Bathroom set builder'}
        description="Group a western toilet, wash basin, basin mixer, shower, health faucet and accessories into one package with its own discount."
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="flex flex-col gap-4 lg:col-span-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Package name" htmlFor="bath-set-name" required>
                <Input
                  id="bath-set-name"
                  value={builder.setName}
                  onChange={(event) =>
                    setBuilder((current) => ({ ...current, setName: event.target.value }))
                  }
                  placeholder="e.g. Premium Master Bathroom Set"
                />
              </Field>
              <Field label="Package discount (%)" htmlFor="bath-set-discount">
                <Input
                  id="bath-set-discount"
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  value={builder.discountPercent}
                  onChange={(event) =>
                    setBuilder((current) => ({
                      ...current,
                      discountPercent: Number(event.target.value),
                    }))
                  }
                />
              </Field>
              <Field label="Description" htmlFor="bath-set-description" className="sm:col-span-2">
                <Textarea
                  id="bath-set-description"
                  rows={2}
                  value={builder.description}
                  onChange={(event) =>
                    setBuilder((current) => ({ ...current, description: event.target.value }))
                  }
                  placeholder="Who the package suits and what is included"
                />
              </Field>
            </div>

            <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/30 p-3">
              <label htmlFor="bath-set-add-product" className="text-sm font-medium text-foreground">
                Add product to package
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <NativeSelect
                  id="bath-set-add-product"
                  value={productToAdd}
                  onChange={(event) => setProductToAdd(event.target.value)}
                >
                  <option value="">Select sanitaryware or fitting</option>
                  {setProducts.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} · {formatCurrency(product.sellingPrice, { fractionDigits: 0 })}
                    </option>
                  ))}
                </NativeSelect>
                <Button type="button" variant="outline" onClick={addProduct}>
                  <PlusIcon aria-hidden="true" />
                  Add
                </Button>
              </div>
            </div>

            {builder.items.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                No products in this package yet. Add products above to price a bathroom package.
              </p>
            ) : (
              <div className="overflow-hidden rounded-lg border border-border">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-sm">
                    <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
                      <tr>
                        <th scope="col" className="px-3 py-2 font-medium">Product</th>
                        <th scope="col" className="px-3 py-2 text-right font-medium">Qty</th>
                        <th scope="col" className="px-3 py-2 text-right font-medium">Unit price (₹)</th>
                        <th scope="col" className="px-3 py-2 text-right font-medium">Line total</th>
                        <th scope="col" className="w-10 px-3 py-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {builder.items.map((item) => (
                        <tr key={item.id} className="border-t border-border">
                          <td className="px-3 py-2">
                            <p className="font-medium text-foreground">{item.productName}</p>
                            <p className="text-xs text-muted-foreground">{item.sku}</p>
                          </td>
                          <td className="px-3 py-2 text-right">
                            <Input
                              aria-label={`Quantity for ${item.productName}`}
                              type="number"
                              min={1}
                              step="1"
                              className="ml-auto w-16 text-right tabular-nums"
                              value={item.quantity}
                              onChange={(event) =>
                                updateItem(item.id, { quantity: Number(event.target.value) })
                              }
                            />
                          </td>
                          <td className="px-3 py-2 text-right">
                            <Input
                              aria-label={`Unit price for ${item.productName}`}
                              type="number"
                              min={0}
                              step="0.01"
                              className="ml-auto w-28 text-right tabular-nums"
                              value={item.unitPrice}
                              onChange={(event) =>
                                updateItem(item.id, { unitPrice: Number(event.target.value) })
                              }
                            />
                          </td>
                          <td className="px-3 py-2 text-right font-medium tabular-nums whitespace-nowrap">
                            {formatCurrency(item.quantity * item.unitPrice)}
                          </td>
                          <td className="px-3 py-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Remove ${item.productName}`}
                              onClick={() => removeItem(item.id)}
                            >
                              <Trash2Icon aria-hidden="true" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 lg:self-start">
            <h2 className="text-sm font-semibold text-foreground">Package pricing</h2>
            <dl className="flex flex-col gap-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Individual product prices</dt>
                <dd className="tabular-nums">{formatCurrency(totals.subtotal)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">
                  Package discount ({formatNumber(builder.discountPercent)}%)
                </dt>
                <dd className="tabular-nums">−{formatCurrency(totals.discountAmount)}</dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-border pt-2 text-base font-semibold">
                <dt>Package price</dt>
                <dd className="tabular-nums">{formatCurrency(totals.total)}</dd>
              </div>
            </dl>
            <p className="text-xs text-muted-foreground">
              {builder.items.length} product line(s) in this package. Prices exclude GST, which is
              applied when the package is billed on an invoice.
            </p>

            {builderError ? <InlineAlert tone="error">{builderError}</InlineAlert> : null}
            {builderSuccess ? <InlineAlert tone="success">{builderSuccess}</InlineAlert> : null}

            <div className="flex flex-col gap-2">
              <Button type="button" onClick={() => void saveSet()} disabled={isSaving}>
                {builder.editingId ? 'Save package changes' : 'Save bathroom set'}
              </Button>
              {builder.editingId ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setBuilder(EMPTY_BUILDER)
                    setBuilderError(null)
                  }}
                >
                  Cancel edit
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </FormSection>

      <div className="flex flex-col gap-3">
        <h2 className="text-base font-semibold text-foreground">Saved bathroom sets</h2>
        {sets.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
            No bathroom sets saved yet. Build a package above and save it for reuse at the counter.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {sets.map((set) => (
              <article
                key={set.id}
                className="flex flex-col gap-3 rounded-xl bg-card p-4 text-sm text-card-foreground ring-1 ring-foreground/10"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <h3 className="font-semibold text-foreground">{set.setName}</h3>
                    <p className="text-xs leading-relaxed text-muted-foreground">{set.description || 'No description'}</p>
                  </div>
                  <StatusBadge tone="info">{formatNumber(set.discountPercent)}% off</StatusBadge>
                </div>
                <ul className="flex flex-col gap-1 text-xs text-muted-foreground">
                  {set.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-3">
                      <span className="truncate">
                        {item.quantity} × {item.productName}
                      </span>
                      <span className="shrink-0 tabular-nums text-foreground">
                        {formatCurrency(item.quantity * item.unitPrice)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap items-end justify-between gap-3 border-t border-border pt-3">
                  <div className="flex flex-col">
                    <span className="text-xs text-muted-foreground line-through">
                      {formatCurrency(set.subtotal)}
                    </span>
                    <span className="text-base font-semibold tabular-nums">
                      {formatCurrency(set.total)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => loadSet(set)}>
                      <PencilIcon aria-hidden="true" />
                      Load in builder
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete ${set.setName}`}
                      onClick={() => setDeleteTarget(set)}
                    >
                      <Trash2Icon aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <FormSection
        title="Sanitaryware serial & warranty register"
        description="Product-level warranty and serial-number requirements from the sanitaryware industry extension."
      >
        <div className="overflow-hidden rounded-lg border border-border">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">Product</th>
                  <th scope="col" className="px-3 py-2 font-medium">Type</th>
                  <th scope="col" className="px-3 py-2 font-medium">Model</th>
                  <th scope="col" className="px-3 py-2 font-medium">Warranty</th>
                  <th scope="col" className="px-3 py-2 font-medium">Serial tracking</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Stock on hand</th>
                </tr>
              </thead>
              <tbody>
                {serialRows.map((product: Product) => {
                  const spec = product.sanitarywareSpec
                  if (!spec) return null
                  const available = getAvailableQuantity(lots, product.id)
                  return (
                    <tr key={product.id} className="border-t border-border">
                      <td className="px-3 py-2">
                        <Link href={`/products/${product.id}`} className="font-medium text-primary outline-none hover:underline">
                          {product.name}
                        </Link>
                        <p className="text-xs text-muted-foreground">{product.brand}</p>
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {SANITARYWARE_PRODUCT_TYPE_LABELS[spec.productType]}
                      </td>
                      <td className="px-3 py-2 font-mono text-xs">{spec.modelNumber}</td>
                      <td className="px-3 py-2">{spec.warrantyMonths} months</td>
                      <td className="px-3 py-2">
                        <StatusBadge tone={spec.serialTracked ? 'warning' : 'neutral'}>
                          {spec.serialTracked ? 'Serial required' : 'Not required'}
                        </StatusBadge>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {formatStockQuantity(product, available)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Serial numbers are recorded on the product specification and shown here for dispatch
          checks. A serial registry at invoice/dispatch time is not implemented in this frontend
          prototype.
        </p>
      </FormSection>

      <ConfirmationDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title="Delete bathroom set?"
        description={
          deleteTarget
            ? `${deleteTarget.setName} will be removed from the mock bathroom packages.`
            : undefined
        }
        confirmLabel="Delete set"
        variant="destructive"
        isConfirming={isDeleting}
        onConfirm={confirmDelete}
      />

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <CheckCircle2Icon aria-hidden="true" className="size-3.5" />
        Bathroom set prices are computed from individual product prices and the package discount,
        and are shown excluding GST.
      </p>
    </PageContainer>
  )
}
