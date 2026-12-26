'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeftIcon, FileTextIcon, PencilIcon, PlusIcon, ReceiptIcon, Trash2Icon, TruckIcon } from 'lucide-react'

import {
  DetailList,
  FormSection,
  InlineAlert,
  StatCard,
  StatusBadge,
  type StatusTone,
} from '@/common/components/data'
import { ConfirmationDialog } from '@/common/components/feedback'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { Button, buttonVariants } from '@/common/components/ui/button'
import { cn, formatCurrency, formatDate } from '@/common/utils'
import { calculateDocument } from '@/features/billing/utils/gst-calculations'
import {
  buildInvoiceView,
  INVOICE_PAYMENT_STATUS_LABELS,
} from '@/features/billing/utils/invoice-views'
import { getPartyPayments } from '@/features/payments/utils/payment-selectors'
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_REFERENCE_LABELS,
} from '@/features/payments/types/payment.types'
import { QUOTATION_STATUS_LABELS } from '@/features/quotations/types/quotation.types'
import {
  SALES_ORDER_STATUS_LABELS,
} from '@/features/sales-orders/types/sales-order.types'
import {
  PROJECT_STATUS_LABELS,
} from '@/features/projects/types/project.types'
import { useMockDb } from '@/mocks/react'

import { customerService } from '../services/customer.service'
import { CUSTOMER_TYPE_LABELS } from '../types/customer.types'
import { getCustomerDisplayName } from '../utils/customer-views'

const PAYMENT_STATUS_TONES: Record<string, StatusTone> = {
  draft: 'neutral',
  issued: 'info',
  'partially-paid': 'warning',
  paid: 'success',
  overdue: 'danger',
  cancelled: 'neutral',
}

export interface CustomerDetailPageProps {
  customerId: string
}

