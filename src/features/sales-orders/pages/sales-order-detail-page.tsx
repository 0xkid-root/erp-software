'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  ClipboardListIcon,
  FileTextIcon,
  PencilIcon,
  ReceiptIcon,
  Trash2Icon,
  TruckIcon,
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
import { UNIT_LABELS } from '@/common/constants'
import { cn, formatCurrency, formatDate, formatNumber } from '@/common/utils'
import { SUPPLY_TYPE_LABELS } from '@/features/billing/types/billing.types'
import { calculateDocument } from '@/features/billing/utils/gst-calculations'
import { deliveryService } from '@/features/deliveries/services/delivery.service'
import { getSalesOrderAdvance } from '@/features/payments/utils/payment-selectors'
import { useMockDb } from '@/mocks/react'

import { salesOrderService } from '../services/sales-order.service'
import {
  SALES_ORDER_STATUS_LABELS,
  type SalesOrderStatus,
} from '../types/sales-order.types'
import {
  SALES_ORDER_FLOW,
  SALES_ORDER_STATUS_TONES,
} from '../utils/sales-order-status'

type PendingAction = 'confirm' | 'process' | 'cancel' | 'invoice' | 'delivery' | 'delete'

const ACTION_COPY: Record<
  PendingAction,
  { title: string; confirm: string; variant: 'default' | 'destructive' }
> = {
  confirm: { title: 'Confirm this sales order?', confirm: 'Confirm order', variant: 'default' },
  process: { title: 'Start processing this order?', confirm: 'Move to processing', variant: 'default' },
  cancel: { title: 'Cancel this sales order?', confirm: 'Cancel order', variant: 'destructive' },
  invoice: { title: 'Create GST invoice?', confirm: 'Create invoice', variant: 'default' },
  delivery: { title: 'Create delivery challan?', confirm: 'Create delivery', variant: 'default' },
  delete: { title: 'Delete draft sales order?', confirm: 'Delete draft', variant: 'destructive' },
}

export interface SalesOrderDetailPageProps {
  salesOrderId: string
}

