'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeftIcon, CheckCircle2Icon, SaveIcon } from 'lucide-react'
import { z } from 'zod'

import { FormSection, InlineAlert } from '@/common/components/data'
import { Field } from '@/common/components/forms'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { Button, buttonVariants } from '@/common/components/ui/button'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { Textarea } from '@/common/components/ui/textarea'
import { useZodForm } from '@/common/hooks/use-zod-form'
import { cn, todayISO } from '@/common/utils'
import { DocumentTotalsPanel, LineItemsEditor } from '@/features/billing/components'
import { documentLinesSchema } from '@/features/billing/schemas/billing.schemas'
import { createEmptyLine } from '@/features/billing/utils/document-lines'
import {
  calculateDocument,
  resolveSupplyType,
} from '@/features/billing/utils/gst-calculations'
import { STATE_OPTIONS } from '@/common/constants'
import { useMockDb } from '@/mocks/react'

import {
  previewPurchaseNumber,
  purchaseService,
} from '../services/purchase.service'
import type { PurchaseInput } from '../types/purchase.types'

const purchaseFormSchema = z.object({
  purchaseNumber: z.string().trim().min(3, 'Purchase number is required'),
  purchaseDate: z.string().min(1, 'Purchase date is required'),
  supplierId: z.string().min(1, 'Select a supplier'),
  supplierInvoiceNumber: z.string().trim(),
  placeOfSupply: z.string().min(1, 'Select the supplier state'),
  invoiceDiscountPercent: z.coerce
    .number()
    .min(0, 'Discount cannot be negative')
    .max(100, 'Discount cannot exceed 100%'),
  notes: z.string().trim(),
  items: documentLinesSchema,
})

type PurchaseFormValues = z.infer<typeof purchaseFormSchema>

export interface PurchaseFormPageProps {
  purchaseId?: string
  initialSupplierId?: string
}

