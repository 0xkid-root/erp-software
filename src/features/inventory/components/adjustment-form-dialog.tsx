'use client'

import { useMemo, useState } from 'react'
import { z } from 'zod'

import { InlineAlert } from '@/common/components/data'
import { Field } from '@/common/components/forms'
import { Button } from '@/common/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/common/components/ui/dialog'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { Textarea } from '@/common/components/ui/textarea'
import { UNIT_LABELS } from '@/common/constants'
import { useZodForm } from '@/common/hooks/use-zod-form'
import { formatNumber, todayISO } from '@/common/utils'
import { PRODUCT_UNIT_LABELS } from '@/features/products/utils/product-views'
import type { ProductUnit } from '@/features/products/types/product.types'
import { useMockDb } from '@/mocks/react'

import { inventoryService } from '../services/inventory.service'
import type { StockAdjustmentType } from '../types/inventory.types'
import {
  getAllowedStockUnits,
  getStockUnitLabel,
  getTileStockBreakdown,
} from '../utils/stock-units'

const adjustmentSchema = z.object({
  date: z.string().min(1, 'Adjustment date is required'),
  warehouseId: z.string().min(1, 'Select a warehouse'),
  productId: z.string().min(1, 'Select a product'),
  adjustmentType: z.enum(['increase', 'decrease', 'damage']),
  lotId: z.string(),
  quantity: z.coerce.number().positive('Quantity must be greater than zero'),
  inputUnit: z.enum(['box', 'piece', 'sqft', 'sqm', 'set']),
  shadeCode: z.string().trim(),
  caliberCode: z.string().trim(),
  batchNumber: z.string().trim(),
  reason: z.string().trim().min(2, 'Enter a reason for the adjustment'),
  notes: z.string().trim(),
})

type AdjustmentFormValues = z.infer<typeof adjustmentSchema>

const ADJUSTMENT_TYPE_LABELS: Record<StockAdjustmentType, string> = {
  increase: 'Increase (found stock)',
  decrease: 'Decrease (correction)',
  damage: 'Damaged / written off',
}

