'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowDownLeftIcon, ArrowLeftIcon, ArrowUpRightIcon, SaveIcon } from 'lucide-react'
import { z } from 'zod'

import { FormSection, InlineAlert } from '@/common/components/data'
import { Field } from '@/common/components/forms'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { Button, buttonVariants } from '@/common/components/ui/button'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { Textarea } from '@/common/components/ui/textarea'
import { useZodForm } from '@/common/hooks/use-zod-form'
import { cn, formatCurrency, todayISO } from '@/common/utils'
import {
  getDefaultPaymentAccountId,
  PAYMENT_ACCOUNTS,
} from '@/config/payment-accounts'
import { calculateDocument, roundTo2 } from '@/features/billing/utils/gst-calculations'
import { useMockDb } from '@/mocks/react'

import { paymentService } from '../services/payment.service'
import {
  PAYMENT_METHOD_LABELS,
  type PaymentDirection,
  type PaymentInput,
  type PaymentMethod,
  type PaymentReferenceType,
} from '../types/payment.types'
import {
  getInvoicePaidAmount,
  getPurchasePaidAmount,
} from '../utils/payment-selectors'

const paymentFormSchema = z.object({
  direction: z.enum(['received', 'made']),
  partyId: z.string().min(1, 'Select a customer or supplier'),
  referenceType: z.enum(['invoice', 'purchase', 'sales-order', 'quotation', 'advance']),
  referenceId: z.string(),
  date: z.string().min(1, 'Payment date is required'),
  amount: z.coerce.number().positive('Payment amount must be greater than zero'),
  method: z.enum(['cash', 'upi', 'bank-transfer', 'cheque', 'card', 'other']),
  accountId: z.string().min(1, 'Select the receiving account'),
  transactionReference: z.string().trim(),
  notes: z.string().trim(),
})

type PaymentFormValues = z.infer<typeof paymentFormSchema>

export interface PaymentFormPageProps {
  initialDirection?: string
  initialInvoiceId?: string
  initialCustomerId?: string
  initialPurchaseId?: string
  initialSupplierId?: string
}

