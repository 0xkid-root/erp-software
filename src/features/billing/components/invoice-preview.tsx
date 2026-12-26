'use client'

import { PrintableSheet } from '@/common/components/data'
import { UNIT_LABELS } from '@/common/constants'
import { formatCurrency, formatDate, formatNumber } from '@/common/utils'
import { getPaymentAccount } from '@/config/payment-accounts'
import type { Customer } from '@/features/customers/types/customer.types'
import {
  PAYMENT_METHOD_LABELS,
  type Payment,
} from '@/features/payments/types/payment.types'
import type { BusinessSettings } from '@/features/settings/types/settings.types'

import { SUPPLY_TYPE_LABELS, type InvoiceView } from '../types/billing.types'
import { INVOICE_PAYMENT_STATUS_LABELS } from '../utils/invoice-views'

export interface InvoicePreviewProps {
  invoice: InvoiceView
  customer?: Customer
  settings: BusinessSettings
  payments?: readonly Payment[]
}

/** Clean A4 invoice preview. PDF generation is not implemented; use print. */
export function InvoicePreview({ invoice, customer, settings, payments = [] }: InvoicePreviewProps) {
  const totals = invoice.totals
  const isIntraState = totals.supplyType === 'intra-state'
  const customerAddress =
    customer?.billingAddress ||
    [customer?.city, customer?.state, customer?.pinCode].filter(Boolean).join(', ') ||
    '—'
  const orderedPayments = [...payments].sort(
    (a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt),
  )

  return (
    <PrintableSheet title="Invoice preview">
      <header className="flex flex-col gap-4 border-b border-border pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-lg font-semibold text-foreground">{settings.businessName}</p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {settings.addressLine1}, {settings.addressLine2}
            <br />
            {settings.city}, {settings.state} {settings.pinCode}
            <br />
            GSTIN {settings.gstin} · {settings.phone}
          </p>
        </div>
        <div className="flex flex-col gap-1 sm:items-end sm:text-right">
          <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
            Tax Invoice
          </p>
          <p className="text-lg font-semibold text-foreground">{invoice.invoiceNumber}</p>
          <p className="text-xs text-muted-foreground">
            Invoice date {formatDate(invoice.invoiceDate)} · Due {formatDate(invoice.dueDate)}
          </p>
          <p className="text-xs text-muted-foreground">
            Place of supply: {invoice.placeOfSupply} · {SUPPLY_TYPE_LABELS[totals.supplyType]}
          </p>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Bill to</p>
          <p className="text-sm font-medium text-foreground">
            {customer?.businessName || customer?.name || invoice.customerName}
          </p>
          {customer?.businessName ? (
            <p className="text-xs text-muted-foreground">{customer.name}</p>
          ) : null}
          <p className="text-xs leading-relaxed text-muted-foreground">{customerAddress}</p>
          {customer?.mobile ? <p className="text-xs text-muted-foreground">{customer.mobile}</p> : null}
          {invoice.customerGstin ? (
            <p className="font-mono text-xs text-muted-foreground">GSTIN {invoice.customerGstin}</p>
          ) : (
            <p className="text-xs text-muted-foreground">Unregistered / walk-in customer</p>
          )}
        </div>
        {invoice.salesOrderId ? (
          <div className="flex flex-col gap-1 sm:items-end sm:text-right">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Reference</p>
            <p className="text-sm text-foreground">Sales order linked</p>
          </div>
        ) : null}
      </section>

      <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-xs">
        <thead>
          <tr className="border-y border-border bg-muted/50 text-[11px] text-muted-foreground uppercase">
            <th scope="col" className="px-2 py-2 font-medium">#</th>
            <th scope="col" className="px-2 py-2 font-medium">Description</th>
            <th scope="col" className="px-2 py-2 font-medium">HSN</th>
            <th scope="col" className="px-2 py-2 text-right font-medium">Qty</th>
            <th scope="col" className="px-2 py-2 text-right font-medium">Rate</th>
            <th scope="col" className="px-2 py-2 text-right font-medium">Disc</th>
            <th scope="col" className="px-2 py-2 text-right font-medium">Taxable</th>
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
              <td className="px-2 py-2 text-right tabular-nums">
                {formatCurrency(computation.line.rate)}
              </td>
              <td className="px-2 py-2 text-right tabular-nums">
                {computation.line.discountPercent > 0
                  ? `${formatNumber(computation.line.discountPercent)}%`
                  : '—'}
              </td>
              <td className="px-2 py-2 text-right tabular-nums">
                {formatCurrency(computation.taxableAmount)}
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
          {invoice.notes ? (
            <>
              <p className="font-medium text-foreground">Notes</p>
              <p>{invoice.notes}</p>
            </>
          ) : null}
          {invoice.terms ? (
            <>
              <p className="mt-2 font-medium text-foreground">Terms &amp; conditions</p>
              <p>{invoice.terms}</p>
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
              <span className="tabular-nums text-foreground">−{formatCurrency(totals.itemDiscountTotal)}</span>
            </div>
          ) : null}
          {totals.invoiceDiscountTotal > 0 ? (
            <div className="flex justify-between gap-4 text-muted-foreground">
              <span>Invoice discount ({formatNumber(invoice.invoiceDiscountPercent)}%)</span>
              <span className="tabular-nums text-foreground">−{formatCurrency(totals.invoiceDiscountTotal)}</span>
            </div>
          ) : null}
          <div className="flex justify-between gap-4 text-muted-foreground">
            <span>Taxable value</span>
            <span className="tabular-nums text-foreground">{formatCurrency(totals.taxableAmount)}</span>
          </div>
          {isIntraState ? (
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
          <div className="flex justify-between gap-4 text-xs text-muted-foreground">
            <span>Amount received</span>
            <span className="tabular-nums text-foreground">{formatCurrency(invoice.paidAmount)}</span>
          </div>
          <div className="flex justify-between gap-4 text-sm font-medium text-foreground">
            <span>Balance due</span>
            <span className="tabular-nums">{formatCurrency(invoice.balanceAmount)}</span>
          </div>
          <div className="flex justify-between gap-4 border-t border-border pt-1.5 text-xs text-muted-foreground">
            <span>Payment status</span>
            <span className="font-medium text-foreground">
              {INVOICE_PAYMENT_STATUS_LABELS[invoice.paymentStatus]}
            </span>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-2 border-t border-border pt-4">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Payment details
        </p>
        {orderedPayments.length === 0 ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            No payments recorded. Full balance of {formatCurrency(invoice.balanceAmount)} is
            outstanding.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-xs">
              <caption className="sr-only">Payments received against this invoice</caption>
              <thead>
                <tr className="border-b border-border text-[11px] text-muted-foreground uppercase">
                  <th scope="col" className="py-1.5 pr-2 font-medium">Date</th>
                  <th scope="col" className="px-2 py-1.5 font-medium">Method</th>
                  <th scope="col" className="px-2 py-1.5 font-medium">Reference ID</th>
                  <th scope="col" className="py-1.5 pl-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {orderedPayments.map((payment) => (
                  <tr key={payment.id} className="border-b border-border align-top last:border-0">
                    <td className="py-1.5 pr-2 whitespace-nowrap text-muted-foreground">
                      {formatDate(payment.date)}
                    </td>
                    <td className="px-2 py-1.5">
                      <span className="block text-foreground">
                        {PAYMENT_METHOD_LABELS[payment.method]}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {getPaymentAccount(payment.accountId)?.name ?? 'Unassigned account'}
                      </span>
                    </td>
                    <td className="px-2 py-1.5 text-muted-foreground">
                      {payment.transactionReference || '—'}
                    </td>
                    <td className="py-1.5 pl-2 text-right font-medium tabular-nums whitespace-nowrap text-foreground">
                      {formatCurrency(payment.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <footer className="flex flex-col gap-6 border-t border-border pt-4 text-xs text-muted-foreground sm:flex-row sm:items-end sm:justify-between">
        <p className="max-w-md leading-relaxed">
          This invoice preview is generated from mock frontend data. It is not a legally compliant
          PDF and no backend GST filing exists yet. Amount paid and balance due reflect the payments
          recorded at the time of printing.
        </p>
        <p className="sm:text-right">
          For {settings.businessName}
          <br />
          <span className="mt-6 inline-block border-t border-border pt-1">Authorised signatory</span>
        </p>
      </footer>
    </PrintableSheet>
  )
}
