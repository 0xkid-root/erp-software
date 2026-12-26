'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeftIcon, SaveIcon, SendIcon } from 'lucide-react'
import { z } from 'zod'

import { FormSection, InlineAlert } from '@/common/components/data'
import { Field } from '@/common/components/forms'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { Button, buttonVariants } from '@/common/components/ui/button'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { Textarea } from '@/common/components/ui/textarea'
import { useZodForm } from '@/common/hooks/use-zod-form'
import { addDaysISO, cn, todayISO } from '@/common/utils'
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
  previewSalesOrderNumber,
  salesOrderService,
} from '../services/sales-order.service'
import type { SalesOrderInput } from '../types/sales-order.types'

const salesOrderFormSchema = z
  .object({
    orderNumber: z.string().trim().min(3, 'Sales order number is required'),
    orderDate: z.string().min(1, 'Order date is required'),
    expectedDeliveryDate: z.string().min(1, 'Expected delivery date is required'),
    customerId: z.string().min(1, 'Select a customer'),
    placeOfSupply: z.string().min(1, 'Select the place of supply'),
    invoiceDiscountPercent: z.coerce
      .number()
      .min(0, 'Discount cannot be negative')
      .max(100, 'Discount cannot exceed 100%'),
    notes: z.string().trim(),
    terms: z.string().trim(),
    items: documentLinesSchema,
  })
  .refine((values) => values.expectedDeliveryDate >= values.orderDate, {
    message: 'Expected delivery date cannot be before the order date',
    path: ['expectedDeliveryDate'],
  })

type SalesOrderFormValues = z.infer<typeof salesOrderFormSchema>

export interface SalesOrderFormPageProps {
  salesOrderId?: string
  initialCustomerId?: string
}

