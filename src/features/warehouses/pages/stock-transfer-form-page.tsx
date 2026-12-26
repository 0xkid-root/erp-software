'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeftIcon, PlusIcon, SaveIcon, SendIcon, Trash2Icon } from 'lucide-react'
import { z } from 'zod'

import { FormSection, InlineAlert } from '@/common/components/data'
import { Field } from '@/common/components/forms'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { Button, buttonVariants } from '@/common/components/ui/button'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { Textarea } from '@/common/components/ui/textarea'
import { useZodForm } from '@/common/hooks/use-zod-form'
import { cn, formatNumber, todayISO } from '@/common/utils'
import { createMockId } from '@/services/mock-store'
import { getStockUnitLabel } from '@/features/inventory/utils/stock-units'
import { useMockDb } from '@/mocks/react'

import { stockTransferService } from '../services/stock-transfer.service'
import type { StockTransferInput } from '../types/warehouse.types'

const transferItemSchema = z.object({
  key: z.string(),
  productId: z.string().min(1, 'Select a product'),
  lotId: z.string().min(1, 'Select a source lot'),
  quantity: z.coerce.number().positive('Quantity must be greater than zero'),
})

const transferFormSchema = z
  .object({
    sourceWarehouseId: z.string().min(1, 'Select the source warehouse'),
    destinationWarehouseId: z.string().min(1, 'Select the destination warehouse'),
    transferDate: z.string().min(1, 'Transfer date is required'),
    notes: z.string().trim(),
    items: z.array(transferItemSchema).min(1, 'Add at least one stock item to transfer'),
  })
  .refine((values) => values.sourceWarehouseId !== values.destinationWarehouseId, {
    message: 'Source and destination warehouses must be different',
    path: ['destinationWarehouseId'],
  })

type TransferFormValues = z.infer<typeof transferFormSchema>

