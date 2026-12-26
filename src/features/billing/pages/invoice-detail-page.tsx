'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeftIcon,
  PencilIcon,
  SendIcon,
  Trash2Icon,
  WalletIcon,
  XCircleIcon,
} from 'lucide-react'

import {
  DetailList,
  FormSection,
  InlineAlert,
  StatCard,
  StatusBadge,
} from '@/common/components/data'
import { ConfirmationDialog } from '@/common/components/feedback'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { Button, buttonVariants } from '@/common/components/ui/button'
import { cn, formatCurrency, formatDate, todayISO } from '@/common/utils'
import { getPaymentAccount } from '@/config/payment-accounts'
import { PAYMENT_METHOD_LABELS } from '@/features/payments/types/payment.types'
import { getInvoicePayments } from '@/features/payments/utils/payment-selectors'
import { useMockDb } from '@/mocks/react'

import { InvoicePreview } from '../components/invoice-preview'
import { invoiceService } from '../services/invoice.service'
import { SUPPLY_TYPE_LABELS } from '../types/billing.types'
import { INVOICE_STATUS_TONES } from '../utils/invoice-status'
import {
  buildInvoiceView,
  INVOICE_PAYMENT_STATUS_LABELS,
} from '../utils/invoice-views'

type PendingAction = 'issue' | 'cancel' | 'delete'

export interface InvoiceDetailPageProps {
  invoiceId: string
}

