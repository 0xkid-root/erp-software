'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircle2Icon,
  PencilIcon,
  SendIcon,
  Trash2Icon,
  XCircleIcon,
} from 'lucide-react'

import {
  DetailList,
  FormSection,
  InlineAlert,
  PrintableSheet,
  StatCard,
  StatusBadge,
  type StatusTone,
} from '@/common/components/data'
import { ConfirmationDialog } from '@/common/components/feedback'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { Button, buttonVariants } from '@/common/components/ui/button'
import { UNIT_LABELS } from '@/common/constants'
import { cn, formatCurrency, formatDate, formatNumber, todayISO } from '@/common/utils'
import { SUPPLY_TYPE_LABELS } from '@/features/billing/types/billing.types'
import { calculateDocument } from '@/features/billing/utils/gst-calculations'
import { salesOrderService } from '@/features/sales-orders/services/sales-order.service'
import { useMockDb } from '@/mocks/react'

import { quotationService } from '../services/quotation.service'
import { roundTo2 } from '@/common/utils/money'
import { PAYMENT_METHOD_LABELS } from '@/features/payments/types/payment.types'
import {
  QUOTATION_CONVERTIBLE_STATUSES,
  QUOTATION_STATUS_LABELS,
  type QuotationStatus,
} from '../types/quotation.types'

const STATUS_TONES: Record<QuotationStatus, StatusTone> = {
  draft: 'neutral',
  sent: 'info',
  accepted: 'success',
  rejected: 'danger',
  expired: 'warning',
  converted: 'success',
}

type PendingAction = 'send' | 'accept' | 'reject' | 'expire' | 'convert' | 'convert-invoice' | 'delete'

const ACTION_COPY: Record<
  PendingAction,
  { title: string; confirm: string; variant: 'default' | 'destructive' }
> = {
  send: { title: 'Mark quotation as sent?', confirm: 'Mark as sent', variant: 'default' },
  accept: { title: 'Mark quotation as accepted?', confirm: 'Mark accepted', variant: 'default' },
  reject: { title: 'Mark quotation as rejected?', confirm: 'Mark rejected', variant: 'destructive' },
  expire: { title: 'Mark quotation as expired?', confirm: 'Mark expired', variant: 'default' },
  convert: { title: 'Convert to sales order?', confirm: 'Create sales order', variant: 'default' },
  'convert-invoice': { title: 'Convert quotation to invoice?', confirm: 'Create invoice', variant: 'default' },
  delete: { title: 'Delete draft quotation?', confirm: 'Delete draft', variant: 'destructive' },
}

export interface QuotationDetailPageProps {
  quotationId: string
}

