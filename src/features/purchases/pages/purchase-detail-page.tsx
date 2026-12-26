'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  PackageCheckIcon,
  PencilIcon,
  Trash2Icon,
  WalletIcon,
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
import { PAYMENT_METHOD_LABELS } from '@/features/payments/types/payment.types'
import { getPurchasePayments } from '@/features/payments/utils/payment-selectors'
import { useMockDb } from '@/mocks/react'

import { purchaseService } from '../services/purchase.service'
import {
  buildPurchaseView,
  PURCHASE_PAYMENT_STATUS_LABELS,
  PURCHASE_PAYMENT_STATUS_TONES,
} from '../utils/purchase-views'

export interface PurchaseDetailPageProps {
  purchaseId: string
}

export function PurchaseDetailPage({ purchaseId }: PurchaseDetailPageProps) {
  const router = useRouter()
  const purchases = useMockDb((state) => state.purchases)
  const suppliers = useMockDb((state) => state.suppliers)
  const payments = useMockDb((state) => state.payments)
  const warehouses = useMockDb((state) => state.warehouses)

  const [pendingAction, setPendingAction] = useState<'confirm' | 'delete' | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const view = useMemo(() => {
    const purchase = purchases.find((item) => item.id === purchaseId)
    return purchase ? buildPurchaseView(purchase, suppliers, payments) : null
  }, [purchases, suppliers, payments, purchaseId])

  const purchasePayments = useMemo(
    () => getPurchasePayments(payments, purchaseId).sort((a, b) => b.date.localeCompare(a.date)),
    [payments, purchaseId],
  )

  async function runPendingAction() {
    if (!pendingAction) return
    setIsWorking(true)
    setActionError(null)
    try {
      if (pendingAction === 'confirm') {
        await purchaseService.confirm(purchaseId)
      } else {
        await purchaseService.remove(purchaseId)
        router.push('/purchases')
        return
      }
      setPendingAction(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update purchase.')
      setPendingAction(null)
    } finally {
      setIsWorking(false)
    }
  }

  if (!view) {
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

  const supplier = suppliers.find((item) => item.id === view.supplierId)
  const primaryWarehouse = warehouses.find((warehouse) => warehouse.isPrimary)
  const canRecordPayment = view.status === 'confirmed' && view.balanceAmount > 0

  return (
    <PageContainer>
      <div className="flex flex-col gap-3">
        <Link
          href="/purchases"
          className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-4" />
          All purchases
        </Link>
        <PageHeader
          title={view.purchaseNumber}
          description={`${view.supplierName} · ${formatDate(view.purchaseDate)}${view.supplierInvoiceNumber ? ` · Supplier bill ${view.supplierInvoiceNumber}` : ''}`}
          actions={
            <>
              {view.status === 'draft' ? (
                <>
                  <Link
                    href={`/purchases/${view.id}/edit`}
                    className={cn(buttonVariants({ variant: 'outline' }))}
                  >
                    <PencilIcon aria-hidden="true" />
                    Edit draft
                  </Link>
                  <Button type="button" onClick={() => setPendingAction('confirm')}>
                    <CheckCircle2Icon aria-hidden="true" />
                    Confirm &amp; add stock
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Delete draft purchase"
                    onClick={() => setPendingAction('delete')}
                  >
                    <Trash2Icon aria-hidden="true" />
                  </Button>
                </>
              ) : null}
              {canRecordPayment ? (
                <Link
                  href={`/payments/new?direction=made&purchaseId=${view.id}&supplierId=${view.supplierId}`}
                  className={cn(buttonVariants())}
                >
                  <WalletIcon aria-hidden="true" />
                  Record payment
                </Link>
              ) : null}
            </>
          }
        />
      </div>

      {actionError ? <InlineAlert tone="error">{actionError}</InlineAlert> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Purchase total" value={formatCurrency(view.totals.grandTotal)} hint={`Taxable ${formatCurrency(view.totals.taxableAmount)} · GST ${formatCurrency(view.totals.totalTax)}`} tone="primary" />
        <StatCard label="Paid to supplier" value={formatCurrency(view.paidAmount)} hint={`${purchasePayments.length} payment(s)`} tone="success" />
        <StatCard label="Balance payable" value={formatCurrency(view.balanceAmount)} tone={view.balanceAmount > 0 && view.status === 'confirmed' ? 'warning' : 'default'} />
        <StatCard
          label="Purchase status"
          value={
            <StatusBadge tone={PURCHASE_PAYMENT_STATUS_TONES[view.paymentStatus]} className="text-sm">
              {PURCHASE_PAYMENT_STATUS_LABELS[view.paymentStatus]}
            </StatusBadge>
          }
          hint={
            view.stockApplied
              ? `Stock added to ${primaryWarehouse?.name ?? 'primary warehouse'}`
              : view.status === 'draft'
                ? 'Stock not received yet'
                : 'Stock applied'
          }
          tone={view.stockApplied ? 'success' : 'default'}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-2">
          <FormSection title="Purchase items" contentClassName="gap-3">
            <div className="overflow-hidden rounded-lg border border-border">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-sm">
                  <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-medium">Product</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Qty</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Purchase rate</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Disc</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">GST</th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">Line total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {view.totals.lines.map((computation) => (
                      <tr key={computation.line.id} className="border-t border-border">
                        <td className="px-3 py-2">
                          <p className="font-medium text-foreground">{computation.line.productName}</p>
                          <p className="text-xs text-muted-foreground">
                            {computation.line.sku} · HSN {computation.line.hsnCode}
                          </p>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">
                          {formatNumber(computation.line.quantity)} {UNIT_LABELS[computation.line.unit]}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(computation.line.rate)}</td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {computation.line.discountPercent > 0 ? `${formatNumber(computation.line.discountPercent)}%` : '—'}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">
                          {formatNumber(computation.gstRate)}% · {formatCurrency(computation.totalTax)}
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
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Subtotal</dt><dd className="tabular-nums">{formatCurrency(view.totals.subtotal)}</dd></div>
              {view.totals.itemDiscountTotal > 0 ? (
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Item discounts</dt><dd className="tabular-nums">−{formatCurrency(view.totals.itemDiscountTotal)}</dd></div>
              ) : null}
              {view.totals.invoiceDiscountTotal > 0 ? (
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Invoice discount</dt><dd className="tabular-nums">−{formatCurrency(view.totals.invoiceDiscountTotal)}</dd></div>
              ) : null}
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Taxable value</dt><dd className="tabular-nums">{formatCurrency(view.totals.taxableAmount)}</dd></div>
              {view.totals.supplyType === 'intra-state' ? (
                <>
                  <div className="flex justify-between gap-4"><dt className="text-muted-foreground">CGST</dt><dd className="tabular-nums">{formatCurrency(view.totals.cgstAmount)}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-muted-foreground">SGST</dt><dd className="tabular-nums">{formatCurrency(view.totals.sgstAmount)}</dd></div>
                </>
              ) : (
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">IGST</dt><dd className="tabular-nums">{formatCurrency(view.totals.igstAmount)}</dd></div>
              )}
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Round off</dt><dd className="tabular-nums">{formatCurrency(view.totals.roundOff)}</dd></div>
              <div className="flex justify-between gap-4 border-t border-border pt-1.5 text-base font-semibold"><dt>Grand total</dt><dd className="tabular-nums">{formatCurrency(view.totals.grandTotal)}</dd></div>
              <div className="flex justify-between gap-4 text-xs text-muted-foreground"><dt>Paid</dt><dd className="tabular-nums">{formatCurrency(view.paidAmount)}</dd></div>
              <div className="flex justify-between gap-4 font-medium"><dt>Balance payable</dt><dd className="tabular-nums">{formatCurrency(view.balanceAmount)}</dd></div>
            </dl>
          </FormSection>

          <FormSection title="Payments made" contentClassName="gap-3">
            {purchasePayments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No payments recorded against this purchase yet.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {purchasePayments.map((payment) => (
                  <li key={payment.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                    <div className="flex min-w-0 flex-col">
                      <span className="text-sm font-medium text-foreground">{payment.paymentNumber}</span>
                      <span className="text-xs text-muted-foreground">
                        {formatDate(payment.date)} · {PAYMENT_METHOD_LABELS[payment.method]}
                        {payment.transactionReference ? ` · ${payment.transactionReference}` : ''}
                      </span>
                    </div>
                    <span className="shrink-0 text-sm font-medium tabular-nums text-destructive">
                      −{formatCurrency(payment.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </FormSection>
        </div>

        <div className="flex flex-col gap-5">
          <FormSection title="Purchase details" contentClassName="gap-4">
            <DetailList
              className="sm:grid-cols-1 lg:grid-cols-1"
              items={[
                { term: 'Purchase number', value: view.purchaseNumber },
                { term: 'Supplier bill number', value: view.supplierInvoiceNumber || '—' },
                { term: 'Purchase date', value: formatDate(view.purchaseDate) },
                { term: 'Supplier state', value: view.placeOfSupply },
                { term: 'Supply type', value: SUPPLY_TYPE_LABELS[view.supplyType] },
                {
                  term: 'Stock impact',
                  value: view.stockApplied ? (
                    <span className="inline-flex items-center gap-1.5">
                      <PackageCheckIcon aria-hidden="true" className="size-4 text-success" />
                      Added to {primaryWarehouse?.name ?? 'primary warehouse'}
                    </span>
                  ) : (
                    'Not applied — confirm the purchase to receive stock'
                  ),
                },
                { term: 'Notes', value: view.notes || '—' },
              ]}
            />
          </FormSection>

          {supplier ? (
            <FormSection title="Supplier" contentClassName="gap-3">
              <DetailList
                className="sm:grid-cols-1 lg:grid-cols-1"
                items={[
                  { term: 'Name', value: supplier.name },
                  { term: 'Contact', value: `${supplier.contactPerson} · ${supplier.mobile}` },
                  { term: 'GSTIN', value: <span className="font-mono">{supplier.gstin}</span> },
                  { term: 'Location', value: `${supplier.city}, ${supplier.state}` },
                ]}
              />
              <Link href={`/suppliers/${supplier.id}`} className={cn(buttonVariants({ variant: 'outline' }), 'justify-center')}>
                Open supplier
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
        title={pendingAction === 'confirm' ? 'Confirm this purchase?' : 'Delete draft purchase?'}
        description={
          pendingAction === 'confirm'
            ? `${view.purchaseNumber} will be locked and its quantities will be added to the ${primaryWarehouse?.name ?? 'primary warehouse'} stock lots with purchase movement entries.`
            : `${view.purchaseNumber} will be permanently removed from the mock data.`
        }
        confirmLabel={pendingAction === 'confirm' ? 'Confirm & add stock' : 'Delete draft'}
        variant={pendingAction === 'delete' ? 'destructive' : 'default'}
        isConfirming={isWorking}
        onConfirm={runPendingAction}
      />
    </PageContainer>
  )
}
