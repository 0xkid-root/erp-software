'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeftIcon, FileTextIcon, SaveIcon, SendIcon } from 'lucide-react'
import { z } from 'zod'

import { FormSection, InlineAlert } from '@/common/components/data'
import { Field } from '@/common/components/forms'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { Button, buttonVariants } from '@/common/components/ui/button'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { Textarea } from '@/common/components/ui/textarea'
import { useZodForm } from '@/common/hooks/use-zod-form'
import { addDaysISO, cn, formatCurrency, todayISO } from '@/common/utils'
import { roundTo2 } from '@/common/utils/money'
import { DocumentTotalsPanel, LineItemsEditor } from '@/features/billing/components'
import { documentLinesSchema } from '@/features/billing/schemas/billing.schemas'
import { createEmptyLine } from '@/features/billing/utils/document-lines'
import {
  calculateDocument,
  resolveSupplyType,
} from '@/features/billing/utils/gst-calculations'
import { STATE_OPTIONS } from '@/common/constants'
import { getDefaultPaymentAccountId, PAYMENT_ACCOUNTS } from '@/config/payment-accounts'
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from '@/features/payments/types/payment.types'
import { useMockDb } from '@/mocks/react'

import {
  previewQuotationNumber,
  quotationService,
} from '../services/quotation.service'
import type { QuotationInput } from '../types/quotation.types'

const quotationFormSchema = z
  .object({
    quotationNumber: z.string().trim().min(3, 'Quotation number is required'),
    quotationDate: z.string().min(1, 'Quotation date is required'),
    validUntil: z.string().min(1, 'Validity date is required'),
    customerId: z.string().min(1, 'Select a customer'),
    placeOfSupply: z.string().min(1, 'Select the place of supply'),
    invoiceDiscountPercent: z.coerce
      .number()
      .min(0, 'Discount cannot be negative')
      .max(100, 'Discount cannot exceed 100%'),
    notes: z.string().trim(),
    terms: z.string().trim(),
    items: documentLinesSchema,
    advanceEnabled: z.boolean(),
    advanceAmount: z.coerce.number().min(0, 'Advance cannot be negative'),
    advanceDate: z.string(),
    advanceMethod: z.enum(['cash', 'upi', 'bank-transfer', 'cheque', 'card', 'other']),
    advanceAccountId: z.string(),
    advanceReference: z.string().trim(),
    advanceNotes: z.string().trim(),
  })
  .refine((values) => values.validUntil >= values.quotationDate, {
    message: 'Valid until date cannot be before the quotation date',
    path: ['validUntil'],
  })
  .superRefine((values, ctx) => {
    if (!values.advanceEnabled) return
    if (!Number.isFinite(values.advanceAmount) || values.advanceAmount <= 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['advanceAmount'], message: 'Enter an advance amount greater than zero, or turn the advance toggle off.' })
    }
    if (!values.advanceDate) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['advanceDate'], message: 'Payment date is required.' })
    }
  })

type QuotationFormValues = z.infer<typeof quotationFormSchema>

export interface QuotationFormPageProps {
  quotationId?: string
  initialCustomerId?: string
}

