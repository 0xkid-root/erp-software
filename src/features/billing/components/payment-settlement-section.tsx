'use client'

import type { KeyboardEvent } from 'react'
import { PlusIcon, Trash2Icon } from 'lucide-react'

import { FormSection, InlineAlert, StatusBadge } from '@/common/components/data'
import { Field } from '@/common/components/forms'
import { Button } from '@/common/components/ui/button'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { Textarea } from '@/common/components/ui/textarea'
import { formatCurrency, formatDate } from '@/common/utils'
import { roundTo2, sumMoney } from '@/common/utils/money'
import {
  getDefaultPaymentAccountId,
  getPaymentAccount,
  PAYMENT_ACCOUNTS,
} from '@/config/payment-accounts'
import {
  PAYMENT_METHOD_LABELS,
  type PaymentMethod,
  type StagedInvoicePayment,
} from '@/features/payments/types/payment.types'
import {
  calculatePaymentSettlement,
  getPaymentExcess,
  hasPendingPaymentEntry,
  parsePaymentEntryAmount,
  PAYMENT_SETTLEMENT_LABELS,
  PAYMENT_SETTLEMENT_TONES,
  type PaymentEntryErrors,
  type PaymentEntryValues,
} from '@/features/payments/utils/payment-settlement'

export interface PaymentSettlementSectionProps {
  invoiceTotal: number
  stagedPayments: readonly StagedInvoicePayment[]
  entry: PaymentEntryValues
  entryErrors: PaymentEntryErrors
  onEntryChange: (patch: Partial<PaymentEntryValues>) => void
  onAddPayment: () => void
  onRemovePayment: (paymentId: string) => void
  disabled?: boolean
}

/**
 * Payment details & settlement for the invoice form. The entry is controlled
 * by the invoice form so the value typed in "Amount received" can be posted
 * with the invoice even when the merchant saves without clicking Add payment.
 * Staged receipts post to the shared payment ledger once the invoice is issued.
 */
