'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeftIcon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'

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
import { calculateDocument, roundTo2 } from '@/features/billing/utils/gst-calculations'
import { PAYMENT_METHOD_LABELS } from '@/features/payments/types/payment.types'
import { getPartyPayments } from '@/features/payments/utils/payment-selectors'
import { useMockDb } from '@/mocks/react'

import { supplierService } from '../services/supplier.service'

const PURCHASE_STATUS_TONES: Record<string, StatusTone> = {
  draft: 'neutral',
  unpaid: 'info',
  'partially-paid': 'warning',
  paid: 'success',
  cancelled: 'neutral',
}

const PURCHASE_STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  unpaid: 'Unpaid',
  'partially-paid': 'Partially Paid',
  paid: 'Paid',
  cancelled: 'Cancelled',
}

export interface SupplierDetailPageProps {
  supplierId: string
}

export function SupplierDetailPage({ supplierId }: SupplierDetailPageProps) {
  const router = useRouter()
  const supplier = useMockDb((state) => state.suppliers.find((item) => item.id === supplierId))
  const purchases = useMockDb((state) => state.purchases)
  const payments = useMockDb((state) => state.payments)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const purchaseHistory = useMemo(
    () =>
      purchases
        .filter((purchase) => purchase.supplierId === supplierId)
        .map((purchase) => {
          const totals = calculateDocument(purchase.items, {
            supplyType: purchase.supplyType,
            invoiceDiscountPercent: purchase.invoiceDiscountPercent,
          })
          const paidAmount = roundTo2(
            getPartyPayments(payments, supplierId)
              .filter(
                (payment) =>
                  payment.direction === 'made' &&
                  payment.referenceType === 'purchase' &&
                  payment.referenceId === purchase.id,
              )
              .reduce((sum, payment) => sum + payment.amount, 0),
          )
          const balanceAmount = Math.max(0, roundTo2(totals.grandTotal - paidAmount))
          const paymentStatus =
            purchase.status === 'draft'
              ? 'draft'
              : purchase.status === 'cancelled'
                ? 'cancelled'
                : balanceAmount <= 0
                  ? 'paid'
                  : paidAmount > 0
                    ? 'partially-paid'
                    : 'unpaid'
          return { ...purchase, totals, paidAmount, balanceAmount, paymentStatus }
        })
        .sort((a, b) => b.purchaseDate.localeCompare(a.purchaseDate)),
    [purchases, payments, supplierId],
  )

  const supplierPayments = useMemo(
    () =>
      getPartyPayments(payments, supplierId)
        .filter((payment) => payment.direction === 'made')
        .sort((a, b) => b.date.localeCompare(a.date)),
    [payments, supplierId],
  )

  async function handleDelete() {
    setIsDeleting(true)
    setActionError(null)
    try {
      await supplierService.remove(supplierId)
      router.push('/suppliers')
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to delete supplier.')
      setConfirmOpen(false)
    } finally {
      setIsDeleting(false)
    }
  }

  if (!supplier) {
    return (
      <PageContainer>
        <PageHeader
          title="Supplier not found"
          description="The supplier may have been deleted, or the page was reloaded which restores the mock data."
        />
        <div>
          <Link href="/suppliers" className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Back to suppliers
          </Link>
        </div>
      </PageContainer>
    )
  }

  const confirmedPurchases = purchaseHistory.filter((purchase) => purchase.status === 'confirmed')
  const totalPurchases = confirmedPurchases.reduce((sum, purchase) => sum + purchase.totals.grandTotal, 0)
  const outstandingPayable =
    supplier.openingBalance +
    confirmedPurchases.reduce((sum, purchase) => sum + purchase.balanceAmount, 0)

  return (
    <PageContainer>
      <div className="flex flex-col gap-3">
        <Link
          href="/suppliers"
          className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-4" />
          All suppliers
        </Link>
        <PageHeader
          title={supplier.name}
          description={`${supplier.contactPerson} · ${supplier.mobile} · ${supplier.city}, ${supplier.state}`}
          actions={
            <>
              <Link
                href={`/purchases/new?supplierId=${supplier.id}`}
                className={cn(buttonVariants())}
              >
                <PlusIcon aria-hidden="true" />
                Record purchase
              </Link>
              <Link
                href={`/suppliers/${supplier.id}/edit`}
                className={cn(buttonVariants({ variant: 'outline' }))}
              >
                <PencilIcon aria-hidden="true" />
                Edit
              </Link>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Delete supplier"
                onClick={() => setConfirmOpen(true)}
              >
                <Trash2Icon aria-hidden="true" />
              </Button>
            </>
          }
        />
      </div>

      {actionError ? <InlineAlert tone="error">{actionError}</InlineAlert> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total purchases" value={formatCurrency(totalPurchases, { fractionDigits: 0 })} hint={`${confirmedPurchases.length} confirmed bills`} tone="primary" />
        <StatCard label="Outstanding payable" value={formatCurrency(outstandingPayable, { fractionDigits: 0 })} hint={`Includes opening balance ${formatCurrency(supplier.openingBalance, { fractionDigits: 0 })}`} tone={outstandingPayable > 0 ? 'warning' : 'success'} />
        <StatCard label="Payment terms" value={`${supplier.paymentTermsDays} days`} tone="default" />
        <StatCard label="Payments made" value={formatCurrency(supplierPayments.reduce((sum, payment) => sum + payment.amount, 0), { fractionDigits: 0 })} hint={`${supplierPayments.length} entries`} tone="default" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <FormSection title="Supplier details" className="lg:col-span-2">
          <DetailList
            items={[
              { term: 'Supplier name', value: supplier.name },
              { term: 'Contact person', value: supplier.contactPerson },
              { term: 'Mobile', value: supplier.mobile },
              { term: 'Email', value: supplier.email || '—' },
              { term: 'GSTIN', value: <span className="font-mono">{supplier.gstin}</span> },
              {
                term: 'Status',
                value: (
                  <StatusBadge tone={supplier.status === 'active' ? 'success' : 'neutral'}>
                    {supplier.status === 'active' ? 'Active' : 'Inactive'}
                  </StatusBadge>
                ),
              },
              { term: 'Address', value: supplier.address, fullWidth: true },
              { term: 'City', value: supplier.city },
              { term: 'State', value: supplier.state },
              { term: 'PIN code', value: supplier.pinCode },
              { term: 'Notes', value: supplier.notes || '—', fullWidth: true },
            ]}
          />
        </FormSection>

        <FormSection title="Account position">
          <DetailList
            className="sm:grid-cols-1 lg:grid-cols-1"
            items={[
              { term: 'Opening balance', value: formatCurrency(supplier.openingBalance) },
              { term: 'Confirmed purchases', value: formatCurrency(totalPurchases) },
              { term: 'Payments made', value: formatCurrency(supplierPayments.reduce((sum, payment) => sum + payment.amount, 0)) },
              { term: 'Outstanding payable', value: formatCurrency(outstandingPayable) },
              { term: 'Supplier since', value: formatDate(supplier.createdAt) },
            ]}
          />
          <Link
            href={`/payments/new?direction=made&supplierId=${supplier.id}`}
            className={cn(buttonVariants({ variant: 'outline' }), 'justify-center')}
          >
            Record supplier payment
          </Link>
        </FormSection>
      </div>

      <FormSection
        title="Purchase history"
        description="Purchase bills with the payable balance on each bill."
        contentClassName="gap-3"
      >
        {purchaseHistory.length === 0 ? (
          <p className="text-sm text-muted-foreground">No purchase bills recorded for this supplier yet.</p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">Purchase</th>
                    <th scope="col" className="px-3 py-2 font-medium">Supplier invoice</th>
                    <th scope="col" className="px-3 py-2 font-medium">Date</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">Total</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">Balance</th>
                    <th scope="col" className="px-3 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {purchaseHistory.map((purchase) => (
                    <tr key={purchase.id} className="border-t border-border">
                      <td className="px-3 py-2">
                        <Link href={`/purchases/${purchase.id}`} className="font-medium text-primary outline-none hover:underline">
                          {purchase.purchaseNumber}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">{purchase.supplierInvoiceNumber || '—'}</td>
                      <td className="px-3 py-2 text-muted-foreground">{formatDate(purchase.purchaseDate)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(purchase.totals.grandTotal)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatCurrency(purchase.balanceAmount)}</td>
                      <td className="px-3 py-2">
                        <StatusBadge tone={PURCHASE_STATUS_TONES[purchase.paymentStatus] ?? 'neutral'}>
                          {PURCHASE_STATUS_LABELS[purchase.paymentStatus]}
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

      <FormSection title="Payment history" contentClassName="gap-3">
        {supplierPayments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No payments made to this supplier yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {supplierPayments.map((payment) => (
              <li key={payment.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                <div className="flex min-w-0 flex-col">
                  <span className="font-medium text-foreground">{payment.paymentNumber}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(payment.date)} · {PAYMENT_METHOD_LABELS[payment.method]}
                    {payment.referenceNumber ? ` · ${payment.referenceNumber}` : ''}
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

      <ConfirmationDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete supplier?"
        description={`${supplier.name} will be removed. Suppliers with purchase bills or payments cannot be deleted.`}
        confirmLabel="Delete supplier"
        variant="destructive"
        isConfirming={isDeleting}
        onConfirm={handleDelete}
      />
    </PageContainer>
  )
}