export interface AdjustmentFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AdjustmentFormDialog({ open, onOpenChange }: AdjustmentFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New stock adjustment</DialogTitle>
          <DialogDescription>
            Adjustments update the selected lot balance and add a movement entry. Reductions must
            target a specific lot so shades and calibers are never combined.
          </DialogDescription>
        </DialogHeader>
        {open ? <AdjustmentForm onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function AdjustmentForm({ onDone }: { onDone: () => void }) {
  const products = useMockDb((state) => state.products)
  const warehouses = useMockDb((state) => state.warehouses)
  const lots = useMockDb((state) => state.inventoryLots)
  const settings = useMockDb((state) => state.settings)

  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const activeProducts = useMemo(
    () => products.filter((product) => product.status !== 'discontinued').sort((a, b) => a.name.localeCompare(b.name)),
    [products],
  )
  const activeWarehouses = useMemo(
    () => warehouses.filter((warehouse) => warehouse.status === 'active'),
    [warehouses],
  )

  const form = useZodForm<AdjustmentFormValues>(
    {
      date: todayISO(),
      warehouseId: activeWarehouses.find((warehouse) => warehouse.isPrimary)?.id ?? activeWarehouses[0]?.id ?? '',
      productId: '',
      adjustmentType: 'increase',
      lotId: '',
      quantity: 1,
      inputUnit: 'piece',
      shadeCode: '',
      caliberCode: '',
      batchNumber: '',
      reason: '',
      notes: '',
    },
    adjustmentSchema,
  )
  const { values, setField, setFields, errors } = form

  const product = products.find((item) => item.id === values.productId)
  const unitOptions = product ? getAllowedStockUnits(product) : (['piece'] as const)
  const productLots = useMemo(
    () =>
      lots
        .filter(
          (lot) =>
            lot.productId === values.productId && lot.warehouseId === values.warehouseId,
        )
        .sort((a, b) => (a.shadeCode ?? '').localeCompare(b.shadeCode ?? '')),
    [lots, values.productId, values.warehouseId],
  )
  const selectedLot = productLots.find((lot) => lot.id === values.lotId)
  const isIncrease = values.adjustmentType === 'increase'
  const isTile = product?.productType === 'tile'

  function handleProductChange(productId: string) {
    const nextProduct = products.find((item) => item.id === productId)
    const allowed: ProductUnit[] = nextProduct ? getAllowedStockUnits(nextProduct) : ['piece']
    setFields({
      productId,
      lotId: '',
      inputUnit: allowed[0] ?? 'piece',
      shadeCode: '',
      caliberCode: '',
      batchNumber: '',
    })
  }

  function handleLotChange(lotId: string) {
    const lot = productLots.find((item) => item.id === lotId)
    setFields({
      lotId,
      shadeCode: lot?.shadeCode ?? '',
      caliberCode: lot?.caliberCode ?? '',
      batchNumber: lot?.batchNumber ?? '',
    })
  }

  const submit = form.handleSubmit(async (data) => {
    setSubmitError(null)
    setIsSaving(true)
    try {
      await inventoryService.adjustStock({
        date: data.date,
        warehouseId: data.warehouseId,
        productId: data.productId,
        lotId: data.lotId || null,
        adjustmentType: data.adjustmentType,
        quantity: data.quantity,
        inputUnit: data.inputUnit,
        shadeCode: data.shadeCode,
        caliberCode: data.caliberCode,
        batchNumber: data.batchNumber,
        reason: data.reason,
        notes: data.notes,
      })
      onDone()
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to save adjustment.')
    } finally {
      setIsSaving(false)
    }
  })

  return (
    <form onSubmit={submit} noValidate className="flex max-h-[70vh] flex-col gap-4 overflow-y-auto pr-1">
      {submitError ? <InlineAlert tone="error">{submitError}</InlineAlert> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Adjustment date" htmlFor="adjustment-date" required error={errors.date}>
          <Input
            id="adjustment-date"
            type="date"
            value={values.date}
            onChange={(event) => setField('date', event.target.value)}
          />
        </Field>
        <Field label="Warehouse" htmlFor="adjustment-warehouse" required error={errors.warehouseId}>
          <NativeSelect
            id="adjustment-warehouse"
            value={values.warehouseId}
            onChange={(event) => setFields({ warehouseId: event.target.value, lotId: '' })}
          >
            <option value="">Select warehouse</option>
            {activeWarehouses.map((warehouse) => (
              <option key={warehouse.id} value={warehouse.id}>
                {warehouse.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Product" htmlFor="adjustment-product" required error={errors.productId} className="sm:col-span-2">
          <NativeSelect
            id="adjustment-product"
            value={values.productId}
            onChange={(event) => handleProductChange(event.target.value)}
          >
            <option value="">Select product</option>
            {activeProducts.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} · {item.sku}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Adjustment type" htmlFor="adjustment-type" required error={errors.adjustmentType}>
          <NativeSelect
            id="adjustment-type"
            value={values.adjustmentType}
            onChange={(event) => {
              setField('adjustmentType', event.target.value as StockAdjustmentType)
              if (event.target.value === 'increase') {
                setField('lotId', '')
              }
            }}
          >
            {(Object.keys(ADJUSTMENT_TYPE_LABELS) as StockAdjustmentType[]).map((type) => (
              <option key={type} value={type}>
                {ADJUSTMENT_TYPE_LABELS[type]}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field
          label={isIncrease ? 'Add to existing lot (optional)' : 'Stock lot'}
          htmlFor="adjustment-lot"
          required={!isIncrease}
          hint={
            isIncrease
              ? 'Leave empty to create a new lot from the shade, caliber and batch below.'
              : 'Only lots from the selected product and warehouse are listed.'
          }
        >
          <NativeSelect
            id="adjustment-lot"
            value={values.lotId}
            onChange={(event) => handleLotChange(event.target.value)}
            disabled={!values.productId}
          >
            <option value="">{isIncrease ? 'Create new lot' : 'Select lot'}</option>
            {productLots.map((lot) => (
              <option key={lot.id} value={lot.id}>
                {lot.shadeCode ? `Shade ${lot.shadeCode} · Caliber ${lot.caliberCode} · ` : ''}
                {lot.batchNumber ? `Batch ${lot.batchNumber} · ` : ''}
                {formatNumber(lot.quantity)} {product ? getStockUnitLabel(product) : ''}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field
          label={`Quantity (${UNIT_LABELS[values.inputUnit]})`}
          htmlFor="adjustment-quantity"
          required
          error={errors.quantity}
          hint={product?.productType === 'tile' ? 'Converted to pieces using the tile configuration.' : undefined}
        >
          <div className="flex gap-2">
            <Input
              id="adjustment-quantity"
              type="number"
              min={0}
              step="0.01"
              value={values.quantity}
              onChange={(event) => setField('quantity', Number(event.target.value))}
            />
            <NativeSelect
              aria-label="Quantity unit"
              className="w-28"
              value={values.inputUnit}
              onChange={(event) =>
                setField('inputUnit', event.target.value as AdjustmentFormValues['inputUnit'])
              }
            >
              {unitOptions.map((unit) => (
                <option key={unit} value={unit}>
                  {PRODUCT_UNIT_LABELS[unit]}
                </option>
              ))}
            </NativeSelect>
          </div>
        </Field>
        <Field label="Reason" htmlFor="adjustment-reason" required error={errors.reason} className="sm:col-span-2">
          <Input
            id="adjustment-reason"
            value={values.reason}
            onChange={(event) => setField('reason', event.target.value)}
            placeholder="Physical count difference, breakage, sample issued…"
          />
        </Field>

        {isTile && (isIncrease || selectedLot) ? (
          <>
            <Field
              label="Shade code"
              htmlFor="adjustment-shade"
              error={errors.shadeCode}
              hint={selectedLot ? 'Taken from the selected lot.' : 'Required for new tile lots.'}
            >
              <Input
                id="adjustment-shade"
                value={values.shadeCode}
                onChange={(event) => setField('shadeCode', event.target.value)}
                disabled={Boolean(selectedLot)}
                placeholder="SH-101"
              />
            </Field>
            <Field
              label="Caliber code"
              htmlFor="adjustment-caliber"
              error={errors.caliberCode}
              hint={selectedLot ? 'Taken from the selected lot.' : 'Required for new tile lots.'}
            >
              <Input
                id="adjustment-caliber"
                value={values.caliberCode}
                onChange={(event) => setField('caliberCode', event.target.value)}
                disabled={Boolean(selectedLot)}
                placeholder="CAL-02"
              />
            </Field>
            <Field label="Batch / lot number" htmlFor="adjustment-batch" error={errors.batchNumber} className="sm:col-span-2">
              <Input
                id="adjustment-batch"
                value={values.batchNumber}
                onChange={(event) => setField('batchNumber', event.target.value)}
                disabled={Boolean(selectedLot)}
                placeholder="EVT-6060-2411A"
              />
            </Field>
          </>
        ) : null}

        {selectedLot && product ? (
          <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground sm:col-span-2">
            <p className="font-medium text-foreground">Selected lot balance</p>
            <p className="mt-1">
              {formatNumber(selectedLot.quantity)} {getStockUnitLabel(product)}
              {product.productType === 'tile'
                ? (() => {
                    const breakdown = getTileStockBreakdown(product, selectedLot.quantity)
                    return breakdown
                      ? ` · ${breakdown.fullBoxes} BOX + ${breakdown.loosePieces} PCS · ${formatNumber(breakdown.sqft)} SQFT`
                      : ''
                  })()
                : ''}
            </p>
          </div>
        ) : null}

        <Field label="Notes" htmlFor="adjustment-notes" error={errors.notes} className="sm:col-span-2">
          <Textarea
            id="adjustment-notes"
            rows={2}
            value={values.notes}
            onChange={(event) => setField('notes', event.target.value)}
          />
        </Field>
      </div>

      <p className="text-xs text-muted-foreground">
        Default GST rate for invoices: {settings.tax.defaultGstRate}%. Adjustments do not change
        purchase or sale values.
      </p>

      <DialogFooter className="-mx-4 -mb-4">
        <Button type="button" variant="outline" onClick={onDone} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? 'Saving…' : 'Save adjustment'}
        </Button>
      </DialogFooter>
    </form>
  )
}