export function StockTransferFormPage() {
  const router = useRouter()
  const warehouses = useMockDb((state) => state.warehouses)
  const lots = useMockDb((state) => state.inventoryLots)
  const products = useMockDb((state) => state.products)

  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const activeWarehouses = useMemo(
    () => warehouses.filter((warehouse) => warehouse.status === 'active'),
    [warehouses],
  )
  const primary = activeWarehouses.find((warehouse) => warehouse.isPrimary) ?? activeWarehouses[0]

  const form = useZodForm<TransferFormValues>(
    {
      sourceWarehouseId: primary?.id ?? '',
      destinationWarehouseId:
        activeWarehouses.find((warehouse) => warehouse.id !== primary?.id)?.id ?? '',
      transferDate: todayISO(),
      notes: '',
      items: [{ key: createMockId('titem'), productId: '', lotId: '', quantity: 1 }],
    },
    transferFormSchema,
  )
  const { values, setField, errors } = form

  const availableProducts = useMemo(
    () => products.filter((product) => product.status !== 'discontinued'),
    [products],
  )

  function updateItem(key: string, patch: Partial<TransferFormValues['items'][number]>) {
    setField(
      'items',
      values.items.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    )
  }

  function addItem() {
    setField('items', [
      ...values.items,
      { key: createMockId('titem'), productId: '', lotId: '', quantity: 1 },
    ])
  }

  function removeItem(key: string) {
    setField(
      'items',
      values.items.filter((item) => item.key !== key),
    )
  }

  const itemsError =
    errors.items ?? Object.entries(errors).find(([key]) => key.startsWith('items.'))?.[1]

  async function save(intent: 'draft' | 'in-transit') {
    setSubmitError(null)
    const data = form.validate()
    if (!data) return

    setIsSaving(true)
    try {
      const input: StockTransferInput = {
        sourceWarehouseId: data.sourceWarehouseId,
        destinationWarehouseId: data.destinationWarehouseId,
        transferDate: data.transferDate,
        notes: data.notes,
        status: intent,
        items: data.items.map((item) => {
          const lot = lots.find((candidate) => candidate.id === item.lotId)
          return {
            id: item.key,
            productId: item.productId,
            lotId: item.lotId,
            quantity: item.quantity,
            shadeCode: lot?.shadeCode ?? null,
            caliberCode: lot?.caliberCode ?? null,
            batchNumber: lot?.batchNumber ?? null,
          }
        }),
      }
      const created = await stockTransferService.create(input)
      router.push(`/stock-transfers/${created.id}`)
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to save stock transfer.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <PageContainer>
      <PageHeader
        title="New stock transfer"
        description="Move stock lots between warehouses. Dispatch deducts from the source lot; receipt merges or creates the matching destination lot."
        actions={
          <Link href="/stock-transfers" className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Cancel
          </Link>
        }
      />

      {submitError ? <InlineAlert tone="error">{submitError}</InlineAlert> : null}

      <form
        onSubmit={(event) => {
          event.preventDefault()
          void save('draft')
        }}
        noValidate
        className="flex flex-col gap-5"
      >
        <FormSection title="Transfer details">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Source warehouse" htmlFor="transfer-source" required error={errors.sourceWarehouseId}>
              <NativeSelect
                id="transfer-source"
                value={values.sourceWarehouseId}
                onChange={(event) => {
                  const sourceId = event.target.value
                  setField('sourceWarehouseId', sourceId)
                  setField(
                    'items',
                    values.items.map((item) => ({ ...item, lotId: '' })),
                  )
                }}
              >
                <option value="">Select source warehouse</option>
                {activeWarehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Destination warehouse" htmlFor="transfer-destination" required error={errors.destinationWarehouseId}>
              <NativeSelect
                id="transfer-destination"
                value={values.destinationWarehouseId}
                onChange={(event) => setField('destinationWarehouseId', event.target.value)}
              >
                <option value="">Select destination warehouse</option>
                {activeWarehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Transfer date" htmlFor="transfer-date" required error={errors.transferDate}>
              <Input
                id="transfer-date"
                type="date"
                value={values.transferDate}
                onChange={(event) => setField('transferDate', event.target.value)}
              />
            </Field>
          </div>
        </FormSection>

        <FormSection
          title="Stock lots to move"
          description="Quantities are in stock base units — PCS for tiles (converted from boxes by the tile's configuration) and the product's selling unit otherwise."
        >
          <div className="flex flex-col gap-3">
            {values.items.map((item, index) => {
              const product = products.find((candidate) => candidate.id === item.productId)
              const sourceLots = lots
                .filter(
                  (lot) =>
                    lot.productId === item.productId &&
                    lot.warehouseId === values.sourceWarehouseId &&
                    lot.quantity > 0,
                )
                .sort((a, b) => (a.shadeCode ?? '').localeCompare(b.shadeCode ?? ''))
              const selectedLot = sourceLots.find((lot) => lot.id === item.lotId)
              return (
                <div
                  key={item.key}
                  className="grid grid-cols-1 gap-3 rounded-lg border border-border p-3 sm:grid-cols-12"
                >
                  <div className="sm:col-span-4">
                    <Field label="Product" htmlFor={`transfer-product-${item.key}`} required>
                      <NativeSelect
                        id={`transfer-product-${item.key}`}
                        aria-label={`Product for item ${index + 1}`}
                        value={item.productId}
                        onChange={(event) =>
                          updateItem(item.key, { productId: event.target.value, lotId: '' })
                        }
                      >
                        <option value="">Select product</option>
                        {availableProducts.map((candidate) => (
                          <option key={candidate.id} value={candidate.id}>
                            {candidate.name} · {candidate.sku}
                          </option>
                        ))}
                      </NativeSelect>
                    </Field>
                  </div>
                  <div className="sm:col-span-4">
                    <Field label="Source lot (shade / caliber / batch)" htmlFor={`transfer-lot-${item.key}`} required>
                      <NativeSelect
                        id={`transfer-lot-${item.key}`}
                        aria-label={`Source lot for item ${index + 1}`}
                        value={item.lotId}
                        disabled={!item.productId || !values.sourceWarehouseId}
                        onChange={(event) => updateItem(item.key, { lotId: event.target.value })}
                      >
                        <option value="">Select lot</option>
                        {sourceLots.map((lot) => (
                          <option key={lot.id} value={lot.id}>
                            {lot.shadeCode ? `Shade ${lot.shadeCode} · Caliber ${lot.caliberCode} · ` : ''}
                            {lot.batchNumber ? `Batch ${lot.batchNumber} · ` : ''}
                            {formatNumber(lot.quantity)} available
                          </option>
                        ))}
                      </NativeSelect>
                    </Field>
                  </div>
                  <div className="sm:col-span-3">
                    <Field
                      label={`Quantity${product ? ` (${getStockUnitLabel(product)})` : ''}`}
                      htmlFor={`transfer-qty-${item.key}`}
                      required
                    >
                      <Input
                        id={`transfer-qty-${item.key}`}
                        aria-label={`Quantity for item ${index + 1}`}
                        type="number"
                        min={0}
                        step="0.01"
                        value={item.quantity}
                        onChange={(event) =>
                          updateItem(item.key, { quantity: Number(event.target.value) })
                        }
                      />
                    </Field>
                  </div>
                  <div className="flex items-end justify-end sm:col-span-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove item ${index + 1}`}
                      disabled={values.items.length === 1}
                      onClick={() => removeItem(item.key)}
                    >
                      <Trash2Icon aria-hidden="true" />
                    </Button>
                  </div>
                  {selectedLot ? (
                    <p className="text-xs text-muted-foreground sm:col-span-12">
                      Available in selected lot: {formatNumber(selectedLot.quantity)}{' '}
                      {product ? getStockUnitLabel(product) : ''}
                      {product?.productType === 'tile'
                        ? ' · Tile lots move as whole lots of one shade and caliber.'
                        : ''}
                    </p>
                  ) : null}
                </div>
              )
            })}

            <div className="flex items-center justify-between gap-2">
              <Button type="button" variant="outline" size="sm" onClick={addItem}>
                <PlusIcon aria-hidden="true" />
                Add another lot
              </Button>
              {itemsError ? (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {itemsError}
                </p>
              ) : null}
            </div>
          </div>
        </FormSection>

        <FormSection title="Notes">
          <Field label="Notes" htmlFor="transfer-notes" error={errors.notes}>
            <Textarea
              id="transfer-notes"
              rows={2}
              value={values.notes}
              onChange={(event) => setField('notes', event.target.value)}
              placeholder="Reason for transfer, vehicle, receiver at destination"
            />
          </Field>
        </FormSection>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Link href="/stock-transfers" className={cn(buttonVariants({ variant: 'outline' }))}>
            Cancel
          </Link>
          <Button type="submit" variant="outline" disabled={isSaving}>
            <SaveIcon aria-hidden="true" />
            {isSaving ? 'Saving…' : 'Save draft'}
          </Button>
          <Button type="button" disabled={isSaving} onClick={() => void save('in-transit')}>
            <SendIcon aria-hidden="true" />
            Save &amp; dispatch
          </Button>
        </div>
      </form>
    </PageContainer>
  )
}