export function SalesOrderFormPage({
  salesOrderId,
  initialCustomerId,
}: SalesOrderFormPageProps) {
  const router = useRouter()
  const salesOrders = useMockDb((state) => state.salesOrders)
  const customers = useMockDb((state) => state.customers)
  const products = useMockDb((state) => state.products)
  const settings = useMockDb((state) => state.settings)

  const existing = salesOrderId
    ? salesOrders.find((order) => order.id === salesOrderId)
    : undefined

  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const initialValues = useMemo<SalesOrderFormValues>(() => {
    if (existing) {
      return {
        orderNumber: existing.orderNumber,
        orderDate: existing.orderDate,
        expectedDeliveryDate: existing.expectedDeliveryDate,
        customerId: existing.customerId,
        placeOfSupply: existing.placeOfSupply,
        invoiceDiscountPercent: existing.invoiceDiscountPercent,
        notes: existing.notes,
        terms: existing.terms,
        items: existing.items,
      }
    }
    const today = todayISO()
    const customer = customers.find((item) => item.id === initialCustomerId)
    return {
      orderNumber: previewSalesOrderNumber(today),
      orderDate: today,
      expectedDeliveryDate: addDaysISO(today, 7),
      customerId: customer?.id ?? '',
      placeOfSupply: customer?.state || settings.state,
      invoiceDiscountPercent: 0,
      notes: '',
      terms: 'Balance payment before dispatch.',
      items: [createEmptyLine(settings.tax.defaultGstRate)],
    }
  }, [existing, initialCustomerId, customers, settings])

  const form = useZodForm<SalesOrderFormValues>(initialValues, salesOrderFormSchema)
  const { values, setField, errors } = form

  const activeProducts = useMemo(
    () =>
      products
        .filter((product) => product.status === 'active')
        .sort((a, b) => a.name.localeCompare(b.name)),
    [products],
  )

  const selectedCustomer = customers.find((customer) => customer.id === values.customerId)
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
      const input: SalesOrderInput = {
        orderNumber: data.orderNumber,
        customerId: data.customerId,
        quotationId: existing?.quotationId ?? null,
        quotationNumber: existing?.quotationNumber ?? '',
        orderDate: data.orderDate,
        expectedDeliveryDate: data.expectedDeliveryDate,
        placeOfSupply: data.placeOfSupply,
        items: data.items,
        invoiceDiscountPercent: data.invoiceDiscountPercent,
        notes: data.notes,
        terms: data.terms,
        status: existing ? existing.status : intent === 'confirmed' ? 'confirmed' : 'draft',
      }
      if (existing) {
        await salesOrderService.update(existing.id, input)
        if (intent === 'confirmed' && existing.status === 'draft') {
          await salesOrderService.setStatus(existing.id, 'confirmed')
        }
        router.push(`/sales-orders/${existing.id}`)
      } else {
        const created = await salesOrderService.create(input)
        router.push(`/sales-orders/${created.id}`)
      }
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to save sales order.')
    } finally {
      setIsSaving(false)
    }
  }

  if (salesOrderId && !existing) {
    return (
      <PageContainer>
        <PageHeader
          title="Sales order not found"
          description="The order may have been deleted, or the page was reloaded which restores the mock data."
        />
        <div>
          <Link href="/sales-orders" className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Back to sales orders
          </Link>
        </div>
      </PageContainer>
    )
  }

  if (existing && existing.status !== 'draft' && existing.status !== 'confirmed') {
    return (
      <PageContainer>
        <PageHeader
          title={`${existing.orderNumber} cannot be edited`}
          description="Orders that are processing, delivered or cancelled are locked for audit safety."
        />
        <div>
          <Link href={`/sales-orders/${existing.id}`} className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Back to order
          </Link>
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <PageHeader
        title={existing ? `Edit ${existing.orderNumber}` : 'New sales order'}
        description="Capture confirmed customer orders with products, rates, delivery expectations and advance tracking."
        actions={
          <Link
            href={existing ? `/sales-orders/${existing.id}` : '/sales-orders'}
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
          <FormSection title="Order details" description="Customer, order date and expected delivery.">
            {existing?.quotationNumber ? (
              <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                Converted from quotation {existing.quotationNumber}. Quotation reference stays linked.
              </p>
            ) : null}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Sales order number" htmlFor="so-number" required error={errors.orderNumber}>
                <Input
                  id="so-number"
                  value={values.orderNumber}
                  onChange={(event) => setField('orderNumber', event.target.value)}
                />
              </Field>
              <Field label="Order date" htmlFor="so-date" required error={errors.orderDate}>
                <Input
                  id="so-date"
                  type="date"
                  value={values.orderDate}
                  onChange={(event) => setField('orderDate', event.target.value)}
                />
              </Field>
              <Field label="Expected delivery date" htmlFor="so-delivery" required error={errors.expectedDeliveryDate}>
                <Input
                  id="so-delivery"
                  type="date"
                  value={values.expectedDeliveryDate}
                  onChange={(event) => setField('expectedDeliveryDate', event.target.value)}
                />
              </Field>
              <Field label="Customer" htmlFor="so-customer" required error={errors.customerId} className="sm:col-span-2">
                <NativeSelect
                  id="so-customer"
                  value={values.customerId}
                  onChange={(event) => {
                    const customer = customers.find((item) => item.id === event.target.value)
                    setField('customerId', event.target.value)
                    if (customer?.state) {
                      setField('placeOfSupply', customer.state)
                    }
                  }}
                >
                  <option value="">Select customer</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.businessName || customer.name} · {customer.mobile}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Place of supply" htmlFor="so-place" required error={errors.placeOfSupply}>
                <NativeSelect
                  id="so-place"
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

            {selectedCustomer ? (
              <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground sm:grid-cols-2">
                <div>
                  <p className="font-medium text-foreground">Delivery address</p>
                  <p className="mt-1 leading-relaxed">
                    {selectedCustomer.shippingAddress || selectedCustomer.billingAddress || 'No address saved'}
                  </p>
                </div>
                <div>
                  <p className="font-medium text-foreground">GST &amp; supply</p>
                  <p className="mt-1 leading-relaxed">
                    {selectedCustomer.gstin || 'Unregistered / walk-in customer'}
                    <br />
                    {supplyType === 'intra-state' ? 'Intra-state (CGST + SGST)' : 'Inter-state (IGST)'}
                  </p>
                </div>
              </div>
            ) : null}
          </FormSection>

          <FormSection title="Order items" description="Products, quantities and agreed rates.">
            <LineItemsEditor
              lines={values.items}
              onChange={(items) => setField('items', items)}
              products={activeProducts}
              priceField="sellingPrice"
              defaultGstRate={settings.tax.defaultGstRate}
              error={itemsError}
            />
          </FormSection>

          <FormSection title="Notes & terms">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Notes" htmlFor="so-notes" error={errors.notes}>
                <Textarea
                  id="so-notes"
                  rows={3}
                  value={values.notes}
                  onChange={(event) => setField('notes', event.target.value)}
                  placeholder="Delivery instructions, site contact, advance terms"
                />
              </Field>
              <Field label="Terms" htmlFor="so-terms" error={errors.terms}>
                <Textarea
                  id="so-terms"
                  rows={3}
                  value={values.terms}
                  onChange={(event) => setField('terms', event.target.value)}
                />
              </Field>
            </div>
          </FormSection>
        </div>

        <div className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
          <DocumentTotalsPanel
            title="Order summary"
            totals={totals}
            invoiceDiscountPercent={values.invoiceDiscountPercent}
            onInvoiceDiscountChange={(value) => setField('invoiceDiscountPercent', value)}
          />

          <div className="flex flex-col gap-2">
            <Button type="button" disabled={isSaving} onClick={() => void save('confirmed')}>
              <SendIcon aria-hidden="true" />
              {isSaving ? 'Saving…' : 'Save & confirm order'}
            </Button>
            <Button type="submit" variant="outline" disabled={isSaving}>
              <SaveIcon aria-hidden="true" />
              {existing ? 'Update draft' : 'Save draft'}
            </Button>
            <Link
              href={existing ? `/sales-orders/${existing.id}` : '/sales-orders'}
              className={cn(buttonVariants({ variant: 'ghost' }), 'justify-center')}
            >
              Cancel
            </Link>
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">
            Status flow: Draft → Confirmed → Processing → Partially Delivered → Delivered. Invalid
            transitions are rejected by the sales order service.
          </p>
        </div>
      </form>
    </PageContainer>
  )
}