export function SalesOrderDetailPage({ salesOrderId }: SalesOrderDetailPageProps) {
  const router = useRouter()
  const order = useMockDb((state) => state.salesOrders.find((item) => item.id === salesOrderId))
  const customers = useMockDb((state) => state.customers)
  const invoices = useMockDb((state) => state.invoices)
  const payments = useMockDb((state) => state.payments)
  const deliveries = useMockDb((state) => state.deliveries)

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const totals = useMemo(
    () =>
      order
        ? calculateDocument(order.items, {
            supplyType: order.supplyType,
            invoiceDiscountPercent: order.invoiceDiscountPercent,
          })
        : null,
    [order],
  )

  async function runPendingAction() {
    if (!order || !pendingAction) return
    setIsWorking(true)
    setActionError(null)
    try {
      if (pendingAction === 'invoice') {
        const invoice = await salesOrderService.createInvoice(order.id)
        setPendingAction(null)
        router.push(`/invoices/${invoice.id}`)
        return
      }
      if (pendingAction === 'delivery') {
        const delivery = await deliveryService.createFromSalesOrder(order.id, {
          scheduledDate: '',
          deliveryAddress: customer?.shippingAddress || customer?.billingAddress || '',
          notes: '',
        })
        setPendingAction(null)
        router.push(`/deliveries/${delivery.id}`)
        return
      }
      if (pendingAction === 'delete') {
        await salesOrderService.remove(order.id)
        router.push('/sales-orders')
        return
      }
      const nextStatus: Record<'confirm' | 'process' | 'cancel', SalesOrderStatus> = {
        confirm: 'confirmed',
        process: 'processing',
        cancel: 'cancelled',
      }
      await salesOrderService.setStatus(order.id, nextStatus[pendingAction])
      setPendingAction(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update sales order.')
      setPendingAction(null)
    } finally {
      setIsWorking(false)
    }
  }

  if (!order || !totals) {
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

  const customer = customers.find((item) => item.id === order.customerId)
  const invoice = order.invoiceId
    ? invoices.find((item) => item.id === order.invoiceId)
    : undefined
  const advanceReceived = getSalesOrderAdvance(payments, order.id)
  const balance = Math.max(0, totals.grandTotal - advanceReceived)
  const hasInvoice =
    Boolean(order.invoiceId) || invoices.some((item) => item.salesOrderId === order.id)
  const canInvoice =
    !hasInvoice &&
    ['confirmed', 'processing', 'partially-delivered', 'delivered'].includes(order.status)
  const activeDelivery = deliveries.find(
    (item) => item.salesOrderId === order.id && item.status !== 'cancelled',
  )
  const canEditOrder =
    order.status === 'draft' ||
    (order.status === 'confirmed' && !hasInvoice && !activeDelivery && advanceReceived === 0)
  const canCancelOrder =
    ['draft', 'confirmed', 'processing'].includes(order.status) &&
    !hasInvoice &&
    !activeDelivery &&
    advanceReceived === 0
  const canCreateDelivery =
    !activeDelivery &&
    ['confirmed', 'processing', 'partially-delivered'].includes(order.status)
  const currentStepIndex = SALES_ORDER_FLOW.indexOf(order.status)

  return (
    <PageContainer>
      <div className="flex flex-col gap-3">
        <Link
          href="/sales-orders"
          className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-4" />
          All sales orders
        </Link>
        <PageHeader
          title={order.orderNumber}
          description={`${customer?.businessName || customer?.name || 'Unknown customer'} Â· Ordered ${formatDate(order.orderDate)} Â· Expected ${formatDate(order.expectedDeliveryDate)}`}
          actions={
            <>
              {canEditOrder ? (
                <Link
                  href={`/sales-orders/${order.id}/edit`}
                  className={cn(buttonVariants({ variant: 'outline' }))}
                >
                  <PencilIcon aria-hidden="true" />
                  Edit
                </Link>
              ) : null}
              {order.status === 'draft' ? (
                <Button type="button" onClick={() => setPendingAction('confirm')}>
                  <CheckCircle2Icon aria-hidden="true" />
                  Confirm order
                </Button>
              ) : null}
              {order.status === 'confirmed' ? (
                <Button type="button" variant="outline" onClick={() => setPendingAction('process')}>
                  <ClipboardListIcon aria-hidden="true" />
                  Start processing
                </Button>
              ) : null}
              {canCreateDelivery ? (
                <Button type="button" variant="outline" onClick={() => setPendingAction('delivery')}>
                  <TruckIcon aria-hidden="true" />
                  Create delivery
                </Button>
              ) : null}
              {canInvoice ? (
                <Button type="button" onClick={() => setPendingAction('invoice')}>
                  <ReceiptIcon aria-hidden="true" />
                  Create invoice
                </Button>
              ) : null}
              {canCancelOrder ? (
                <Button type="button" variant="ghost" onClick={() => setPendingAction('cancel')}>
                  <XCircleIcon aria-hidden="true" />
                  Cancel
                </Button>
              ) : null}
              {order.status === 'draft' ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Delete draft order"
                  onClick={() => setPendingAction('delete')}
                >
                  <Trash2Icon aria-hidden="true" />
                </Button>
              ) : null}
            </>
          }
        />
      </div>

      {actionError ? <InlineAlert tone="error">{actionError}</InlineAlert> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Order total" value={formatCurrency(totals.grandTotal)} hint={`Taxable ${formatCurrency(totals.taxableAmount)} Â· GST ${formatCurrency(totals.totalTax)}`} tone="primary" />
        <StatCard label="Advance received" value={formatCurrency(advanceReceived)} icon={<WalletIcon />} tone="success" />
        <StatCard label="Remaining amount" value={formatCurrency(balance)} tone={balance > 0 ? 'warning' : 'success'} />
        <StatCard
          label="Order status"
          value={
            <StatusBadge tone={SALES_ORDER_STATUS_TONES[order.status]} className="text-sm">
              {SALES_ORDER_STATUS_LABELS[order.status]}
            </StatusBadge>
          }
          tone="default"
        />
      </div>

      {order.status !== 'cancelled' ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-3 rounded-xl border border-border bg-card p-4">
          {SALES_ORDER_FLOW.map((step, index) => {
            const isDone = index < currentStepIndex
            const isCurrent = index === currentStepIndex
            return (
              <div key={step} className="flex items-center gap-2">
                <span
                  className={cn(
                    'grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold',
                    isDone && 'bg-success text-success-foreground',
                    isCurrent && 'bg-primary text-primary-foreground',
                    !isDone && !isCurrent && 'bg-muted text-muted-foreground',
                  )}
                >
                  {index + 1}
                </span>
                <span
                  className={cn(
                    'text-sm',
                    isCurrent ? 'font-medium text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {SALES_ORDER_STATUS_LABELS[step]}
                </span>
                {index < SALES_ORDER_FLOW.length - 1 ? (
                  <span aria-hidden="true" className="mx-1 hidden h-px w-8 bg-border sm:block" />
                ) : null}
              </div>
            )
          })}
        </div>
      ) : (
        <InlineAlert tone="warning">
          This order is cancelled. No further deliveries or invoices can be created from it.
        </InlineAlert>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-2">
          <FormSection title="Order items" contentClassName="gap-3">
            <div className="overflow-hidden rounded-lg border border-border">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-sm">
                  <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-medium">Product</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Qty</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Rate</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Disc</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">GST</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Line total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {totals.lines.map((computation) => (
                      <tr key={computation.line.id} className="border-t border-border">
                        <td className="px-3 py-2">
                          <p className="font-medium text-foreground">{computation.line.productName}</p>
                          <p className="text-xs text-muted-foreground">
                            {computation.line.sku} Â· HSN {computation.line.hsnCode}
                          </p>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">
                          {formatNumber(computation.line.quantity)} {UNIT_LABELS[computation.line.unit]}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(computation.line.rate)}</td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {computation.line.discountPercent > 0 ? `${formatNumber(computation.line.discountPercent)}%` : 'â€”'}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">
                          {formatNumber(computation.gstRate)}% Â· {formatCurrency(computation.totalTax)}
                        </td>
                        <td className="px-3 py-2 text-right font-medium tabular-nums whitespace-nowrap">
                          {formatCurrency(computation.lineTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <dl className="ml-auto flex w-full max-w-sm flex-col gap-1.5 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Subtotal</dt><dd className="tabular-nums">{formatCurrency(totals.subtotal)}</dd></div>
              {totals.itemDiscountTotal > 0 ? (
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Item discounts</dt><dd className="tabular-nums">âˆ’{formatCurrency(totals.itemDiscountTotal)}</dd></div>
              ) : null}
              {totals.invoiceDiscountTotal > 0 ? (
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Invoice discount</dt><dd className="tabular-nums">âˆ’{formatCurrency(totals.invoiceDiscountTotal)}</dd></div>
              ) : null}
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Taxable value</dt><dd className="tabular-nums">{formatCurrency(totals.taxableAmount)}</dd></div>
              {totals.supplyType === 'intra-state' ? (
                <>
                  <div className="flex justify-between gap-4"><dt className="text-muted-foreground">CGST</dt><dd className="tabular-nums">{formatCurrency(totals.cgstAmount)}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-muted-foreground">SGST</dt><dd className="tabular-nums">{formatCurrency(totals.sgstAmount)}</dd></div>
                </>
              ) : (
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">IGST</dt><dd className="tabular-nums">{formatCurrency(totals.igstAmount)}</dd></div>
              )}
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Round off</dt><dd className="tabular-nums">{formatCurrency(totals.roundOff)}</dd></div>
              <div className="flex justify-between gap-4 border-t border-border pt-1.5 text-base font-semibold"><dt>Grand total</dt><dd className="tabular-nums">{formatCurrency(totals.grandTotal)}</dd></div>
              <div className="flex justify-between gap-4 text-xs text-muted-foreground"><dt>Advance received</dt><dd className="tabular-nums">{formatCurrency(advanceReceived)}</dd></div>
              <div className="flex justify-between gap-4 font-medium"><dt>Remaining amount</dt><dd className="tabular-nums">{formatCurrency(balance)}</dd></div>
            </dl>
          </FormSection>

          {order.notes || order.terms ? (
            <FormSection title="Notes & terms">
              <DetailList
                items={[
                  { term: 'Notes', value: order.notes || 'â€”' },
                  { term: 'Terms', value: order.terms || 'â€”' },
                ]}
              />
            </FormSection>
          ) : null}
        </div>

        <div className="flex flex-col gap-5">
          <FormSection title="Order details" contentClassName="gap-4">
            <DetailList
              className="sm:grid-cols-1 lg:grid-cols-1"
              items={[
                { term: 'Order number', value: order.orderNumber },
                { term: 'Order date', value: formatDate(order.orderDate) },
                { term: 'Expected delivery', value: formatDate(order.expectedDeliveryDate) },
                { term: 'Place of supply', value: order.placeOfSupply },
                { term: 'Supply type', value: SUPPLY_TYPE_LABELS[order.supplyType] },
                ...(order.quotationNumber
                  ? [
                      {
                        term: 'Reference quotation',
                        value: order.quotationId ? (
                          <Link href={`/quotations/${order.quotationId}`} className="text-primary hover:underline">
                            {order.quotationNumber}
                          </Link>
                        ) : (
                          order.quotationNumber
                        ),
                      },
                    ]
                  : []),
                ...(invoice
                  ? [
                      {
                        term: 'Invoice',
                        value: (
                          <Link href={`/invoices/${invoice.id}`} className="text-primary hover:underline">
                            {invoice.invoiceNumber}
                          </Link>
                        ),
                      },
                    ]
                  : []),
                ...(activeDelivery
                  ? [
                      {
                        term: 'Delivery',
                        value: (
                          <Link href={`/deliveries/${activeDelivery.id}`} className="text-primary hover:underline">
                            {activeDelivery.deliveryNumber}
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
                  { term: 'Delivery address', value: customer.shippingAddress || customer.billingAddress || 'â€”' },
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

          {order.quotationNumber && order.quotationId ? (
            <Link
              href={`/quotations/${order.quotationId}`}
              className={cn(buttonVariants({ variant: 'outline' }), 'justify-center')}
            >
              <FileTextIcon aria-hidden="true" />
              View reference quotation
            </Link>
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
          pendingAction === 'invoice'
            ? `A GST invoice will be created for ${order.orderNumber} with the same lines and GST treatment, and linked back to the order.`
            : pendingAction === 'delivery'
              ? `A delivery challan will be created for ${order.orderNumber} with its pending lines. You can dispatch and record partial deliveries on the challan.`
            : pendingAction === 'delete'
              ? `${order.orderNumber} will be permanently removed from the mock data.`
              : pendingAction
                ? 'The order will move to the next allowed status in the fulfilment flow.'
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