export function PaymentSettlementSection({
  invoiceTotal,
  stagedPayments,
  entry,
  entryErrors,
  onEntryChange,
  onAddPayment,
  onRemovePayment,
  disabled = false,
}: PaymentSettlementSectionProps) {
  const stagedReceived = sumMoney(stagedPayments.map((payment) => payment.amount))
  const stagedSettlement = calculatePaymentSettlement(invoiceTotal, stagedReceived)
  const pendingAmount = parsePaymentEntryAmount(entry)
  const pendingContribution = pendingAmount !== null && pendingAmount > 0 ? pendingAmount : 0
  const settlement = calculatePaymentSettlement(
    invoiceTotal,
    roundTo2(stagedReceived + pendingContribution),
  )
  const excess = getPaymentExcess(invoiceTotal, settlement.totalReceived)
  const isStagedSettled = stagedSettlement.remainingBalance <= 0
  const hasPendingEntry = hasPendingPaymentEntry(entry)
  const orderedPayments = [...stagedPayments].sort((a, b) => a.date.localeCompare(b.date))

  function handleMethodChange(method: PaymentMethod) {
    onEntryChange({ method, accountId: getDefaultPaymentAccountId(method) })
  }

  function handleEntryKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (
      event.key !== 'Enter' ||
      event.nativeEvent.isComposing ||
      event.nativeEvent.keyCode === 229
    ) {
      return
    }
    const target = event.target as HTMLElement
    if (target.tagName === 'TEXTAREA' || target.tagName === 'BUTTON' || target.tagName === 'SELECT') {
      return
    }
    event.preventDefault()
    onAddPayment()
  }

  return (
    <FormSection
      title="Payment details & settlement"
      description="Record one or more receipts against this invoice. A payment entered below is saved with the invoice when you click Save & issue invoice. Payment status never changes taxable value or GST."
    >
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/30 p-3">
          <dt className="text-xs text-muted-foreground">Invoice total</dt>
          <dd className="text-base font-semibold tabular-nums text-foreground">
            {formatCurrency(settlement.invoiceTotal)}
          </dd>
        </div>
        <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/30 p-3">
          <dt className="text-xs text-muted-foreground">Amount received</dt>
          <dd className="text-base font-semibold tabular-nums text-foreground">
            {formatCurrency(settlement.totalReceived)}
          </dd>
        </div>
        <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/30 p-3">
          <dt className="text-xs text-muted-foreground">Remaining balance</dt>
          <dd className="text-base font-semibold tabular-nums text-foreground">
            {formatCurrency(settlement.remainingBalance)}
          </dd>
        </div>
        <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/30 p-3">
          <dt className="text-xs text-muted-foreground">Payment status</dt>
          <dd>
            <StatusBadge tone={PAYMENT_SETTLEMENT_TONES[settlement.status]}>
              {PAYMENT_SETTLEMENT_LABELS[settlement.status]}
            </StatusBadge>
          </dd>
        </div>
      </dl>

      {excess > 0 ? (
        <InlineAlert tone="error">
          Payments exceed the invoice total by {formatCurrency(excess)}. Remove a payment or
          increase the invoice value before issuing.
        </InlineAlert>
      ) : null}

      <div
        className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:p-4"
        onKeyDown={handleEntryKeyDown}
      >
        <div>
          <h3 className="text-sm font-medium text-foreground">Add payment</h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            The payment method is how the customer paid; the payment account is where the money is
            received.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field
            label="Amount received (₹)"
            htmlFor="payment-entry-amount"
            required
            error={entryErrors.amount}
            hint={
              isStagedSettled
                ? 'No balance remaining on this invoice.'
                : `Up to ${formatCurrency(stagedSettlement.remainingBalance)} can be received.`
            }
          >
            <Input
              id="payment-entry-amount"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={entry.amount}
              disabled={disabled || isStagedSettled}
              onChange={(event) => onEntryChange({ amount: event.target.value })}
            />
          </Field>

          <Field label="Payment method" htmlFor="payment-entry-method" required error={entryErrors.method}>
            <NativeSelect
              id="payment-entry-method"
              value={entry.method}
              disabled={disabled}
              onChange={(event) => handleMethodChange(event.target.value as PaymentMethod)}
            >
              {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((method) => (
                <option key={method} value={method}>
                  {PAYMENT_METHOD_LABELS[method]}
                </option>
              ))}
            </NativeSelect>
          </Field>

          <Field label="Payment date" htmlFor="payment-entry-date" required error={entryErrors.date}>
            <Input
              id="payment-entry-date"
              type="date"
              value={entry.date}
              disabled={disabled}
              onChange={(event) => onEntryChange({ date: event.target.value })}
            />
          </Field>

          <Field
            label="Payment account"
            htmlFor="payment-entry-account"
            required
            error={entryErrors.accountId}
          >
            <NativeSelect
              id="payment-entry-account"
              value={entry.accountId}
              disabled={disabled}
              onChange={(event) => onEntryChange({ accountId: event.target.value })}
            >
              {PAYMENT_ACCOUNTS.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </NativeSelect>
          </Field>

          <Field
            label="Transaction / reference ID"
            htmlFor="payment-entry-reference"
            error={entryErrors.transactionReference}
            hint="Optional — UPI transaction ID, cheque number or bank reference."
          >
            <Input
              id="payment-entry-reference"
              value={entry.transactionReference}
              disabled={disabled}
              onChange={(event) => onEntryChange({ transactionReference: event.target.value })}
              placeholder="UPI/426188293041"
            />
          </Field>

          <Field
            label="Payment notes"
            htmlFor="payment-entry-notes"
            error={entryErrors.notes}
            className="sm:col-span-2 lg:col-span-3"
          >
            <Textarea
              id="payment-entry-notes"
              rows={2}
              value={entry.notes}
              disabled={disabled}
              onChange={(event) => onEntryChange({ notes: event.target.value })}
              placeholder="Advance received against invoice"
            />
          </Field>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={disabled || isStagedSettled}
            onClick={onAddPayment}
          >
            <PlusIcon aria-hidden="true" />
            Add payment
          </Button>
          <p className="text-xs text-muted-foreground">
            {isStagedSettled
              ? 'Fully settled — no balance remaining.'
              : 'The entered amount is posted to the ledger with the invoice, whether or not you add it here first.'}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-medium text-foreground">Payment history</h3>
          <span className="text-xs text-muted-foreground">
            {stagedPayments.length === 0
              ? hasPendingEntry
                ? '1 entry will be saved on issue'
                : 'Nothing staged yet'
              : hasPendingEntry
                ? `${stagedPayments.length} payment(s) staged + 1 entry below`
                : `${stagedPayments.length} payment(s) · posted on issue`}
          </span>
        </div>

        {stagedPayments.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-3 py-4 text-xs leading-relaxed text-muted-foreground">
            {hasPendingEntry
              ? 'No payments added yet. The payment entered above is saved against this invoice when you click Save & issue invoice.'
              : 'No payments recorded. Issuing without a payment keeps the full balance outstanding as an Unpaid (credit) invoice.'}
          </p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-sm">
                <caption className="sr-only">Payments staged for this invoice</caption>
                <thead className="bg-muted/60 text-xs text-muted-foreground uppercase">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">Date</th>
                    <th scope="col" className="px-3 py-2 font-medium">Method</th>
                    <th scope="col" className="px-3 py-2 font-medium">Reference ID</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">Amount</th>
                    <th scope="col" className="w-10 px-3 py-2">
                      <span className="sr-only">Remove</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {orderedPayments.map((payment) => (
                    <tr key={payment.id} className="border-t border-border align-top">
                      <td className="px-3 py-2 whitespace-nowrap">{formatDate(payment.date)}</td>
                      <td className="px-3 py-2">
                        <span className="block text-foreground">
                          {PAYMENT_METHOD_LABELS[payment.method]}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {getPaymentAccount(payment.accountId)?.name ?? 'Unassigned account'}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {payment.transactionReference || '—'}
                        {payment.notes ? (
                          <span className="block text-xs">{payment.notes}</span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2 text-right font-medium tabular-nums whitespace-nowrap">
                        {formatCurrency(payment.amount)}
                      </td>
                      <td className="px-2 py-1 text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={disabled}
                          aria-label={`Remove payment of ${formatCurrency(payment.amount)} dated ${formatDate(payment.date)}`}
                          onClick={() => onRemovePayment(payment.id)}
                        >
                          <Trash2Icon aria-hidden="true" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </FormSection>
  )
}