export function PurchaseFormPage({ purchaseId, initialSupplierId }: PurchaseFormPageProps) {
  const router = useRouter()
  const purchases = useMockDb((state) => state.purchases)
  const suppliers = useMockDb((state) => state.suppliers)
  const products = useMockDb((state) => state.products)
  const settings = useMockDb((state) => state.settings)

  const existing = purchaseId
    ? purchases.find((purchase) => purchase.id === purchaseId)
    : undefined

  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const initialValues = useMemo<PurchaseFormValues>(() => {
    if (existing) {
      return {
        purchaseNumber: existing.purchaseNumber,
        purchaseDate: existing.purchaseDate,
        supplierId: existing.supplierId,
        supplierInvoiceNumber: existing.supplierInvoiceNumber,
        placeOfSupply: existing.placeOfSupply,
        invoiceDiscountPercent: existing.invoiceDiscountPercent,
        notes: existing.notes,
        items: existing.items,
      }
    }
    const today = todayISO()
    const supplier = suppliers.find((item) => item.id === initialSupplierId)
    return {
      purchaseNumber: previewPurchaseNumber(today),
      purchaseDate: today,
      supplierId: supplier?.id ?? '',
      supplierInvoiceNumber: '',
      placeOfSupply: supplier?.state || settings.state,
      invoiceDiscountPercent: 0,
      notes: '',
      items: [createEmptyLine(settings.tax.defaultGstRate)],
    }
  }, [existing, initialSupplierId, suppliers, settings])

  const form = useZodForm<PurchaseFormValues>(initialValues, purchaseFormSchema)
  const { values, setField, errors } = form

  const stockProducts = useMemo(
    () =>
      products
        .filter((product) => product.status !== 'discontinued')
        .sort((a, b) => a.name.localeCompare(b.name)),
    [products],
  )

  const selectedSupplier = suppliers.find((supplier) => supplier.id === values.supplierId)
  const supplyType = resolveSupplyType(settings.state, values.placeOfSupply)
  const totals = useMemo(
    () =>
      calculateDocument(values.items, {
        supplyType,
        invoiceDiscountPercent: values.invoiceDiscountPercent,
      }),
    [values.items, values.invoiceDiscountPercent, supplyType],
  )

  const itemsError =
    errors.items ?? Object.entries(errors).find(([key]) => key.startsWith('items.'))?.[1]

  async function save(intent: 'draft' | 'confirmed') {
    setSubmitError(null)
    const data = form.validate()
    if (!data) return

    setIsSaving(true)
    try {
      const input: PurchaseInput = {
        purchaseNumber: data.purchaseNumber,
        supplierId: data.supplierId,
        purchaseDate: data.purchaseDate,
        supplierInvoiceNumber: data.supplierInvoiceNumber,
        placeOfSupply: data.placeOfSupply,
        items: data.items,
        invoiceDiscountPercent: data.invoiceDiscountPercent,
        notes: data.notes,
        status: intent === 'confirmed' ? 'confirmed' : 'draft',
      }
      if (existing) {
        await purchaseService.update(existing.id, input)
        if (intent === 'confirmed') {
          await purchaseService.confirm(existing.id)
        }
        router.push(`/purchases/${existing.id}`)
      } else {
        const created = await purchaseService.create(input)
        router.push(`/purchases/${created.id}`)
      }
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to save purchase.')
    } finally {
      setIsSaving(false)
    }
  }

  if (purchaseId && !existing) {
    return (
      <PageContainer>
        <PageHeader
          title="Purchase not found"
          description="The purchase may have been deleted, or the page was reloaded which restores the mock data."
        />
        <div>
          <Link href="/purchases" className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Back to purchases
          </Link>
        </div>
      </PageContainer>
    )
  }

  if (existing && existing.status !== 'draft') {
    return (
      <PageContainer>
        <PageHeader
          title={`${existing.purchaseNumber} is locked`}
          description="Confirmed purchases have already updated stock and cannot be edited."
        />
        <div>
          <Link href={`/purchases/${existing.id}`} className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Back to purchase
          </Link>
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <PageHeader
        title={existing ? `Edit draft ${existing.purchaseNumber}` : 'New purchase bill'}
        description="Capture the supplier bill. Confirming the purchase adds its quantities to the primary warehouse stock lots."
        actions={
          <Link
            href={existing ? `/purchases/${existing.id}` : '/purchases'}
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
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
        className="grid grid-cols-1 gap-5 lg:grid-cols-3"
      >
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-2">
          <FormSection title="Purchase details" description="Supplier, bill number and supplier state decide IGST or CGST + SGST.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Purchase number" htmlFor="purchase-number" required error={errors.purchaseNumber}>
                <Input
                  id="purchase-number"
                  value={values.purchaseNumber}
                  onChange={(event) => setField('purchaseNumber', event.target.value)}
                />
              </Field>
              <Field label="Purchase date" htmlFor="purchase-date" required error={errors.purchaseDate}>
                <Input
                  id="purchase-date"
                  type="date"
                  value={values.purchaseDate}
                  onChange={(event) => setField('purchaseDate', event.target.value)}
                />
              </Field>
              <Field label="Supplier invoice number" htmlFor="purchase-supplier-bill" error={errors.supplierInvoiceNumber}>
                <Input
                  id="purchase-supplier-bill"
                  value={values.supplierInvoiceNumber}
                  onChange={(event) => setField('supplierInvoiceNumber', event.target.value)}
                  placeholder="EVC/24-25/1187"
                />
              </Field>
              <Field label="Supplier" htmlFor="purchase-supplier" required error={errors.supplierId} className="sm:col-span-2">
                <NativeSelect
                  id="purchase-supplier"
                  value={values.supplierId}
                  onChange={(event) => {
                    const supplier = suppliers.find((item) => item.id === event.target.value)
                    setField('supplierId', event.target.value)
                    if (supplier?.state) {
                      setField('placeOfSupply', supplier.state)
                    }
                  }}
                >
                  <option value="">Select supplier</option>
                  {suppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.name} · {supplier.city}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Supplier state" htmlFor="purchase-place" required error={errors.placeOfSupply}>
                <NativeSelect
                  id="purchase-place"
                  value={values.placeOfSupply}
                  onChange={(event) => setField('placeOfSupply', event.target.value)}
                >
                  <option value="">Select state</option>
                  {STATE_OPTIONS.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            </div>

            {selectedSupplier ? (
              <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                <span className="font-medium text-foreground">{selectedSupplier.name}</span> · GSTIN{' '}
                <span className="font-mono">{selectedSupplier.gstin}</span> ·{' '}
                {supplyType === 'intra-state'
                  ? 'Intra-state purchase (CGST + SGST input credit)'
                  : 'Inter-state purchase (IGST input credit)'}
              </p>
            ) : null}
          </FormSection>

          <FormSection title="Products received" description="Purchase rates default from each product's purchase price.">
            <LineItemsEditor
              lines={values.items}
              onChange={(items) => setField('items', items)}
              products={stockProducts}
              priceField="purchasePrice"
              defaultGstRate={settings.tax.defaultGstRate}
              error={itemsError}
            />
          </FormSection>

          <FormSection title="Notes">
            <Field label="Notes" htmlFor="purchase-notes" error={errors.notes}>
              <Textarea
                id="purchase-notes"
                rows={2}
                value={values.notes}
                onChange={(event) => setField('notes', event.target.value)}
                placeholder="Transport, lot details, supplier follow-up"
              />
            </Field>
          </FormSection>
        </div>

        <div className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
          <DocumentTotalsPanel
            title="Purchase summary"
            totals={totals}
            invoiceDiscountPercent={values.invoiceDiscountPercent}
            onInvoiceDiscountChange={(value) => setField('invoiceDiscountPercent', value)}
          />

          <div className="flex flex-col gap-2">
            <Button type="button" disabled={isSaving} onClick={() => void save('confirmed')}>
              <CheckCircle2Icon aria-hidden="true" />
              {isSaving ? 'Saving…' : 'Save & confirm · add stock'}
            </Button>
            <Button type="submit" variant="outline" disabled={isSaving}>
              <SaveIcon aria-hidden="true" />
              {existing ? 'Update draft' : 'Save draft'}
            </Button>
            <Link
              href={existing ? `/purchases/${existing.id}` : '/purchases'}
              className={cn(buttonVariants({ variant: 'ghost' }), 'justify-center')}
            >
              Cancel
            </Link>
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">
            Confirming the purchase adds stock into primary warehouse lots as a new batch. Tile lots
            are created with shade and caliber marked UNASSIGNED so they are never merged with
            tagged lots. This is mock inventory only — no backend transaction exists.
          </p>
        </div>
      </form>
    </PageContainer>
  )
}