export function CustomerDetailPage({ customerId }: CustomerDetailPageProps) {
  const router = useRouter()
  const customer = useMockDb((state) => state.customers.find((item) => item.id === customerId))
  const invoices = useMockDb((state) => state.invoices)
  const payments = useMockDb((state) => state.payments)
  const quotations = useMockDb((state) => state.quotations)
  const salesOrders = useMockDb((state) => state.salesOrders)
  const projects = useMockDb((state) => state.projects)
  const customers = useMockDb((state) => state.customers)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const todayISO = useMemo(() => new Date().toISOString().slice(0, 10), [])

  const invoiceViews = useMemo(
    () =>
      invoices
        .filter((invoice) => invoice.customerId === customerId)
        .map((invoice) => buildInvoiceView(invoice, { customers, payments, todayISO }))
        .sort((a, b) => b.invoiceDate.localeCompare(a.invoiceDate)),
    [invoices, customers, payments, customerId, todayISO],
  )

  const customerQuotations = useMemo(
    () =>
      quotations
        .filter((quotation) => quotation.customerId === customerId)
        .map((quotation) => ({
          ...quotation,
          totals: calculateDocument(quotation.items, {
            supplyType: quotation.supplyType,
            invoiceDiscountPercent: quotation.invoiceDiscountPercent,
          }),
        }))
        .sort((a, b) => b.quotationDate.localeCompare(a.quotationDate)),
    [quotations, customerId],
  )

  const customerOrders = useMemo(
    () =>
      salesOrders
        .filter((order) => order.customerId === customerId)
        .map((order) => ({
          ...order,
          totals: calculateDocument(order.items, {
            supplyType: order.supplyType,
            invoiceDiscountPercent: order.invoiceDiscountPercent,
          }),
        }))
        .sort((a, b) => b.orderDate.localeCompare(a.orderDate)),
    [salesOrders, customerId],
  )

  const customerPayments = useMemo(
    () =>
      getPartyPayments(payments, customerId)
        .filter((payment) => payment.direction === 'received')
        .sort((a, b) => b.date.localeCompare(a.date)),
    [payments, customerId],
  )

  const customerProjects = useMemo(
    () => projects.filter((project) => project.customerId === customerId),
    [projects, customerId],
  )

  async function handleDelete() {
    setIsDeleting(true)
    setActionError(null)
    try {
      await customerService.remove(customerId)
      router.push('/customers')
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to delete customer.')
      setConfirmOpen(false)
    } finally {
      setIsDeleting(false)
    }
  }

  if (!customer) {
    return (
      <PageContainer>
        <PageHeader
          title="Customer not found"
          description="The customer may have been deleted, or the page was reloaded which restores the mock data."
        />
        <div>
          <Link href="/customers" className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Back to customers
          </Link>
        </div>
      </PageContainer>
    )
  }

  const issuedInvoices = invoiceViews.filter((invoice) => invoice.status === 'issued')
  const totalSales = issuedInvoices.reduce((sum, invoice) => sum + invoice.totals.grandTotal, 0)
  const outstanding = issuedInvoices.reduce((sum, invoice) => sum + invoice.balanceAmount, 0)
  const advances = customerPayments
    .filter((payment) => payment.referenceType === 'advance')
    .reduce((sum, payment) => sum + payment.amount, 0)

  return (
    <PageContainer>
      <div className="flex flex-col gap-3">
        <Link
          href="/customers"
          className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-4" />
          All customers
        </Link>
        <PageHeader
          title={getCustomerDisplayName(customer)}
          description={`${CUSTOMER_TYPE_LABELS[customer.customerType]} customer · ${customer.mobile}${customer.city ? ` · ${customer.city}, ${customer.state}` : ''}`}
          actions={
            <>
              <Link
                href={`/quotations/new?customerId=${customer.id}`}
                className={cn(buttonVariants({ variant: 'outline' }))}
              >
                <FileTextIcon aria-hidden="true" />
                New quotation
              </Link>
              <Link
                href={`/invoices/new?customerId=${customer.id}`}
                className={cn(buttonVariants())}
              >
                <ReceiptIcon aria-hidden="true" />
                Create invoice
              </Link>
              <Link
                href={`/customers/${customer.id}/edit`}
                className={cn(buttonVariants({ variant: 'outline' }))}
                aria-label="Edit customer"
              >
                <PencilIcon aria-hidden="true" />
                Edit
              </Link>
              <Button type="button" variant="ghost" size="icon" aria-label="Delete customer" onClick={() => setConfirmOpen(true)}>
                <Trash2Icon aria-hidden="true" />
              </Button>
            </>
          }
        />
      </div>

      {actionError ? <InlineAlert tone="error">{actionError}</InlineAlert> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total sales" value={formatCurrency(totalSales, { fractionDigits: 0 })} hint={`${invoiceViews.length} invoices`} tone="primary" />
        <StatCard label="Outstanding balance" value={formatCurrency(outstanding, { fractionDigits: 0 })} tone={outstanding > 0 ? 'warning' : 'success'} />
        <StatCard label="Quotations" value={String(customerQuotations.length)} tone="default" />
        <StatCard label="On-account advances" value={formatCurrency(advances, { fractionDigits: 0 })} tone="default" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <FormSection title="Contact information" className="lg:col-span-2">
          <DetailList
            items={[
              { term: 'Contact person', value: customer.name },
              { term: 'Business name', value: customer.businessName || '—' },
              { term: 'Mobile', value: customer.mobile },
              { term: 'Email', value: customer.email || '—' },
              { term: 'Customer type', value: CUSTOMER_TYPE_LABELS[customer.customerType] },
              {
                term: 'Status',
                value: (
                  <StatusBadge tone={customer.status === 'active' ? 'success' : 'neutral'}>
                    {customer.status === 'active' ? 'Active' : 'Inactive'}
                  </StatusBadge>
                ),
              },
              { term: 'Notes', value: customer.notes || '—', fullWidth: true },
            ]}
          />
        </FormSection>

        <FormSection title="GST details" className="lg:col-span-1">
          <DetailList
            className="sm:grid-cols-1 lg:grid-cols-1"
            items={[
              { term: 'GSTIN', value: customer.gstin ? <span className="font-mono">{customer.gstin}</span> : 'Not registered / walk-in' },
              { term: 'State', value: customer.state || '—' },
              { term: 'Customer since', value: formatDate(customer.createdAt) },
            ]}
          />
        </FormSection>

        <FormSection title="Billing & shipping addresses" className="lg:col-span-3">
          <DetailList
            items={[
              { term: 'Billing address', value: customer.billingAddress || '—' },
              { term: 'Shipping address', value: customer.shippingAddress || '—' },
              { term: 'City', value: customer.city || '—' },
              { term: 'State', value: customer.state || '—' },
              { term: 'PIN code', value: customer.pinCode || '—' },
            ]}
          />
        </FormSection>
      </div>

      <FormSection
        title="Invoice history"
        description="Issued invoices with live payment status and balance."
        contentClassName="gap-3"
      >
        {invoiceViews.length === 0 ? (
          <p className="text-sm text-muted-foreground">No invoices raised for this customer yet.</p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">Invoice</th>
                    <th scope="col" className="px-3 py-2 font-medium">Date</th>
                    <th scope="col" className="px-3 py-2 font-medium">Due</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">Total</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">Balance</th>
                    <th scope="col" className="px-3 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {invoiceViews.map((invoice) => (
                    <tr key={invoice.id} className="border-t border-border">
                      <td className="px-3 py-2">
                        <Link href={`/invoices/${invoice.id}`} className="font-medium text-primary outline-none hover:underline">
                          {invoice.invoiceNumber}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">{formatDate(invoice.invoiceDate)}</td>
                      <td className="px-3 py-2 text-muted-foreground">{formatDate(invoice.dueDate)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(invoice.totals.grandTotal)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(invoice.balanceAmount)}</td>
                      <td className="px-3 py-2">
                        <StatusBadge tone={PAYMENT_STATUS_TONES[invoice.paymentStatus] ?? 'neutral'}>
                          {INVOICE_PAYMENT_STATUS_LABELS[invoice.paymentStatus]}
                        </StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </FormSection>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <FormSection title="Quotations" contentClassName="gap-3">
          {customerQuotations.length === 0 ? (
            <p className="text-sm text-muted-foreground">No quotations shared with this customer.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {customerQuotations.map((quotation) => (
                <li key={quotation.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 flex-col">
                    <Link href={`/quotations/${quotation.id}`} className="font-medium text-primary outline-none hover:underline">
                      {quotation.quotationNumber}
                    </Link>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(quotation.quotationDate)} · valid till {formatDate(quotation.validUntil)}
                    </span>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-sm font-medium tabular-nums">{formatCurrency(quotation.totals.grandTotal)}</span>
                    <StatusBadge tone="neutral">{QUOTATION_STATUS_LABELS[quotation.status]}</StatusBadge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </FormSection>

        <FormSection title="Sales orders" contentClassName="gap-3">
          {customerOrders.length === 0 ? (
            <p className="text-sm text-muted-foreground">No sales orders for this customer yet.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {customerOrders.map((order) => (
                <li key={order.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 flex-col">
                    <Link href={`/sales-orders/${order.id}`} className="font-medium text-primary outline-none hover:underline">
                      {order.orderNumber}
                    </Link>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(order.orderDate)} · expected {formatDate(order.expectedDeliveryDate)}
                    </span>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-sm font-medium tabular-nums">{formatCurrency(order.totals.grandTotal)}</span>
                    <StatusBadge tone="info">{SALES_ORDER_STATUS_LABELS[order.status]}</StatusBadge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </FormSection>

        <FormSection title="Payments received" contentClassName="gap-3">
          {customerPayments.length === 0 ? (
            <p className="text-sm text-muted-foreground">No payments received from this customer yet.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {customerPayments.map((payment) => (
                <li key={payment.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 flex-col">
                    <span className="font-medium text-foreground">{payment.paymentNumber}</span>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(payment.date)} · {PAYMENT_METHOD_LABELS[payment.method]} ·{' '}
                      {payment.referenceType === 'advance'
                        ? PAYMENT_REFERENCE_LABELS.advance
                        : `${PAYMENT_REFERENCE_LABELS[payment.referenceType]} ${payment.referenceNumber}`}
                    </span>
                  </div>
                  <span className="shrink-0 text-sm font-medium tabular-nums text-success">
                    +{formatCurrency(payment.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </FormSection>

        <FormSection title="Project history" contentClassName="gap-3">
          {customerProjects.length === 0 ? (
            <p className="text-sm text-muted-foreground">No projects linked to this customer.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {customerProjects.map((project) => (
                <li key={project.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 flex-col">
                    <Link href={`/projects/${project.id}`} className="font-medium text-primary outline-none hover:underline">
                      {project.name}
                    </Link>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <TruckIcon aria-hidden="true" className="size-3" />
                      {project.projectNumber} · {project.location}
                    </span>
                  </div>
                  <StatusBadge tone="info">{PROJECT_STATUS_LABELS[project.status]}</StatusBadge>
                </li>
              ))}
            </ul>
          )}
        </FormSection>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href="/payments/new?direction=received" className={cn(buttonVariants({ variant: 'outline' }), 'print:hidden')}>
          <PlusIcon aria-hidden="true" />
          Record payment
        </Link>
      </div>

      <ConfirmationDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete customer?"
        description={`${getCustomerDisplayName(customer)} will be removed. Customers with sales documents or projects cannot be deleted.`}
        confirmLabel="Delete customer"
        variant="destructive"
        isConfirming={isDeleting}
        onConfirm={handleDelete}
      />
    </PageContainer>
  )
}
