'use client'

import { PlusIcon, Trash2Icon } from 'lucide-react'

import { Button } from '@/common/components/ui/button'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { formatCurrency, formatNumber } from '@/common/utils'
import type { Product } from '@/features/products/types/product.types'
import { UNIT_LABELS } from '@/common/constants'

import type { DocumentLine } from '../types/billing.types'
import { createEmptyLine } from '../utils/document-lines'
import { calculateDocument } from '../utils/gst-calculations'

const GST_RATE_OPTIONS = [0, 5, 12, 18, 28] as const

export interface LineItemsEditorProps {
  lines: DocumentLine[]
  onChange: (lines: DocumentLine[]) => void
  products: readonly Product[]
  priceField?: 'sellingPrice' | 'purchasePrice'
  defaultGstRate?: number
  error?: string
}

function getLineTotal(line: DocumentLine): number {
  return calculateDocument([line], { supplyType: 'intra-state' }).grandTotal
}

/**
 * Editable product line grid shared by quotation, sales order, invoice and
 * purchase forms. Selecting a product fills its SKU, HSN, unit, GST rate and
 * price, which the user can still override for that document.
 */
export function LineItemsEditor({
  lines,
  onChange,
  products,
  priceField = 'sellingPrice',
  defaultGstRate = 18,
  error,
}: LineItemsEditorProps) {
  function updateLine(id: string, patch: Partial<DocumentLine>) {
    onChange(lines.map((line) => (line.id === id ? { ...line, ...patch } : line)))
  }

  function handleProductChange(lineId: string, productId: string) {
    const product = products.find((item) => item.id === productId)
    if (!product) {
      updateLine(lineId, {
        productId: '',
        productName: '',
        sku: '',
        hsnCode: '',
        unit: 'piece',
        rate: 0,
        gstRate: defaultGstRate,
      })
      return
    }
    updateLine(lineId, {
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      hsnCode: product.hsnCode,
      unit: product.unit,
      gstRate: product.gstRate,
      rate: product[priceField],
    })
  }

  function removeLine(id: string) {
    onChange(lines.filter((line) => line.id !== id))
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-lg border border-border">
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">Product</th>
                <th scope="col" className="px-3 py-2 font-medium">Qty</th>
                <th scope="col" className="px-3 py-2 font-medium">Unit</th>
                <th scope="col" className="px-3 py-2 font-medium">Rate (₹)</th>
                <th scope="col" className="px-3 py-2 font-medium">Disc %</th>
                <th scope="col" className="px-3 py-2 font-medium">GST %</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Amount</th>
                <th scope="col" className="w-10 px-3 py-2">
                  <span className="sr-only">Remove line</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line, index) => (
                <tr key={line.id} className="border-t border-border align-top">
                  <td className="px-3 py-2">
                    <NativeSelect
                      aria-label={`Product for line ${index + 1}`}
                      value={line.productId}
                      onChange={(event) => handleProductChange(line.id, event.target.value)}
                      className="min-w-56"
                    >
                      <option value="">Select product</option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name} · {product.sku}
                        </option>
                      ))}
                    </NativeSelect>
                    {line.productId ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        HSN {line.hsnCode || '—'} · {line.sku}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      aria-label={`Quantity for line ${index + 1}`}
                      type="number"
                      min={0}
                      step="0.01"
                      className="w-20 text-right tabular-nums"
                      value={line.quantity}
                      onChange={(event) =>
                        updateLine(line.id, { quantity: Number(event.target.value) })
                      }
                    />
                  </td>
                  <td className="px-3 py-2 pt-4 text-sm text-muted-foreground">
                    {UNIT_LABELS[line.unit]}
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      aria-label={`Rate for line ${index + 1}`}
                      type="number"
                      min={0}
                      step="0.01"
                      className="w-28 text-right tabular-nums"
                      value={line.rate}
                      onChange={(event) =>
                        updateLine(line.id, { rate: Number(event.target.value) })
                      }
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      aria-label={`Discount percent for line ${index + 1}`}
                      type="number"
                      min={0}
                      max={100}
                      step="0.01"
                      className="w-20 text-right tabular-nums"
                      value={line.discountPercent}
                      onChange={(event) =>
                        updateLine(line.id, { discountPercent: Number(event.target.value) })
                      }
                    />
                  </td>
                  <td className="px-3 py-2">
                    <NativeSelect
                      aria-label={`GST rate for line ${index + 1}`}
                      value={String(line.gstRate)}
                      onChange={(event) =>
                        updateLine(line.id, { gstRate: Number(event.target.value) })
                      }
                      className="w-20"
                    >
                      {GST_RATE_OPTIONS.map((rate) => (
                        <option key={rate} value={rate}>
                          {rate}%
                        </option>
                      ))}
                    </NativeSelect>
                  </td>
                  <td className="px-3 py-2 pt-4 text-right font-medium tabular-nums whitespace-nowrap">
                    {formatCurrency(line.productId ? getLineTotal(line) : 0)}
                  </td>
                  <td className="px-3 py-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove line ${index + 1}`}
                      disabled={lines.length === 1}
                      onClick={() => removeLine(line.id)}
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

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange([...lines, createEmptyLine(defaultGstRate)])}
        >
          <PlusIcon aria-hidden="true" />
          Add product line
        </Button>
        <p className="text-xs text-muted-foreground">
          {formatNumber(lines.filter((line) => line.productId).length)} product line(s) selected
        </p>
      </div>

      {error ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}