export function QuotationDetailPage({ quotationId }: QuotationDetailPageProps) {
  const router = useRouter()
  const quotation = useMockDb((state) =>
    state.quotations.find((item) => item.id === quotationId),
  )
  const customers = useMockDb((state) => state.customers)
  const settings = useMockDb((state) => state.settings)
  const salesOrders = useMockDb((state) => state.salesOrders)
  const invoices = useMockDb((state) => state.invoices)

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const today = useMemo(() => todayISO(), [])

  const totals = useMemo(
    () =>
      quotation
        ? calculateDocument(quotation.items, {
            supplyType: quotation.supplyType,
            invoiceDiscountPercent: quotation.invoiceDiscountPercent,
          })
        : null,
    [quotation],
  )

  async function runPendingAction() {
    if (!quotation || !pendingAction) return
    setIsWorking(true)
    setActionError(null)
    try {
      if (pendingAction === 'delete') {
        await quotationService.remove(quotation.id)
        router.push('/quotations')
        return
      }
      if (pendingAction === 'convert') {
        const order = await salesOrderService.createFromQuotation(quotation.id)
        setPendingAction(null)
        router.push(`/sales-orders/${order.id}`)
        return
      }
      if (pendingAction === 'convert-invoice') {
        const result = await quotationService.convertToInvoice(quotation.id)
        setPendingAction(null)
        router.push(`/invoices/${result.invoice.id}`)
        return
      }
      const statusMap: Record<'send' | 'accept' | 'reject' | 'expire', QuotationStatus> = {
        send: 'sent',
        accept: 'accepted',
        reject: 'rejected',
        expire: 'expired',
      }
      await quotationService.setStatus(quotation.id, statusMap[pendingAction])
      setPendingAction(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update quotation.')
      setPendingAction(null)
    } finally {
      setIsWorking(false)
    }
  }

  if (!quotation || !totals) {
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

  const customer = customers.find((item) => item.id === quotation.customerId)
  const convertedOrder = quotation.convertedSalesOrderId
    ? salesOrders.find((order) => order.id === quotation.convertedSalesOrderId)
    : undefined
  const convertedInvoice = convertedOrder?.invoiceId
    ? invoices.find((invoice) => invoice.id === convertedOrder.invoiceId)
    : invoices.find((invoice) => invoice.salesOrderId === convertedOrder?.id)
  const isConvertible = QUOTATION_CONVERTIBLE_STATUSES.includes(quotation.status)
  const isExpiredByDate =
    (quotation.status === 'draft' || quotation.status === 'sent' || quotation.status === 'accepted') &&
    quotation.validUntil < today

  return (
    <PageContainer>
      <div className="flex flex-col gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/quotations"
            className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <ArrowLeftIcon aria-hidden="true" className="size-4" />
            All quotations
          </Link>
          <StatusBadge tone={STATUS_TONES[quotation.status]}>
            {QUOTATION_STATUS_LABELS[quotation.status]}
          </StatusBadge>
        </div>
        <PageHeader
          title={quotation.quotationNumber}
          description={`${customer?.businessName || customer?.name || 'Unknown customer'} Â· ${quotation.placeOfSupply} Â· ${SUPPLY_TYPE_LABELS[quotation.supplyType]}`}
          actions={
            <>
              {(quotation.status === 'draft' || quotation.status === 'sent') ? (
                <Link
                  href={`/quotations/${quotation.id}/edit`}
                  className={cn(buttonVariants({ variant: 'outline' }))}
                >
                  <PencilIcon aria-hidden="true" />
                  Edit
                </Link>
              ) : null}
              {quotation.status === 'draft' ? (
                <Button type="button" variant="outline" onClick={() => setPendingAction('send')}>
                  <SendIcon aria-hidden="true" />
                  Mark as sent
                </Button>
              ) : null}
              {quotation.status === 'sent' ? (
                <>
                  <Button type="button" onClick={() => setPendingAction('accept')}>
                    <CheckCircle2Icon aria-hidden="true" />
                    Mark accepted
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setPendingAction('reject')}>
                    <XCircleIcon aria-hidden="true" />
                    Rejected
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => setPendingAction('expire')}>
                    Mark expired
                  </Button>
                </>
              ) : null}
              {isConvertible ? (
                <>
                  <Button
                    type="button"
                    variant={quotation.status === 'sent' ? 'outline' : 'default'}
                    onClick={() => setPendingAction('convert')}
                  >
                    <ArrowRightIcon aria-hidden="true" />
                    Convert to sales order
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setPendingAction('convert-invoice')}
                  >
                    <ArrowRightIcon aria-hidden="true" />
                    Convert to invoice
                  </Button>
                </>
              ) : null}
              {quotation.status === 'draft' ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Delete draft quotation"
                  onClick={() => setPendingAction('delete')}
                >
                  <Trash2Icon aria-hidden="true" />
                </Button>
              ) : null}
            </>
          }
        />
      </div>

      {actionError ? <InlineAlert tone="error" className="print:hidden">{actionError}</InlineAlert> : null}

      {isExpiredByDate ? (
        <InlineAlert tone="warning" className="print:hidden">
          This quotation passed its validity date on {formatDate(quotation.validUntil)}. Refresh the
          prices or mark it expired before converting.
        </InlineAlert>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 print:hidden">
        <StatCard label="Grand total" value={formatCurrency(totals.grandTotal)} hint={`Taxable ${formatCurrency(totals.taxableAmount)} | GST ${formatCurrency(totals.totalTax)}`} tone="primary" />
        <StatCard label="Advance received" value={formatCurrency(quotation.advance?.amount ?? 0)} hint={quotation.advance?.paymentId ? 'Recorded in payment ledger' : 'No advance recorded'} tone={quotation.advance?.amount ? 'success' : 'default'} />
        <StatCard label="Remaining balance" value={formatCurrency(Math.max(0, roundTo2(totals.grandTotal - (quotation.advance?.amount ?? 0))))} hint={`Valid until ${formatDate(quotation.validUntil)}`} tone={(quotation.advance?.amount ?? 0) > 0 ? 'warning' : 'default'} />
        <StatCard label="Status" value={<StatusBadge tone={STATUS_TONES[quotation.status]} className="text-sm">{QUOTATION_STATUS_LABELS[quotation.status]}</StatusBadge>} hint={convertedOrder ? `Sales order ${convertedOrder.orderNumber}` : 'Frontend mock workflow'} tone="default" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <PrintableSheet title="Quotation preview">
            <header className="flex flex-col gap-4 border-b border-border pb-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex flex-col gap-1">
                <p className="text-lg font-semibold text-foreground">{settings.businessName}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {settings.addressLine1}, {settings.addressLine2}
                  <br />
                  {settings.city}, {settings.state} {settings.pinCode}
                  <br />
                  GSTIN {settings.gstin} Â· {settings.phone}
                </p>
              </div>
              <div className="flex flex-col gap-1 sm:items-end sm:text-right">
                <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                  Quotation
                </p>
                <p className="text-lg font-semibold text-foreground">{quotation.quotationNumber}</p>
                <p className="text-xs text-muted-foreground">
                  Date {formatDate(quotation.quotationDate)} Â· Valid until {formatDate(quotation.validUntil)}
                </p>
                <p className="text-xs text-muted-foreground">
                  Place of supply: {quotation.placeOfSupply}
                </p>
              </div>
            </header>

            <section className="flex flex-col gap-1">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Quoted to</p>
              <p className="text-sm font-medium text-foreground">
                {customer?.businessName || customer?.name || 'Unknown customer'}
              </p>
              {customer?.businessName ? (
                <p className="text-xs text-muted-foreground">{customer.name}</p>
              ) : null}
              <p className="text-xs leading-relaxed text-muted-foreground">
                {customer?.billingAddress || [customer?.city, customer?.state, customer?.pinCode].filter(Boolean).join(', ') || 'â€”'}
              </p>
              {customer?.gstin ? (
                <p className="font-mono text-xs text-muted-foreground">GSTIN {customer.gstin}</p>
              ) : null}
            </section>

            <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead>
                <tr className="border-y border-border bg-muted/50 text-[11px] text-muted-foreground uppercase">
                  <th scope="col" className="px-2 py-2 font-medium">#</th>
                  <th scope="col" className="px-2 py-2 font-medium">Description</th>
                  <th scope="col" className="px-2 py-2 font-medium">HSN</th>
                  <th scope="col" className="px-2 py-2 text-right font-medium">Qty</th>
                  <th scope="col" className="px-2 py-2 text-right font-medium">Rate</th>
                  <th scope="col" className="px-2 py-2 text-right font-medium">Disc</th>
                  <th scope="col" className="px-2 py-2 text-right font-medium">GST</th>
                  <th scope="col" className="px-2 py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {totals.lines.map((computation, index) => (
                  <tr key={computation.line.id} className="border-b border-border align-top">
                    <td className="px-2 py-2 text-muted-foreground">{index + 1}</td>
                    <td className="px-2 py-2">
                      <p className="font-medium text-foreground">{computation.line.productName}</p>
                      <p className="text-[11px] text-muted-foreground">{computation.line.sku}</p>
                    </td>
                    <td className="px-2 py-2 text-muted-foreground">{computation.line.hsnCode}</td>
                    <td className="px-2 py-2 text-right tabular-nums whitespace-nowrap">
                      {formatNumber(computation.line.quantity)} {UNIT_LABELS[computation.line.unit]}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums">{formatCurrency(computation.line.rate)}</td>
                    <td className="px-2 py-2 text-right tabular-nums">
                      {computation.line.discountPercent > 0 ? `${formatNumber(computation.line.discountPercent)}%` : 'â€”'}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums whitespace-nowrap">
                      {formatNumber(computation.gstRate)}%
                      <br />
                      {formatCurrency(computation.totalTax)}
                    </td>
                    <td className="px-2 py-2 text-right font-medium tabular-nums whitespace-nowrap">
                      {formatCurrency(computation.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>

            <section className="flex flex-col gap-4 sm:flex-row sm:justify-between">
              <div className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                {quotation.notes ? (
                  <>
                    <p className="font-medium text-foreground">Notes</p>
                    <p>{quotation.notes}</p>
                  </>
                ) : null}
                {quotation.terms ? (
                  <>
                    <p className="mt-2 font-medium text-foreground">Terms &amp; conditions</p>
                    <p>{quotation.terms}</p>
                  </>
                ) : null}
                {quotation.advance?.amount ? (
                  <>
                    <p className="mt-2 font-medium text-foreground">Advance received</p>
                    <p>
                      {formatCurrency(quotation.advance.amount)} on {formatDate(quotation.advance.date)}
                      {quotation.advance.method ? ` via ${PAYMENT_METHOD_LABELS[quotation.advance.method]}` : ''}
                      {quotation.advance.transactionReference ? ` (Ref: ${quotation.advance.transactionReference})` : ''}.
                    </p>
                  </>
                ) : null}
              </div>
              <div className="flex w-full max-w-xs flex-col gap-1.5 text-sm">
                <div className="flex justify-between gap-4 text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-foreground">{formatCurrency(totals.subtotal)}</span>
                </div>
                {totals.itemDiscountTotal > 0 ? (
                  <div className="flex justify-between gap-4 text-muted-foreground">
                    <span>Item discounts</span>
                    <span className="tabular-nums text-foreground">âˆ’{formatCurrency(totals.itemDiscountTotal)}</span>
                  </div>
                ) : null}
                {totals.invoiceDiscountTotal > 0 ? (
                  <div className="flex justify-between gap-4 text-muted-foreground">
                    <span>Invoice discount ({formatNumber(quotation.invoiceDiscountPercent)}%)</span>
                    <span className="tabular-nums text-foreground">âˆ’{formatCurrency(totals.invoiceDiscountTotal)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between gap-4 text-muted-foreground">
                  <span>Taxable value</span>
                  <span className="tabular-nums text-foreground">{formatCurrency(totals.taxableAmount)}</span>
                </div>
                {totals.supplyType === 'intra-state' ? (
                  <>
                    <div className="flex justify-between gap-4 text-muted-foreground">
                      <span>CGST</span>
                      <span className="tabular-nums text-foreground">{formatCurrency(totals.cgstAmount)}</span>
                    </div>
                    <div className="flex justify-between gap-4 text-muted-foreground">
                      <span>SGST</span>
                      <span className="tabular-nums text-foreground">{formatCurrency(totals.sgstAmount)}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between gap-4 text-muted-foreground">
                    <span>IGST</span>
                    <span className="tabular-nums text-foreground">{formatCurrency(totals.igstAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between gap-4 text-muted-foreground">
                  <span>Round off</span>
                  <span className="tabular-nums text-foreground">{formatCurrency(totals.roundOff)}</span>
                </div>
                <div className="flex justify-between gap-4 border-t border-border pt-1.5 text-base font-semibold text-foreground">
                  <span>Grand total</span>
                  <span className="tabular-nums">{formatCurrency(totals.grandTotal)}</span>
                </div>
                {quotation.advance?.amount ? (
                  <>
                    <div className="flex justify-between gap-4 text-muted-foreground">
                      <span>Advance received</span>
                      <span className="tabular-nums text-foreground">{formatCurrency(quotation.advance.amount)}</span>
                    </div>
                    <div className="flex justify-between gap-4 font-medium text-foreground">
                      <span>Remaining estimated balance</span>
                      <span className="tabular-nums">{formatCurrency(Math.max(0, roundTo2(totals.grandTotal - quotation.advance.amount)))}</span>
                    </div>
                  </>
                ) : null}
              </div>
            </section>

            <footer className="border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
              This quotation preview is generated from mock frontend data for the customer discussion.
              Prices are subject to stock availability at the time of dispatch.
            </footer>
          </PrintableSheet>
        </div>

        <div className="flex flex-col gap-5 print:hidden">
          <FormSection title="Quotation details" contentClassName="gap-4">
            <DetailList
              className="sm:grid-cols-1 lg:grid-cols-1"
              items={[
                { term: 'Quotation number', value: quotation.quotationNumber },
                { term: 'Quotation date', value: formatDate(quotation.quotationDate) },
                { term: 'Valid until', value: formatDate(quotation.validUntil) },
                { term: 'Supply type', value: SUPPLY_TYPE_LABELS[quotation.supplyType] },
                { term: 'Status', value: QUOTATION_STATUS_LABELS[quotation.status] },
                { term: 'Advance received', value: quotation.advance?.amount ? formatCurrency(quotation.advance.amount) : 'None' },
                { term: 'Remaining estimated balance', value: formatCurrency(Math.max(0, roundTo2(totals.grandTotal - (quotation.advance?.amount ?? 0)))) },
                ...(quotation.advance?.paymentId ? [{ term: 'Advance payment', value: 'Recorded in payment ledger' }] : []),
                ...(convertedOrder
                  ? [
                      {
                        term: 'Converted sales order',
                        value: (
                          <Link href={`/sales-orders/${convertedOrder.id}`} className="text-primary hover:underline">
                            {convertedOrder.orderNumber}
                          </Link>
                        ),
                      },
                    ]
                  : []),
                ...(convertedInvoice
                  ? [
                      {
                        term: 'Converted invoice',
                        value: (
                          <Link href={`/invoices/${convertedInvoice.id}`} className="text-primary hover:underline">
                            {convertedInvoice.invoiceNumber}
                          </Link>
                        ),
                      },
                    ]
                  : []),
              ]}
            />
          </FormSection>

          {customer ? (
            <FormSection title="Customer" contentClassName="gap-3">
              <DetailList
                className="sm:grid-cols-1 lg:grid-cols-1"
                items={[
                  { term: 'Name', value: customer.businessName || customer.name },
                  { term: 'Mobile', value: customer.mobile },
                  { term: 'GSTIN', value: customer.gstin || 'Unregistered' },
                  { term: 'State', value: customer.state || 'â€”' },
                ]}
              />
              <Link
                href={`/customers/${customer.id}`}
                className={cn(buttonVariants({ variant: 'outline' }), 'justify-center')}
              >
                Open customer
              </Link>
            </FormSection>
          ) : null}
        </div>
      </div>

      <ConfirmationDialog
        open={pendingAction !== null}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null)
        }}
        title={pendingAction ? ACTION_COPY[pendingAction].title : ''}
        description={
          pendingAction === 'convert'
            ? `${quotation.quotationNumber} will be locked as converted and a confirmed sales order will be created with the same lines, discounts and GST treatment.`
            : pendingAction === 'convert-invoice'
              ? `${quotation.quotationNumber} will be converted into a confirmed sales order and an issued GST invoice. Any recorded advance will be allocated to the invoice (no duplicate payment).`
              : pendingAction === 'delete'
                ? `${quotation.quotationNumber} will be permanently removed from the mock data.`
                : pendingAction
                  ? `This updates the quotation status. The customer-facing numbers do not change.`
                  : undefined
        }
        confirmLabel={pendingAction ? ACTION_COPY[pendingAction].confirm : 'Confirm'}
        variant={pendingAction ? ACTION_COPY[pendingAction].variant : 'default'}
        isConfirming={isWorking}
        onConfirm={runPendingAction}
      />
    </PageContainer>
  )
}
