'use client'

import { useMemo, useRef, useState } from 'react'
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
import { cn, addDaysISO, formatCurrency, todayISO } from '@/common/utils'
import { sumMoney } from '@/common/utils/money'
import { STATE_OPTIONS } from '@/common/constants'
import type { StagedInvoicePayment } from '@/features/payments/types/payment.types'
import {
  calculatePaymentSettlement,
  createPaymentEntry,
  createPaymentKey,
  createStagedPayment,
  getPaymentExcess,
  hasPendingPaymentEntry,
  validatePaymentEntry,
  type PaymentEntryErrors,
  type PaymentEntryValues,
} from '@/features/payments/utils/payment-settlement'
import { useMockDb } from '@/mocks/react'

import { DocumentTotalsPanel } from '../components/document-totals-panel'
import { LineItemsEditor } from '../components/line-items-editor'
import { PaymentSettlementSection } from '../components/payment-settlement-section'
import { documentLinesSchema } from '../schemas/billing.schemas'
import { postInvoicePayments } from '../services/invoice-issuance.service'
import {
  invoiceService,
  previewInvoiceNumber,
} from '../services/invoice.service'
import type { InvoiceInput } from '../types/billing.types'
import { createEmptyLine } from '../utils/document-lines'
import {
  calculateDocument,
  resolveSupplyType,
} from '../utils/gst-calculations'

