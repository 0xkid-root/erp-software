'use client'

import type { ReactNode } from 'react'

import { Input } from '@/common/components/ui/input'
import { cn, formatCurrency } from '@/common/utils'

import { SUPPLY_TYPE_LABELS, type DocumentTotals } from '../types/billing.types'

export interface DocumentTotalsPanelProps {
  totals: DocumentTotals
  invoiceDiscountPercent?: number
  onInvoiceDiscountChange?: (value: number) => void
  title?: string
  footer?: ReactNode
  className?: string
}

function AmountRow({
  label,
  value,
  strong = false,
  muted = false,
}: {
  label: string
  value: number
  strong?: boolean
  muted?: boolean
}) {
  return (
    <div
      className={cn(
        'flex items-baseline justify-between gap-4',
        strong && 'text-base font-semibold text-foreground',
        !strong && 'text-sm',
        muted && 'text-muted-foreground',
      )}
    >
      <span>{label}</span>
      <span className="tabular-nums">{formatCurrency(value)}</span>
    </div>
  )
}

/** GST summary panel shared by quotation, order, invoice and purchase forms. */
export function DocumentTotalsPanel({
  totals,
  invoiceDiscountPercent,
  onInvoiceDiscountChange,
  title = 'Summary',
  footer,
  className,
}: DocumentTotalsPanelProps) {
  const isIntraState = totals.supplyType === 'intra-state'

  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        <span className="text-xs text-muted-foreground">
          {SUPPLY_TYPE_LABELS[totals.supplyType]}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <AmountRow label="Subtotal" value={totals.subtotal} />
        {totals.itemDiscountTotal > 0 ? (
          <AmountRow label="Item discounts" value={-totals.itemDiscountTotal} muted />
        ) : null}

        {onInvoiceDiscountChange ? (
          <div className="flex items-center justify-between gap-4 text-sm">
            <label htmlFor="invoice-discount" className="text-muted-foreground">
              Invoice discount (%)
            </label>
            <Input
              id="invoice-discount"
              type="number"
              min={0}
              max={100}
              step="0.01"
              className="h-7 w-20 text-right tabular-nums"
              value={invoiceDiscountPercent ?? 0}
              onChange={(event) =>
                onInvoiceDiscountChange(
                  Math.min(100, Math.max(0, Number(event.target.value))),
                )
              }
            />
          </div>
        ) : null}
        {totals.invoiceDiscountTotal > 0 ? (
          <AmountRow label="Invoice discount" value={-totals.invoiceDiscountTotal} muted />
        ) : null}

        <AmountRow label="Taxable value" value={totals.taxableAmount} />

        {isIntraState ? (
          <>
            <AmountRow label="CGST" value={totals.cgstAmount} />
            <AmountRow label="SGST" value={totals.sgstAmount} />
          </>
        ) : (
          <AmountRow label="IGST" value={totals.igstAmount} />
        )}

        <AmountRow label="Round off" value={totals.roundOff} muted />

        <div className="border-t border-border pt-2">
          <AmountRow label="Grand total" value={totals.grandTotal} strong />
        </div>
      </div>

      {footer ? <div className="border-t border-border pt-3">{footer}</div> : null}
    </div>
  )
}