export function InvoiceDetailPage({ invoiceId }: InvoiceDetailPageProps) {
  const router = useRouter()
  const invoice = useMockDb((state) => state.invoices.find((item) => item.id === invoiceId))
  const invoices = useMockDb((state) => state.invoices)
  const customers = useMockDb((state) => state.customers)
  const payments = useMockDb((state) => state.payments)
  const settings = useMockDb((state) => state.settings)
  const salesOrders = useMockDb((state) => state.salesOrders)

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const today = useMemo(() => todayISO(), [])

  const view = useMemo(() => {
    const current = invoices.find((item) => item.id === invoiceId)
    if (!current) return null
    return buildInvoiceView(current, { customers, payments, todayISO: today })
  }, [invoices, customers, payments, invoiceId, today])

  const invoicePayments = useMemo(
    () => getInvoicePayments(payments, invoiceId).sort((a, b) => b.date.localeCompare(a.date)),
    [payments, invoiceId],
  )

  const customer = customers.find((item) => item.id === invoice?.customerId)
  const linkedOrder = invoice?.salesOrderId
    ? salesOrders.find((order) => order.id === invoice.salesOrderId)
    : undefined

  async function runPendingAction() {
    if (!invoice || !pendingAction) return
    setIsWorking(true)
    setActionError(null)
    try {
      if (pendingAction === 'issue') {
        await invoiceService.setStatus(invoice.id, 'issued')
      } else if (pendingAction === 'cancel') {
        await invoiceService.setStatus(invoice.id, 'cancelled')
      } else {
        await invoiceService.remove(invoice.id)
        router.push('/invoices')
        return
      }
      setPendingAction(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update invoice.')
      setPendingAction(null)
    } finally {
      setIsWorking(false)
    }
  }

  if (!invoice || !view) {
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

  const canRecordPayment = invoice.status === 'issued' && view.balanceAmount > 0

  return (
    <PageContainer>
      <div className="flex flex-col gap-3 print:hidden">
        <Link
          href="/invoices"
          className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-4" />
          All invoices
        </Link>
        <PageHeader
          title={invoice.invoiceNumber}
          description={`${view.customerName} · ${view.placeOfSupply} · ${SUPPLY_TYPE_LABELS[view.supplyType]}`}
          actions={
            <>
              {invoice.status === 'draft' ? (
                <>
                  <Link
                    href={`/invoices/${invoice.id}/edit`}
                    className={cn(buttonVariants({ variant: 'outline' }))}
                  >
                    <PencilIcon aria-hidden="true" />
                    Edit draft
                  </Link>
                  <Button type="button" onClick={() => setPendingAction('issue')}>
                    <SendIcon aria-hidden="true" />
                    Issue invoice
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Delete draft invoice"
                    onClick={() => setPendingAction('delete')}
                  >
                    <Trash2Icon aria-hidden="true" />
                  </Button>
                </>
              ) : null}
              {canRecordPayment ? (
                <Link
                  href={`/payments/new?direction=received&invoiceId=${invoice.id}&customerId=${invoice.customerId}`}
                  className={cn(buttonVariants())}
                >
                  <WalletIcon aria-hidden="true" />
                  Record payment
                </Link>
              ) : null}
              {invoice.status === 'issued' && view.paidAmount === 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPendingAction('cancel')}
                >
                  <XCircleIcon aria-hidden="true" />
                  Cancel invoice
                </Button>
              ) : null}
            </>
          }
        />
      </div>

      {actionError ? <InlineAlert tone="error" className="print:hidden">{actionError}</InlineAlert> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 print:hidden">
        <StatCard label="Grand total" value={formatCurrency(view.totals.grandTotal)} hint={`Taxable ${formatCurrency(view.totals.taxableAmount)}`} tone="primary" />
        <StatCard label="Amount received" value={formatCurrency(view.paidAmount)} hint={`${invoicePayments.length} payment(s)`} tone="success" />
        <StatCard label="Balance due" value={formatCurrency(view.balanceAmount)} hint={`Due ${formatDate(invoice.dueDate)}`} tone={view.balanceAmount > 0 ? 'warning' : 'success'} />
        <StatCard
          label="Payment status"
          value={
            <StatusBadge tone={INVOICE_STATUS_TONES[view.paymentStatus]} className="text-sm">
              {INVOICE_PAYMENT_STATUS_LABELS[view.paymentStatus]}
            </StatusBadge>
          }
          hint={
            view.paymentStatus === 'overdue'
              ? 'Past the due date — follow up with the customer'
              : invoice.status === 'draft'
                ? 'Draft — not yet issued to the customer'
                : 'Live status from the payment ledger'
          }
          tone={view.paymentStatus === 'overdue' ? 'danger' : 'default'}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <InvoicePreview
            invoice={view}
            customer={customer}
            settings={settings}
            payments={invoicePayments}
          />
        </div>

        <div className="flex flex-col gap-5 print:hidden">
          <FormSection title="Customer & supply" contentClassName="gap-4">
            <DetailList
              className="sm:grid-cols-1 lg:grid-cols-1"
              items={[
                { term: 'Customer', value: view.customerName },
                { term: 'GSTIN', value: view.customerGstin ? <span className="font-mono">{view.customerGstin}</span> : 'Unregistered / walk-in' },
                { term: 'Place of supply', value: view.placeOfSupply },
                { term: 'Supply type', value: SUPPLY_TYPE_LABELS[view.supplyType] },
                { term: 'Invoice date', value: formatDate(invoice.invoiceDate) },
                { term: 'Due date', value: formatDate(invoice.dueDate) },
                ...(linkedOrder
                  ? [
                      {
                        term: 'Sales order',
                        value: (
                          <Link href={`/sales-orders/${linkedOrder.id}`} className="text-primary hover:underline">
                            {linkedOrder.orderNumber}
                          </Link>
                        ),
                      },
                    ]
                  : []),
              ]}
            />
          </FormSection>

          <FormSection title="Payments received" description="Each entry posts to the shared payment ledger." contentClassName="gap-3">
            {invoicePayments.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {invoice.status === 'issued'
                  ? 'No payments recorded against this invoice yet.'
                  : 'Payments can be recorded once the invoice is issued.'}
              </p>
            ) : (
              <div className="overflow-hidden rounded-lg border border-border">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[360px] text-left text-xs">
                    <caption className="sr-only">
                      Payment history for {invoice.invoiceNumber}
                    </caption>
                    <thead className="bg-muted/60 text-[11px] text-muted-foreground uppercase">
                      <tr>
                        <th scope="col" className="px-3 py-2 font-medium">Date</th>
                        <th scope="col" className="px-3 py-2 font-medium">Method</th>
                        <th scope="col" className="px-3 py-2 font-medium">Reference ID</th>
                        <th scope="col" className="px-3 py-2 text-right font-medium">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoicePayments.map((payment) => (
                        <tr key={payment.id} className="border-t border-border align-top">
                          <td className="px-3 py-2 whitespace-nowrap">
                            <span className="block text-foreground">{formatDate(payment.date)}</span>
                            <span className="text-[11px] text-muted-foreground">
                              {payment.paymentNumber}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            <span className="block text-foreground">
                              {PAYMENT_METHOD_LABELS[payment.method]}
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                              {getPaymentAccount(payment.accountId)?.name ?? 'Unassigned account'}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-muted-foreground">
                            {payment.transactionReference || '—'}
                            {payment.notes ? (
                              <span className="block text-[11px]">{payment.notes}</span>
                            ) : null}
                          </td>
                          <td className="px-3 py-2 text-right font-medium tabular-nums whitespace-nowrap text-success">
                            +{formatCurrency(payment.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </FormSection>

          <FormSection title="Invoice totals" contentClassName="gap-2">
            <dl className="flex flex-col gap-2 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd className="tabular-nums">{formatCurrency(view.totals.subtotal)}</dd></div>
              {view.totals.itemDiscountTotal > 0 ? (
                <div className="flex justify-between"><dt className="text-muted-foreground">Item discounts</dt><dd className="tabular-nums">−{formatCurrency(view.totals.itemDiscountTotal)}</dd></div>
              ) : null}
              {view.totals.invoiceDiscountTotal > 0 ? (
                <div className="flex justify-between"><dt className="text-muted-foreground">Invoice discount</dt><dd className="tabular-nums">−{formatCurrency(view.totals.invoiceDiscountTotal)}</dd></div>
              ) : null}
              <div className="flex justify-between"><dt className="text-muted-foreground">Taxable value</dt><dd className="tabular-nums">{formatCurrency(view.totals.taxableAmount)}</dd></div>
              {view.totals.supplyType === 'intra-state' ? (
                <>
                  <div className="flex justify-between"><dt className="text-muted-foreground">CGST</dt><dd className="tabular-nums">{formatCurrency(view.totals.cgstAmount)}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted-foreground">SGST</dt><dd className="tabular-nums">{formatCurrency(view.totals.sgstAmount)}</dd></div>
                </>
              ) : (
                <div className="flex justify-between"><dt className="text-muted-foreground">IGST</dt><dd className="tabular-nums">{formatCurrency(view.totals.igstAmount)}</dd></div>
              )}
              <div className="flex justify-between"><dt className="text-muted-foreground">Round off</dt><dd className="tabular-nums">{formatCurrency(view.totals.roundOff)}</dd></div>
              <div className="flex justify-between border-t border-border pt-2 text-base font-semibold"><dt>Grand total</dt><dd className="tabular-nums">{formatCurrency(view.totals.grandTotal)}</dd></div>
              <div className="flex justify-between text-xs text-muted-foreground"><dt>Amount received</dt><dd className="tabular-nums">{formatCurrency(view.paidAmount)}</dd></div>
              <div className="flex justify-between text-sm font-medium"><dt>Balance due</dt><dd className="tabular-nums">{formatCurrency(view.balanceAmount)}</dd></div>
            </dl>
          </FormSection>
        </div>
      </div>

      <ConfirmationDialog
        open={pendingAction !== null}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null)
        }}
        title={
          pendingAction === 'issue'
            ? 'Issue this invoice?'
            : pendingAction === 'cancel'
              ? 'Cancel this invoice?'
              : 'Delete draft invoice?'
        }
        description={
          pendingAction === 'issue'
            ? `${invoice.invoiceNumber} will be locked from editing and become payable. You can then record payments against it.`
            : pendingAction === 'cancel'
              ? `${invoice.invoiceNumber} will be marked cancelled. Invoices with payments cannot be cancelled.`
              : `${invoice.invoiceNumber} will be permanently removed from the mock data.`
        }
        confirmLabel={
          pendingAction === 'issue'
            ? 'Issue invoice'
            : pendingAction === 'cancel'
              ? 'Cancel invoice'
              : 'Delete draft'
        }
        variant={pendingAction === 'issue' ? 'default' : 'destructive'}
        isConfirming={isWorking}
        onConfirm={runPendingAction}
      />
    </PageContainer>
  )
}