export function QuotationFormPage({
  quotationId,
  initialCustomerId,
}: QuotationFormPageProps) {
  const router = useRouter()
  const quotations = useMockDb((state) => state.quotations)
  const customers = useMockDb((state) => state.customers)
  const products = useMockDb((state) => state.products)
  const settings = useMockDb((state) => state.settings)

  const existing = quotationId
    ? quotations.find((quotation) => quotation.id === quotationId)
    : undefined

  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const initialValues = useMemo<QuotationFormValues>(() => {
    if (existing) {
      const adv = existing.advance
      return {
        quotationNumber: existing.quotationNumber,
        quotationDate: existing.quotationDate,
        validUntil: existing.validUntil,
        customerId: existing.customerId,
        placeOfSupply: existing.placeOfSupply,
        invoiceDiscountPercent: existing.invoiceDiscountPercent,
        notes: existing.notes,
        terms: existing.terms,
        items: existing.items,
        advanceEnabled: Boolean(adv && adv.amount > 0),
        advanceAmount: adv?.amount ?? 0,
        advanceDate: adv?.date ?? existing.quotationDate,
        advanceMethod: adv?.method ?? 'cash',
        advanceAccountId: adv?.accountId ?? getDefaultPaymentAccountId('cash'),
        advanceReference: adv?.transactionReference ?? '',
        advanceNotes: adv?.notes ?? '',
      }
    }
    const today = todayISO()
    const customer = customers.find((item) => item.id === initialCustomerId)
    return {
      quotationNumber: previewQuotationNumber(today),
      quotationDate: today,
      validUntil: addDaysISO(today, 15),
      customerId: customer?.id ?? '',
      placeOfSupply: customer?.state || settings.state,
      invoiceDiscountPercent: 0,
      notes: '',
      terms: settings.quotationTerms,
      items: [createEmptyLine(settings.tax.defaultGstRate)],
      advanceEnabled: false,
      advanceAmount: 0,
      advanceDate: today,
      advanceMethod: 'cash' as PaymentMethod,
      advanceAccountId: getDefaultPaymentAccountId('cash'),
      advanceReference: '',
      advanceNotes: '',
    }
  }, [existing, initialCustomerId, customers, settings])

  const form = useZodForm<QuotationFormValues>(initialValues, quotationFormSchema)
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

  const advanceAmountValue = Number(values.advanceAmount) || 0
  const effectiveAdvance = values.advanceEnabled ? advanceAmountValue : 0
  const remainingEstimate = Math.max(0, roundTo2(totals.grandTotal - effectiveAdvance))
  const advanceExceedsTotal = values.advanceEnabled && advanceAmountValue > totals.grandTotal + 0.001
  const hasRecordedAdvance = Boolean(existing?.advance?.paymentId)

  async function save(intent: 'draft' | 'sent') {
    setSubmitError(null)
    const data = form.validate()
    if (!data) return

    const totalsNow = calculateDocument(data.items, {
      supplyType: resolveSupplyType(settings.state, data.placeOfSupply),
      invoiceDiscountPercent: data.invoiceDiscountPercent,
    })
    const advanceAmount = data.advanceEnabled ? Number(data.advanceAmount) || 0 : 0
    if (advanceAmount < 0) {
      setSubmitError('Advance amount cannot be negative.')
      return
    }
    if (advanceAmount > totalsNow.grandTotal + 0.001) {
      setSubmitError(`Advance amount cannot exceed the quotation total of ${formatCurrency(totalsNow.grandTotal)}.`)
      return
    }
    if (hasRecordedAdvance && advanceAmount <= 0) {
      setSubmitError('A recorded advance cannot be removed silently. Refund or reassign it through an explicit controlled process.')
      return
    }

    setIsSaving(true)
    try {
      const input: QuotationInput = {
        quotationNumber: data.quotationNumber,
        quotationDate: data.quotationDate,
        validUntil: data.validUntil,
        customerId: data.customerId,
        placeOfSupply: data.placeOfSupply,
        invoiceDiscountPercent: data.invoiceDiscountPercent,
        notes: data.notes,
        terms: data.terms,
        items: data.items,
        status: existing ? existing.status : intent === 'sent' ? 'sent' : 'draft',
        advance: advanceAmount > 0 ? {
          amount: advanceAmount,
          date: data.advanceDate || data.quotationDate,
          method: data.advanceMethod,
          accountId: data.advanceAccountId || getDefaultPaymentAccountId(data.advanceMethod),
          transactionReference: data.advanceReference,
          notes: data.advanceNotes,
          paymentId: existing?.advance?.paymentId,
        } : undefined,
      }
      if (existing) {
        await quotationService.update(existing.id, input)
        if (intent === 'sent' && existing.status === 'draft') {
          await quotationService.setStatus(existing.id, 'sent')
        }
        router.push(`/quotations/${existing.id}`)
      } else {
        const created = await quotationService.create(input)
        router.push(`/quotations/${created.id}`)
      }
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to save quotation.')
    } finally {
      setIsSaving(false)
    }
  }

  if (quotationId && !existing) {
    return (
      <PageContainer>
        <PageHeader
          title="Quotation not found"
          description="The quotation may have been deleted, or the page was reloaded which restores the mock data."
        />
        <div>
          <Link href="/quotations" className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Back to quotations
          </Link>
        </div>
      </PageContainer>
    )
  }

  if (existing && existing.status !== 'draft' && existing.status !== 'sent') {
    return (
      <PageContainer>
        <PageHeader
          title={`${existing.quotationNumber} cannot be edited`}
          description="Converted, accepted, rejected and expired quotations are locked. Create a new quotation instead."
        />
        <div>
          <Link href={`/quotations/${existing.id}`} className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Back to quotation
          </Link>
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <PageHeader
        title={existing ? `Edit ${existing.quotationNumber}` : 'New quotation'}
        description="Build a multi-product price estimate with item discounts, GST and validity dates."
        actions={
          <Link
            href={existing ? `/quotations/${existing.id}` : '/quotations'}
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
          <FormSection title="Quotation details" description="Customer and validity for this price estimate.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Quotation number" htmlFor="quotation-number" required error={errors.quotationNumber}>
                <Input
                  id="quotation-number"
                  value={values.quotationNumber}
                  onChange={(event) => setField('quotationNumber', event.target.value)}
                />
              </Field>
              <Field label="Quotation date" htmlFor="quotation-date" required error={errors.quotationDate}>
                <Input
                  id="quotation-date"
                  type="date"
                  value={values.quotationDate}
                  onChange={(event) => setField('quotationDate', event.target.value)}
                />
              </Field>
              <Field label="Valid until" htmlFor="quotation-valid-until" required error={errors.validUntil}>
                <Input
                  id="quotation-valid-until"
                  type="date"
                  value={values.validUntil}
                  onChange={(event) => setField('validUntil', event.target.value)}
                />
              </Field>
              <Field label="Customer" htmlFor="quotation-customer" required error={errors.customerId} className="sm:col-span-2">
                <NativeSelect
                  id="quotation-customer"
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
              <Field label="Place of supply" htmlFor="quotation-place" required error={errors.placeOfSupply}>
                <NativeSelect
                  id="quotation-place"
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
                  <p className="font-medium text-foreground">Customer details</p>
                  <p className="mt-1 leading-relaxed">
                    {selectedCustomer.businessName || selectedCustomer.name}
                    <br />
                    {selectedCustomer.billingAddress || 'No billing address saved'}
                  </p>
                </div>
                <div>
                  <p className="font-medium text-foreground">GST &amp; supply</p>
                  <p className="mt-1 leading-relaxed">
                    {selectedCustomer.gstin || 'Unregistered / walk-in customer'}
                    <br />
                    {supplyType === 'intra-state'
                      ? 'Intra-state quote — CGST + SGST apply'
                      : 'Inter-state quote — IGST applies'}
                  </p>
                </div>
              </div>
            ) : null}
          </FormSection>

          <FormSection title="Products" description="Quotations support multiple products with per-line discounts.">
            <LineItemsEditor
              lines={values.items}
              onChange={(items) => setField('items', items)}
              products={activeProducts}
              priceField="sellingPrice"
              defaultGstRate={settings.tax.defaultGstRate}
              error={itemsError}
            />
          </FormSection>

          <FormSection title="Payment & advance details" description="Record an optional advance received against this quotation. The advance is saved to the shared payment ledger and will be allocated to the invoice on conversion.">
            <div className="flex flex-col gap-4">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <input
                  type="checkbox"
                  className="size-4 rounded border-border"
                  checked={values.advanceEnabled}
                  onChange={(event) => {
                    const checked = event.target.checked
                    setField('advanceEnabled', checked)
                    if (checked && (!values.advanceDate || values.advanceDate === '')) {
                      setField('advanceDate', values.quotationDate || todayISO())
                    }
                    if (checked && !values.advanceAccountId) {
                      setField('advanceAccountId', getDefaultPaymentAccountId(values.advanceMethod))
                    }
                    if (!checked && !hasRecordedAdvance) {
                      setField('advanceAmount', 0)
                    }
                  }}
                  disabled={hasRecordedAdvance}
                />
                Advance received
              </label>

              {hasRecordedAdvance ? (
                <InlineAlert tone="info">
                  A quotation advance is already recorded in the payment ledger. You can update its details here, but it cannot be removed silently. It will be allocated to the invoice on conversion.
                </InlineAlert>
              ) : null}

              {values.advanceEnabled ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Field label="Advance amount" htmlFor="quotation-advance-amount" required error={errors.advanceAmount || (advanceExceedsTotal ? `Cannot exceed quotation total (${formatCurrency(totals.grandTotal)})` : undefined)}>
                    <Input
                      id="quotation-advance-amount"
                      type="number"
                      min={0}
                      step="0.01"
                      value={values.advanceAmount}
                      onChange={(event) => setField('advanceAmount', Number(event.target.value))}
                    />
                  </Field>
                  <Field label="Payment date" htmlFor="quotation-advance-date" required error={errors.advanceDate}>
                    <Input
                      id="quotation-advance-date"
                      type="date"
                      value={values.advanceDate}
                      onChange={(event) => setField('advanceDate', event.target.value)}
                    />
                  </Field>
                  <Field label="Payment method" htmlFor="quotation-advance-method" required error={errors.advanceMethod}>
                    <NativeSelect
                      id="quotation-advance-method"
                      value={values.advanceMethod}
                      onChange={(event) => {
                        const method = event.target.value as PaymentMethod
                        setField('advanceMethod', method)
                        setField('advanceAccountId', getDefaultPaymentAccountId(method))
                      }}
                    >
                      {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((method) => (
                        <option key={method} value={method}>{PAYMENT_METHOD_LABELS[method]}</option>
                      ))}
                    </NativeSelect>
                  </Field>
                  <Field label="Payment account" htmlFor="quotation-advance-account" error={errors.advanceAccountId}>
                    <NativeSelect
                      id="quotation-advance-account"
                      value={values.advanceAccountId}
                      onChange={(event) => setField('advanceAccountId', event.target.value)}
                    >
                      {PAYMENT_ACCOUNTS.map((account) => (
                        <option key={account.id} value={account.id}>{account.name}</option>
                      ))}
                    </NativeSelect>
                  </Field>
                  <Field label="Transaction / reference" htmlFor="quotation-advance-ref" error={errors.advanceReference}>
                    <Input
                      id="quotation-advance-ref"
                      value={values.advanceReference}
                      onChange={(event) => setField('advanceReference', event.target.value)}
                      placeholder="UPI / cheque / UTR"
                    />
                  </Field>
                  <Field label="Payment notes" htmlFor="quotation-advance-notes" error={errors.advanceNotes} className="sm:col-span-2 lg:col-span-3">
                    <Textarea
                      id="quotation-advance-notes"
                      rows={2}
                      value={values.advanceNotes}
                      onChange={(event) => setField('advanceNotes', event.target.value)}
                      placeholder="Advance received against quotation"
                    />
                  </Field>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">No advance recorded. Turn this on only when the customer has actually paid an advance.</p>
              )}
            </div>
          </FormSection>

          <FormSection title="Notes & terms" description="Shown on the quotation preview shared with the customer.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Notes" htmlFor="quotation-notes" error={errors.notes}>
                <Textarea
                  id="quotation-notes"
                  rows={3}
                  value={values.notes}
                  onChange={(event) => setField('notes', event.target.value)}
                  placeholder="Site conditions, shade availability, delivery note"
                />
              </Field>
              <Field label="Terms & conditions" htmlFor="quotation-terms" error={errors.terms}>
                <Textarea
                  id="quotation-terms"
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
            title="Quotation summary"
            totals={totals}
            invoiceDiscountPercent={values.invoiceDiscountPercent}
            onInvoiceDiscountChange={(value) => setField('invoiceDiscountPercent', value)}
            footer={
              <div className="flex flex-col gap-2 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Advance received</span>
                  <span className="font-medium tabular-nums text-foreground">{formatCurrency(effectiveAdvance)}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Remaining estimated balance</span>
                  <span className={cn('font-semibold tabular-nums', remainingEstimate > 0 ? 'text-amber-600' : 'text-emerald-600')}>
                    {formatCurrency(remainingEstimate)}
                  </span>
                </div>
              </div>
            }
          />

          <div className="flex flex-col gap-2">
            <Button type="button" disabled={isSaving} onClick={() => void save('sent')}>
              <SendIcon aria-hidden="true" />
              {isSaving ? 'Saving…' : 'Save & mark sent'}
            </Button>
            <Button type="submit" variant="outline" disabled={isSaving}>
              <SaveIcon aria-hidden="true" />
              {existing ? 'Update draft' : 'Save draft'}
            </Button>
            <Link
              href={existing ? `/quotations/${existing.id}` : '/quotations'}
              className={cn(buttonVariants({ variant: 'ghost' }), 'justify-center')}
            >
              Cancel
            </Link>
          </div>

          <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
            <FileTextIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            A converted quotation becomes a confirmed sales order, which can then be delivered and invoiced.
          </p>
        </div>
      </form>
    </PageContainer>
  )
}