const invoiceFormSchema = z
  .object({
    invoiceNumber: z.string().trim().min(3, 'Invoice number is required'),
    invoiceDate: z.string().min(1, 'Invoice date is required'),
    dueDate: z.string().min(1, 'Due date is required'),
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
  .refine((values) => values.dueDate >= values.invoiceDate, {
    message: 'Due date cannot be before the invoice date',
    path: ['dueDate'],
  })

type InvoiceFormValues = z.infer<typeof invoiceFormSchema>

type IssuanceStage = 'issuing' | 'posting' | 'failed-issue' | 'failed-payment'

interface IssuanceState {
  invoiceId: string
  customerId: string
  payments: StagedInvoicePayment[]
  stage: IssuanceStage
  error?: string
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

export interface InvoiceFormPageProps {
  invoiceId?: string
  initialCustomerId?: string
}

export function InvoiceFormPage({ invoiceId, initialCustomerId }: InvoiceFormPageProps) {
  const router = useRouter()
  const invoices = useMockDb((state) => state.invoices)
  const customers = useMockDb((state) => state.customers)
  const products = useMockDb((state) => state.products)
  const settings = useMockDb((state) => state.settings)

  const existing = invoiceId ? invoices.find((invoice) => invoice.id === invoiceId) : undefined

  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [stagedPayments, setStagedPayments] = useState<StagedInvoicePayment[]>([])
  const [entry, setEntry] = useState<PaymentEntryValues>(() => createPaymentEntry())
  const [entryKey, setEntryKey] = useState<string>(createPaymentKey)
  const [entryErrors, setEntryErrors] = useState<PaymentEntryErrors>({})
  const [issuance, setIssuance] = useState<IssuanceState | null>(null)
  const savingRef = useRef(false)

  const initialValues = useMemo<InvoiceFormValues>(() => {
    if (existing) {
      return {
        invoiceNumber: existing.invoiceNumber,
        invoiceDate: existing.invoiceDate,
        dueDate: existing.dueDate,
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
      invoiceNumber: previewInvoiceNumber(today),
      invoiceDate: today,
      dueDate: addDaysISO(today, 15),
      customerId: customer?.id ?? '',
      placeOfSupply: customer?.state || settings.state,
      invoiceDiscountPercent: 0,
      notes: '',
      terms: settings.invoiceTerms,
      items: [createEmptyLine(settings.tax.defaultGstRate)],
    }
  }, [existing, initialCustomerId, customers, settings])

  const form = useZodForm<InvoiceFormValues>(initialValues, invoiceFormSchema)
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

  function handleEntryChange(patch: Partial<PaymentEntryValues>) {
    setEntry((previous) => ({ ...previous, ...patch }))
    setEntryErrors((previous) => {
      const keys = Object.keys(patch) as (keyof PaymentEntryValues)[]
      if (keys.every((key) => !previous[key])) return previous
      const next = { ...previous }
      for (const key of keys) {
        delete next[key]
      }
      return next
    })
  }

  function resetPaymentEntry() {
    setEntry((current) => ({
      ...createPaymentEntry(current.method),
      accountId: current.accountId,
    }))
    setEntryKey(createPaymentKey())
    setEntryErrors({})
  }

  function handleAddPayment() {
    if (isSaving) return

    const stagedReceived = sumMoney(stagedPayments.map((payment) => payment.amount))
    const stagedSettlement = calculatePaymentSettlement(totals.grandTotal, stagedReceived)
    const nextErrors = validatePaymentEntry(entry, stagedSettlement)
    if (Object.keys(nextErrors).length > 0) {
      setEntryErrors(nextErrors)
      return
    }

    const payment = createStagedPayment(entry, entryKey)
    setStagedPayments((current) =>
      current.some((item) => item.id === payment.id) ? current : [...current, payment],
    )
    resetPaymentEntry()
  }

  async function save(intent: 'draft' | 'issued') {
    if (savingRef.current) return
    setSubmitError(null)
    const data = form.validate()
    if (!data) return

    const stagedReceived = sumMoney(stagedPayments.map((payment) => payment.amount))
    const stagedSettlement = calculatePaymentSettlement(totals.grandTotal, stagedReceived)
    const hasPendingEntry = hasPendingPaymentEntry(entry)
    let pendingPayment: StagedInvoicePayment | null = null

    if (hasPendingEntry) {
      const nextErrors = validatePaymentEntry(entry, stagedSettlement)
      if (Object.keys(nextErrors).length > 0) {
        setEntryErrors(nextErrors)
        setSubmitError('Fix the initial payment details before saving the invoice.')
        return
      }
      if (intent === 'draft') {
        setSubmitError(
          'Payments can only be recorded once the invoice is issued. Use “Save & issue invoice” to save this payment, or clear the payment amount to keep a draft.',
        )
        return
      }
      pendingPayment = createStagedPayment(entry, entryKey)
    } else if (intent === 'draft' && stagedPayments.length > 0) {
      setSubmitError(
        'Payments can only be recorded once the invoice is issued. Use “Save & issue invoice” to post them, or remove the staged payments to keep a draft.',
      )
      return
    }

    const paymentsToPost = pendingPayment ? [...stagedPayments, pendingPayment] : [...stagedPayments]

    if (intent === 'issued' && paymentsToPost.length > 0) {
      const received = sumMoney(paymentsToPost.map((payment) => payment.amount))
      const excess = getPaymentExcess(totals.grandTotal, received)
      if (excess > 0) {
        setSubmitError(
          `Payments total ${formatCurrency(received)} exceeds the invoice total of ${formatCurrency(totals.grandTotal)} by ${formatCurrency(excess)}. Remove a payment or adjust the invoice lines before issuing.`,
        )
        return
      }
    }

    setIsSaving(true)
    savingRef.current = true
    try {
      const input: InvoiceInput = {
        invoiceNumber: data.invoiceNumber,
        invoiceDate: data.invoiceDate,
        dueDate: data.dueDate,
        customerId: data.customerId,
        placeOfSupply: data.placeOfSupply,
        invoiceDiscountPercent: data.invoiceDiscountPercent,
        notes: data.notes,
        terms: data.terms,
        items: data.items,
        status: 'draft',
      }
      const saved = existing
        ? await invoiceService.update(existing.id, input)
        : await invoiceService.create(input)

      if (intent === 'issued') {
        if (pendingPayment) {
          setStagedPayments((current) =>
            current.some((item) => item.id === pendingPayment.id)
              ? current
              : [...current, pendingPayment],
          )
          resetPaymentEntry()
        }

        // Show a progress view while the invoice is locked and payments post,
        // so the form never flips to the "issued invoice is locked" screen.
        const base: IssuanceState = {
          invoiceId: saved.id,
          customerId: data.customerId,
          payments: paymentsToPost,
          stage: 'issuing',
        }
        setIssuance(base)

        try {
          await invoiceService.setStatus(saved.id, 'issued')
        } catch (issueError) {
          setIssuance({
            ...base,
            stage: 'failed-issue',
            error: `The invoice was saved as a draft, but it could not be issued: ${getErrorMessage(issueError, 'Invoice status update failed.')} Retry to issue it${paymentsToPost.length > 0 ? ' and post the recorded payments' : ''}.`,
          })
          return
        }

        if (paymentsToPost.length > 0) {
          setIssuance({ ...base, stage: 'posting' })
          try {
            await postInvoicePayments({
              invoiceId: saved.id,
              customerId: data.customerId,
              payments: paymentsToPost,
            })
          } catch (paymentError) {
            setIssuance({
              ...base,
              stage: 'failed-payment',
              error: `The invoice was issued, but a payment could not be recorded: ${getErrorMessage(paymentError, 'Payment could not be recorded.')} Retry to post it — receipts already posted are not duplicated.`,
            })
            return
          }
        }
      }
      router.push(`/invoices/${saved.id}`)
    } catch (error) {
      setIssuance(null)
      setSubmitError(getErrorMessage(error, 'Unable to save invoice.'))
    } finally {
      savingRef.current = false
      setIsSaving(false)
    }
  }

  async function retryIssuance() {
    if (!issuance || savingRef.current) return
    const { invoiceId: retryInvoiceId, customerId, payments } = issuance
    const base: IssuanceState = {
      invoiceId: retryInvoiceId,
      customerId,
      payments,
      stage: 'issuing',
    }
    let stage: 'issuing' | 'posting' = issuance.stage === 'failed-issue' ? 'issuing' : 'posting'
    savingRef.current = true
    setIsSaving(true)
    setSubmitError(null)
    try {
      if (stage === 'issuing') {
        setIssuance({ ...base, stage: 'issuing' })
        await invoiceService.setStatus(retryInvoiceId, 'issued')
        stage = 'posting'
        setIssuance({ ...base, stage: 'posting' })
      }
      if (payments.length > 0) {
        await postInvoicePayments({ invoiceId: retryInvoiceId, customerId, payments })
      }
      router.push(`/invoices/${retryInvoiceId}`)
    } catch (error) {
      setIssuance({
        ...base,
        stage: stage === 'issuing' ? 'failed-issue' : 'failed-payment',
        error:
          stage === 'issuing'
            ? `The invoice is still a draft and could not be issued: ${getErrorMessage(error, 'Invoice status update failed.')} Retry to issue it${payments.length > 0 ? ' and post the recorded payments' : ''}.`
            : `The invoice was issued, but a payment could not be recorded: ${getErrorMessage(error, 'Payment could not be recorded.')} Retry to post it — receipts already posted are not duplicated.`,
      })
    } finally {
      savingRef.current = false
      setIsSaving(false)
    }
  }

  if (invoiceId && !existing) {
    return (
      <PageContainer>
        <PageHeader
          title="Invoice not found"
          description="The invoice may have been deleted, or the page was reloaded which restores the mock data."
        />
        <div>
          <Link href="/invoices" className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Back to invoices
          </Link>
        </div>
      </PageContainer>
    )
  }

  if (issuance) {
    const failed = issuance.stage === 'failed-issue' || issuance.stage === 'failed-payment'
    const title =
      issuance.stage === 'issuing'
        ? 'Issuing invoice…'
        : issuance.stage === 'posting'
          ? 'Posting payments…'
          : issuance.stage === 'failed-issue'
            ? 'Invoice saved as draft'
            : 'Payment not recorded'
    const description =
      issuance.error ??
      (issuance.stage === 'posting'
        ? 'Recording the entered payments in the shared payment ledger.'
        : 'Locking the invoice and preparing its payment ledger entries.')

    return (
      <PageContainer>
        <PageHeader title={title} description={description} />
        {failed ? (
          <>
            <InlineAlert tone="error">{issuance.error}</InlineAlert>
            <div className="flex flex-wrap gap-2">
              <Button type="button" disabled={isSaving} onClick={() => void retryIssuance()}>
                {isSaving
                  ? 'Retrying…'
                  : issuance.stage === 'failed-issue'
                    ? 'Retry issuing invoice'
                    : 'Retry payment'}
              </Button>
              <Link
                href={`/invoices/${issuance.invoiceId}`}
                className={cn(buttonVariants({ variant: 'outline' }))}
              >
                <ArrowLeftIcon aria-hidden="true" />
                {issuance.stage === 'failed-issue' ? 'Open draft invoice' : 'Open invoice'}
              </Link>
            </div>
          </>
        ) : null}
      </PageContainer>
    )
  }

  if (existing && existing.status !== 'draft') {
    return (
      <PageContainer>
        <PageHeader
          title={`${existing.invoiceNumber} is locked`}
          description="Issued and cancelled invoices cannot be edited. Create a new invoice or cancel it first where allowed."
        />
        <div className="flex gap-2">
          <Link href={`/invoices/${existing.id}`} className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Back to invoice
          </Link>
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <PageHeader
        title={existing ? `Edit draft ${existing.invoiceNumber}` : 'Create GST invoice'}
        description="Line amounts, discounts, CGST/SGST or IGST and round-off are calculated from the raw line inputs."
        actions={
          <Link href={existing ? `/invoices/${existing.id}` : '/invoices'} className={cn(buttonVariants({ variant: 'outline' }))}>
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
          <FormSection title="Invoice details" description="Customer, dates and place of supply decide the GST split.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Invoice number" htmlFor="invoice-number" required error={errors.invoiceNumber}>
                <Input
                  id="invoice-number"
                  value={values.invoiceNumber}
                  onChange={(event) => setField('invoiceNumber', event.target.value)}
                />
              </Field>
              <Field label="Invoice date" htmlFor="invoice-date" required error={errors.invoiceDate}>
                <Input
                  id="invoice-date"
                  type="date"
                  value={values.invoiceDate}
                  onChange={(event) => setField('invoiceDate', event.target.value)}
                />
              </Field>
              <Field label="Due date" htmlFor="invoice-due-date" required error={errors.dueDate}>
                <Input
                  id="invoice-due-date"
                  type="date"
                  value={values.dueDate}
                  onChange={(event) => setField('dueDate', event.target.value)}
                />
              </Field>
              <Field label="Customer" htmlFor="invoice-customer" required error={errors.customerId} className="sm:col-span-2">
                <NativeSelect
                  id="invoice-customer"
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
              <Field label="Place of supply" htmlFor="invoice-place" required error={errors.placeOfSupply}>
                <NativeSelect
                  id="invoice-place"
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
                  <p className="font-medium text-foreground">Billing details</p>
                  <p className="mt-1 leading-relaxed">
                    {selectedCustomer.businessName || selectedCustomer.name}
                    <br />
                    {selectedCustomer.billingAddress || 'No billing address saved'}
                  </p>
                </div>
                <div>
                  <p className="font-medium text-foreground">GSTIN &amp; state</p>
                  <p className="mt-1 leading-relaxed">
                    {selectedCustomer.gstin || 'Unregistered / walk-in customer'}
                    <br />
                    {selectedCustomer.city || '—'}, {selectedCustomer.state || '—'}
                    <br />
                    Supply is {supplyType === 'intra-state' ? 'intra-state (CGST + SGST)' : 'inter-state (IGST)'}
                  </p>
                </div>
              </div>
            ) : null}
          </FormSection>

          <FormSection title="Products & services" description="Select products, then adjust quantity, rate, discount or GST for this invoice.">
            <LineItemsEditor
              lines={values.items}
              onChange={(items) => setField('items', items)}
              products={activeProducts}
              priceField="sellingPrice"
              defaultGstRate={settings.tax.defaultGstRate}
              error={itemsError}
            />
          </FormSection>

          <PaymentSettlementSection
            invoiceTotal={totals.grandTotal}
            stagedPayments={stagedPayments}
            entry={entry}
            entryErrors={entryErrors}
            onEntryChange={handleEntryChange}
            onAddPayment={handleAddPayment}
            onRemovePayment={(paymentId) =>
              setStagedPayments((current) => current.filter((item) => item.id !== paymentId))
            }
            disabled={isSaving}
          />

          <FormSection title="Notes & terms" description="Shown on the invoice preview.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Notes" htmlFor="invoice-notes" error={errors.notes}>
                <Textarea
                  id="invoice-notes"
                  rows={3}
                  value={values.notes}
                  onChange={(event) => setField('notes', event.target.value)}
                  placeholder="Transport details, delivery note or internal remark"
                />
              </Field>
              <Field label="Terms & conditions" htmlFor="invoice-terms" error={errors.terms}>
                <Textarea
                  id="invoice-terms"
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
            title="Invoice summary"
            totals={totals}
            invoiceDiscountPercent={values.invoiceDiscountPercent}
            onInvoiceDiscountChange={(value) => setField('invoiceDiscountPercent', value)}
          />

          <div className="flex flex-col gap-2">
            <Button type="button" disabled={isSaving} onClick={() => void save('issued')}>
              <SendIcon aria-hidden="true" />
              {isSaving ? 'Saving…' : 'Save & issue invoice'}
            </Button>
            <Button type="submit" variant="outline" disabled={isSaving}>
              <SaveIcon aria-hidden="true" />
              {existing ? 'Update draft' : 'Save draft'}
            </Button>
            <Link
              href={existing ? `/invoices/${existing.id}` : '/invoices'}
              className={cn(buttonVariants({ variant: 'ghost' }), 'justify-center')}
            >
              Cancel
            </Link>
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">
            Financial totals are computed in integer paise from raw line inputs. A future backend must
            independently validate every amount before posting.
          </p>
        </div>
      </form>
    </PageContainer>
  )
}