export function PaymentFormPage({
  initialDirection,
  initialInvoiceId,
  initialCustomerId,
  initialPurchaseId,
  initialSupplierId,
}: PaymentFormPageProps) {
  const router = useRouter()
  const payments = useMockDb((state) => state.payments)
  const customers = useMockDb((state) => state.customers)
  const suppliers = useMockDb((state) => state.suppliers)
  const invoices = useMockDb((state) => state.invoices)
  const purchases = useMockDb((state) => state.purchases)
  const salesOrders = useMockDb((state) => state.salesOrders)
  const quotations = useMockDb((state) => state.quotations)

  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const invoiceBalance = useMemo(() => {
    return (invoiceId: string) => {
      const invoice = invoices.find((item) => item.id === invoiceId)
      if (!invoice || invoice.status !== 'issued') return 0
      const totals = calculateDocument(invoice.items, {
        supplyType: invoice.supplyType,
        invoiceDiscountPercent: invoice.invoiceDiscountPercent,
      })
      return Math.max(0, roundTo2(totals.grandTotal - getInvoicePaidAmount(payments, invoiceId)))
    }
  }, [invoices, payments])

  const purchaseBalance = useMemo(() => {
    return (purchaseId: string) => {
      const purchase = purchases.find((item) => item.id === purchaseId)
      if (!purchase || purchase.status !== 'confirmed') return 0
      const totals = calculateDocument(purchase.items, {
        supplyType: purchase.supplyType,
        invoiceDiscountPercent: purchase.invoiceDiscountPercent,
      })
      return Math.max(0, roundTo2(totals.grandTotal - getPurchasePaidAmount(payments, purchaseId)))
    }
  }, [purchases, payments])

  const initialValues = useMemo<PaymentFormValues>(() => {
    const today = todayISO()
    if (initialInvoiceId) {
      const invoice = invoices.find((item) => item.id === initialInvoiceId)
      if (invoice && invoice.status === 'issued') {
        return {
          direction: 'received',
          partyId: invoice.customerId,
          referenceType: 'invoice',
          referenceId: invoice.id,
          date: today,
          amount: invoiceBalance(invoice.id),
          method: 'upi',
          accountId: getDefaultPaymentAccountId('upi'),
          transactionReference: '',
          notes: '',
        }
      }
    }
    if (initialPurchaseId) {
      const purchase = purchases.find((item) => item.id === initialPurchaseId)
      if (purchase && purchase.status === 'confirmed') {
        return {
          direction: 'made',
          partyId: purchase.supplierId,
          referenceType: 'purchase',
          referenceId: purchase.id,
          date: today,
          amount: purchaseBalance(purchase.id),
          method: 'bank-transfer',
          accountId: getDefaultPaymentAccountId('bank-transfer'),
          transactionReference: '',
          notes: '',
        }
      }
    }
    if (initialDirection === 'made') {
      return {
        direction: 'made',
        partyId: suppliers.some((item) => item.id === initialSupplierId)
          ? (initialSupplierId as string)
          : '',
        referenceType: 'purchase',
        referenceId: '',
        date: today,
        amount: 0,
        method: 'bank-transfer',
        accountId: getDefaultPaymentAccountId('bank-transfer'),
        transactionReference: '',
        notes: '',
      }
    }
    return {
      direction: 'received',
      partyId: customers.some((item) => item.id === initialCustomerId)
        ? (initialCustomerId as string)
        : '',
      referenceType: 'invoice',
      referenceId: '',
      date: today,
      amount: 0,
      method: 'upi',
      accountId: getDefaultPaymentAccountId('upi'),
      transactionReference: '',
      notes: '',
    }
  }, [
    initialDirection,
    initialInvoiceId,
    initialCustomerId,
    initialPurchaseId,
    initialSupplierId,
    invoices,
    customers,
    suppliers,
    purchases,
    invoiceBalance,
    purchaseBalance,
  ])

  const form = useZodForm<PaymentFormValues>(initialValues, paymentFormSchema)
  const { values, setField, setFields, errors } = form

  const isReceived = values.direction === 'received'

  const invoiceOptions = useMemo(
    () =>
      invoices
        .filter(
          (invoice) =>
            invoice.status === 'issued' &&
            invoice.customerId === values.partyId &&
            invoiceBalance(invoice.id) > 0,
        )
        .map((invoice) => ({
          id: invoice.id,
          label: `${invoice.invoiceNumber} · balance ${formatCurrency(invoiceBalance(invoice.id))}`,
          balance: invoiceBalance(invoice.id),
        })),
    [invoices, values.partyId, invoiceBalance],
  )

  const orderOptions = useMemo(
    () =>
      salesOrders
        .filter(
          (order) =>
            order.customerId === values.partyId &&
            ['confirmed', 'processing', 'partially-delivered'].includes(order.status),
        )
        .map((order) => ({
          id: order.id,
          label: `${order.orderNumber} · ${order.status.replace('-', ' ')}`,
        })),
    [salesOrders, values.partyId],
  )

  const quotationOptions = useMemo(
    () =>
      quotations
        .filter(
          (quotation) =>
            quotation.customerId === values.partyId &&
            !['converted', 'rejected', 'expired'].includes(quotation.status),
        )
        .map((quotation) => {
          const totals = calculateDocument(quotation.items, {
            supplyType: quotation.supplyType,
            invoiceDiscountPercent: quotation.invoiceDiscountPercent,
          })
          const alreadyAdvanced = payments
            .filter(
              (payment) =>
                (payment.status ?? 'COMPLETED') === 'COMPLETED' &&
                payment.direction === 'received' &&
                payment.referenceType === 'quotation' &&
                payment.referenceId === quotation.id,
            )
            .reduce((sum, payment) => sum + payment.amount, 0)
          const balance = Math.max(0, roundTo2(totals.grandTotal - alreadyAdvanced))
          return {
            id: quotation.id,
            label: `${quotation.quotationNumber} - balance ${formatCurrency(balance)}`,
            balance,
          }
        })
        .filter((option) => option.balance > 0),
    [quotations, values.partyId, payments],
  )

  const purchaseOptions = useMemo(
    () =>
      purchases
        .filter(
          (purchase) =>
            purchase.status === 'confirmed' &&
            purchase.supplierId === values.partyId &&
            purchaseBalance(purchase.id) > 0,
        )
        .map((purchase) => ({
          id: purchase.id,
          label: `${purchase.purchaseNumber} · payable ${formatCurrency(purchaseBalance(purchase.id))}`,
          balance: purchaseBalance(purchase.id),
        })),
    [purchases, values.partyId, purchaseBalance],
  )

  const quotationBalance = useMemo(() => {
    return (quotationId: string) => {
      const quotation = quotations.find((item) => item.id === quotationId)
      if (!quotation) return 0
      const totals = calculateDocument(quotation.items, {
        supplyType: quotation.supplyType,
        invoiceDiscountPercent: quotation.invoiceDiscountPercent,
      })
      const alreadyAdvanced = payments
        .filter(
          (payment) =>
            (payment.status ?? 'COMPLETED') === 'COMPLETED' &&
            payment.direction === 'received' &&
            payment.referenceType === 'quotation' &&
            payment.referenceId === quotationId,
        )
        .reduce((sum, payment) => sum + payment.amount, 0)
      return Math.max(0, roundTo2(totals.grandTotal - alreadyAdvanced))
    }
  }, [quotations, payments])

  const referenceBalance = useMemo(() => {
    if (values.referenceType === 'invoice') return invoiceBalance(values.referenceId)
    if (values.referenceType === 'purchase') return purchaseBalance(values.referenceId)
    if (values.referenceType === 'quotation') return quotationBalance(values.referenceId)
    return null
  }, [values.referenceType, values.referenceId, invoiceBalance, purchaseBalance, quotationBalance])

  function switchDirection(direction: PaymentDirection) {
    setSubmitError(null)
    const method = direction === 'received' ? 'upi' : 'bank-transfer'
    setFields({
      direction,
      partyId: '',
      referenceType: direction === 'received' ? 'invoice' : 'purchase',
      referenceId: '',
      amount: 0,
      method,
      accountId: getDefaultPaymentAccountId(method),
    })
  }

  function handleReferenceChange(referenceId: string) {
    setField('referenceId', referenceId)
    if (values.referenceType === 'invoice') {
      setField('amount', invoiceBalance(referenceId))
    } else if (values.referenceType === 'purchase') {
      setField('amount', purchaseBalance(referenceId))
    } else if (values.referenceType === 'quotation') {
      setField('amount', quotationBalance(referenceId))
    }
  }

  const submit = form.handleSubmit(async (data) => {
    setSubmitError(null)
    if (data.referenceType !== 'advance' && !data.referenceId) {
      const label =
        data.referenceType === 'invoice'
          ? 'invoice'
          : data.referenceType === 'purchase'
            ? 'purchase bill'
            : data.referenceType === 'quotation'
              ? 'quotation'
              : 'sales order'
      form.setErrors({ referenceId: `Select a ${label}.` })
      return
    }

    setIsSaving(true)
    try {
      const input: PaymentInput = {
        direction: data.direction,
        partyId: data.partyId,
        referenceType: data.referenceType,
        referenceId: data.referenceType === 'advance' ? null : data.referenceId,
        referenceNumber: '',
        date: data.date,
        amount: data.amount,
        method: data.method,
        accountId: data.accountId,
        transactionReference: data.transactionReference,
        notes: data.notes,
      }
      await paymentService.create(input)

      if (data.referenceType === 'invoice') {
        router.push(`/invoices/${data.referenceId}`)
      } else if (data.referenceType === 'purchase') {
        router.push(`/purchases/${data.referenceId}`)
      } else if (data.referenceType === 'sales-order') {
        router.push(`/sales-orders/${data.referenceId}`)
      } else if (data.referenceType === 'quotation') {
        router.push(`/quotations/${data.referenceId}`)
      } else {
        router.push('/payments/received')
      }
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to record payment.')
    } finally {
      setIsSaving(false)
    }
  })

  const referenceTypeOptions: PaymentReferenceType[] = isReceived
    ? ['invoice', 'sales-order', 'quotation', 'advance']
    : ['purchase']

  return (
    <PageContainer>
      <PageHeader
        title={isReceived ? 'Record payment received' : 'Record payment made'}
        description="Payments post to the shared ledger: invoice balances, purchase payables and customer outstanding update immediately from it."
        actions={
          <Link href="/payments" className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Cancel
          </Link>
        }
      />

      {submitError ? <InlineAlert tone="error">{submitError}</InlineAlert> : null}

      <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-2">
          <FormSection title="Payment direction" description="Customer receipts and supplier payments are kept strictly separate.">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                aria-pressed={isReceived}
                onClick={() => switchDirection('received')}
                className={cn(
                  'flex items-start gap-3 rounded-lg border p-3 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50',
                  isReceived
                    ? 'border-primary bg-primary/10'
                    : 'border-border bg-card hover:bg-muted',
                )}
              >
                <ArrowDownLeftIcon aria-hidden="true" className="mt-0.5 size-5 text-success" />
                <span className="flex flex-col">
                  <span className="text-sm font-medium text-foreground">Payment received</span>
                  <span className="text-xs text-muted-foreground">From a customer against an invoice, sales order advance or on-account</span>
                </span>
              </button>
              <button
                type="button"
                aria-pressed={!isReceived}
                onClick={() => switchDirection('made')}
                className={cn(
                  'flex items-start gap-3 rounded-lg border p-3 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50',
                  !isReceived
                    ? 'border-primary bg-primary/10'
                    : 'border-border bg-card hover:bg-muted',
                )}
              >
                <ArrowUpRightIcon aria-hidden="true" className="mt-0.5 size-5 text-destructive" />
                <span className="flex flex-col">
                  <span className="text-sm font-medium text-foreground">Payment made</span>
                  <span className="text-xs text-muted-foreground">To a supplier against a confirmed purchase bill</span>
                </span>
              </button>
            </div>
          </FormSection>

          <FormSection title="Payment details">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label={isReceived ? 'Customer' : 'Supplier'}
                htmlFor="payment-party"
                required
                error={errors.partyId}
              >
                <NativeSelect
                  id="payment-party"
                  value={values.partyId}
                  onChange={(event) =>
                    setFields({ partyId: event.target.value, referenceId: '', amount: 0 })
                  }
                >
                  <option value="">{isReceived ? 'Select customer' : 'Select supplier'}</option>
                  {(isReceived ? customers : suppliers).map((party) => (
                    <option key={party.id} value={party.id}>
                      {'businessName' in party ? party.businessName || party.name : party.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>

              <Field label="Reference type" htmlFor="payment-reference-type" required error={errors.referenceType}>
                <NativeSelect
                  id="payment-reference-type"
                  value={values.referenceType}
                  onChange={(event) => {
                    setFields({
                      referenceType: event.target.value as PaymentReferenceType,
                      referenceId: '',
                      amount: 0,
                    })
                  }}
                >
                  {referenceTypeOptions.map((type) => (
                    <option key={type} value={type}>
                      {type === 'invoice'
                        ? 'Invoice'
                        : type === 'sales-order'
                          ? 'Sales order advance'
                          : type === 'purchase'
                            ? 'Purchase bill'
                            : type === 'quotation'
                              ? 'Quotation advance'
                              : 'On-account advance'}
                    </option>
                  ))}
                </NativeSelect>
              </Field>

              {values.referenceType === 'invoice' ? (
                <Field
                  label="Invoice"
                  htmlFor="payment-invoice"
                  required
                  error={errors.referenceId}
                  className="sm:col-span-2"
                  hint={
                    !values.partyId
                      ? 'Select a customer first.'
                      : invoiceOptions.length === 0
                        ? 'This customer has no issued invoices with an outstanding balance.'
                        : 'Selecting an invoice fills the remaining balance as the amount.'
                  }
                >
                  <NativeSelect
                    id="payment-invoice"
                    value={values.referenceId}
                    disabled={!values.partyId}
                    onChange={(event) => handleReferenceChange(event.target.value)}
                  >
                    <option value="">Select invoice</option>
                    {invoiceOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              ) : null}

              {values.referenceType === 'sales-order' ? (
                <Field
                  label="Sales order"
                  htmlFor="payment-order"
                  required
                  error={errors.referenceId}
                  className="sm:col-span-2"
                  hint="Advance receipts are linked to the order and reduce its remaining amount."
                >
                  <NativeSelect
                    id="payment-order"
                    value={values.referenceId}
                    disabled={!values.partyId}
                    onChange={(event) => setField('referenceId', event.target.value)}
                  >
                    <option value="">Select sales order</option>
                    {orderOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              ) : null}

              {values.referenceType === 'quotation' ? (
                <Field
                  label="Quotation"
                  htmlFor="payment-quotation"
                  required
                  error={errors.referenceId}
                  className="sm:col-span-2"
                  hint={
                    !values.partyId
                      ? 'Select a customer first.'
                      : quotationOptions.length === 0
                        ? 'This customer has no active quotations with a remaining balance.'
                        : 'Selecting a quotation fills the remaining balance as the amount.'
                  }
                >
                  <NativeSelect
                    id="payment-quotation"
                    value={values.referenceId}
                    disabled={!values.partyId}
                    onChange={(event) => handleReferenceChange(event.target.value)}
                  >
                    <option value="">Select quotation</option>
                    {quotationOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              ) : null}

              {values.referenceType === 'purchase' ? (
                <Field
                  label="Purchase bill"
                  htmlFor="payment-purchase"
                  required
                  error={errors.referenceId}
                  className="sm:col-span-2"
                  hint={
                    !values.partyId
                      ? 'Select a supplier first.'
                      : purchaseOptions.length === 0
                        ? 'This supplier has no confirmed purchase bills with a payable balance.'
                        : 'Selecting a bill fills the payable balance as the amount.'
                  }
                >
                  <NativeSelect
                    id="payment-purchase"
                    value={values.referenceId}
                    disabled={!values.partyId}
                    onChange={(event) => handleReferenceChange(event.target.value)}
                  >
                    <option value="">Select purchase bill</option>
                    {purchaseOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              ) : null}

              {values.referenceType === 'advance' ? (
                <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground sm:col-span-2">
                  On-account advances are recorded against the customer without linking to an invoice.
                  They are shown under Payments received and on the customer profile.
                </p>
              ) : null}

              <Field label="Payment date" htmlFor="payment-date" required error={errors.date}>
                <Input
                  id="payment-date"
                  type="date"
                  value={values.date}
                  onChange={(event) => setField('date', event.target.value)}
                />
              </Field>

              <Field
                label="Amount (₹)"
                htmlFor="payment-amount"
                required
                error={errors.amount}
                hint={
                  referenceBalance != null
                    ? `Outstanding on the selected reference: ${formatCurrency(referenceBalance)}`
                    : 'Advance payments can be any amount greater than zero.'
                }
              >
                <Input
                  id="payment-amount"
                  type="number"
                  min={0}
                  step="0.01"
                  value={values.amount}
                  onChange={(event) => setField('amount', Number(event.target.value))}
                />
              </Field>

              <Field label="Payment method" htmlFor="payment-method" required error={errors.method}>
                <NativeSelect
                  id="payment-method"
                  value={values.method}
                  onChange={(event) => {
                    const method = event.target.value as PaymentMethod
                    setFields({
                      method,
                      accountId: getDefaultPaymentAccountId(method),
                    })
                  }}
                >
                  {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((method) => (
                    <option key={method} value={method}>
                      {PAYMENT_METHOD_LABELS[method]}
                    </option>
                  ))}
                </NativeSelect>
              </Field>

              <Field
                label="Payment account"
                htmlFor="payment-account"
                required
                error={errors.accountId}
                hint="Where the money is received — separate from the payment method."
              >
                <NativeSelect
                  id="payment-account"
                  value={values.accountId}
                  onChange={(event) => setField('accountId', event.target.value)}
                >
                  {PAYMENT_ACCOUNTS.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>

              <Field
                label="Transaction reference"
                htmlFor="payment-txn"
                error={errors.transactionReference}
                hint="UPI reference, cheque number, UTR or bank reference."
              >
                <Input
                  id="payment-txn"
                  value={values.transactionReference}
                  onChange={(event) => setField('transactionReference', event.target.value)}
                  placeholder="UPI/426188293041"
                />
              </Field>

              <Field label="Notes" htmlFor="payment-notes" error={errors.notes} className="sm:col-span-2">
                <Textarea
                  id="payment-notes"
                  rows={2}
                  value={values.notes}
                  onChange={(event) => setField('notes', event.target.value)}
                />
              </Field>
            </div>
          </FormSection>
        </div>

        <div className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 text-sm">
            <h2 className="text-sm font-semibold text-foreground">Ledger impact</h2>
            <dl className="flex flex-col gap-2">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Payment type</dt>
                <dd>{isReceived ? 'Customer receipt' : 'Supplier payment'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Amount</dt>
                <dd className="font-medium tabular-nums">{formatCurrency(values.amount || 0)}</dd>
              </div>
              {referenceBalance != null ? (
                <>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Outstanding now</dt>
                    <dd className="tabular-nums">{formatCurrency(referenceBalance)}</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-t border-border pt-2 font-medium">
                    <dt>Outstanding after payment</dt>
                    <dd className="tabular-nums">
                      {formatCurrency(Math.max(0, roundTo2(referenceBalance - (values.amount || 0))))}
                    </dd>
                  </div>
                </>
              ) : null}
            </dl>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {isReceived
                ? 'Invoice paid amount, payment status and customer outstanding are derived from recorded receipts.'
                : 'Purchase paid amount, supplier payable and the purchase payment status are derived from recorded payments.'}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <Button type="submit" disabled={isSaving}>
              <SaveIcon aria-hidden="true" />
              {isSaving ? 'Saving…' : isReceived ? 'Record receipt' : 'Record payment'}
            </Button>
            <Link href="/payments" className={cn(buttonVariants({ variant: 'ghost' }), 'justify-center')}>
              Cancel
            </Link>
          </div>
        </div>
      </form>
    </PageContainer>
  )
}
