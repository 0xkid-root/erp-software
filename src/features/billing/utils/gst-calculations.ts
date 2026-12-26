import { fromPaise, roundToRupee, toPaise } from '@/common/utils/money'

import type {
  DocumentLine,
  DocumentTotals,
  LineComputation,
  SupplyType,
} from '../types/billing.types'

/**
 * GST document calculations. All money math runs in integer paise so the
 * totals never drift with floating point error, and derived values are always
 * recomputed from the raw line inputs instead of the rounded display values.
 */

export { fromPaise, roundTo2, roundToRupee, toPaise } from '@/common/utils/money'

export interface CalculateDocumentOptions {
  supplyType: SupplyType
  invoiceDiscountPercent?: number
}

interface LineBase {
  line: DocumentLine
  grossPaise: number
  discountPaise: number
  netPaise: number
}

/**
 * Distributes the invoice-level discount across lines proportionally using the
 * largest-remainder method, so the allocated paise add up exactly to the pool.
 */
function allocateInvoiceDiscount(bases: LineBase[], poolPaise: number): number[] {
  const totalNet = bases.reduce((sum, base) => sum + base.netPaise, 0)
  if (poolPaise <= 0 || totalNet <= 0) {
    return bases.map(() => 0)
  }

  const allocations = bases.map((base, index) => {
    const exact = (base.netPaise * poolPaise) / totalNet
    return {
      index,
      floor: Math.floor(exact),
      remainder: exact - Math.floor(exact),
    }
  })

  let distributed = allocations.reduce((sum, entry) => sum + entry.floor, 0)
  const byRemainder = [...allocations].sort(
    (a, b) => b.remainder - a.remainder || a.index - b.index,
  )

  for (const entry of byRemainder) {
    if (distributed >= poolPaise) break
    const target = allocations[entry.index]
    target.floor += 1
    distributed += 1
  }

  const result = bases.map(() => 0)
  for (const entry of allocations) {
    result[entry.index] = entry.floor
  }
  return result
}

export function calculateDocument(
  lines: readonly DocumentLine[],
  { supplyType, invoiceDiscountPercent = 0 }: CalculateDocumentOptions,
): DocumentTotals {
  const bases: LineBase[] = lines.map((line) => {
    const quantity = Number.isFinite(line.quantity) ? Math.max(0, line.quantity) : 0
    const rate = Number.isFinite(line.rate) ? Math.max(0, line.rate) : 0
    const discountPercent = Math.min(
      100,
      Math.max(0, Number.isFinite(line.discountPercent) ? line.discountPercent : 0),
    )

    const grossPaise = Math.round(quantity * rate * 100)
    const discountPaise = Math.min(
      grossPaise,
      Math.round((grossPaise * discountPercent) / 100),
    )

    return {
      line,
      grossPaise,
      discountPaise,
      netPaise: grossPaise - discountPaise,
    }
  })

  const totalNetPaise = bases.reduce((sum, base) => sum + base.netPaise, 0)
  const safeInvoiceDiscountPercent = Math.min(
    100,
    Math.max(0, Number.isFinite(invoiceDiscountPercent) ? invoiceDiscountPercent : 0),
  )
  const invoiceDiscountPoolPaise = Math.min(
    totalNetPaise,
    Math.round((totalNetPaise * safeInvoiceDiscountPercent) / 100),
  )
  const invoiceDiscounts = allocateInvoiceDiscount(bases, invoiceDiscountPoolPaise)

  let subtotalPaise = 0
  let itemDiscountTotalPaise = 0
  let invoiceDiscountTotalPaise = 0
  let taxableTotalPaise = 0
  let cgstTotalPaise = 0
  let sgstTotalPaise = 0
  let igstTotalPaise = 0
  let totalTaxPaise = 0

  const computations: LineComputation[] = bases.map((base, index) => {
    const invoiceDiscountPaise = Math.min(
      base.netPaise,
      invoiceDiscounts[index] ?? 0,
    )
    const taxablePaise = base.netPaise - invoiceDiscountPaise
    const gstRate = Math.max(0, base.line.gstRate || 0)
    const taxPaise = Math.round((taxablePaise * gstRate) / 100)

    let cgstPaise = 0
    let sgstPaise = 0
    let igstPaise = 0

    if (supplyType === 'intra-state') {
      cgstPaise = Math.floor(taxPaise / 2)
      sgstPaise = taxPaise - cgstPaise
    } else {
      igstPaise = taxPaise
    }

    subtotalPaise += base.grossPaise
    itemDiscountTotalPaise += base.discountPaise
    invoiceDiscountTotalPaise += invoiceDiscountPaise
    taxableTotalPaise += taxablePaise
    cgstTotalPaise += cgstPaise
    sgstTotalPaise += sgstPaise
    igstTotalPaise += igstPaise
    totalTaxPaise += taxPaise

    return {
      line: base.line,
      grossAmount: fromPaise(base.grossPaise),
      discountAmount: fromPaise(base.discountPaise),
      invoiceDiscountAmount: fromPaise(invoiceDiscountPaise),
      taxableAmount: fromPaise(taxablePaise),
      gstRate,
      cgstAmount: fromPaise(cgstPaise),
      sgstAmount: fromPaise(sgstPaise),
      igstAmount: fromPaise(igstPaise),
      totalTax: fromPaise(taxPaise),
      lineTotal: fromPaise(taxablePaise + taxPaise),
    }
  })

  const totalBeforeRoundOffPaise = taxableTotalPaise + totalTaxPaise
  const grandTotalPaise = roundToRupee(fromPaise(totalBeforeRoundOffPaise)) * 100
  const roundOffPaise = grandTotalPaise - totalBeforeRoundOffPaise

  return {
    supplyType,
    subtotal: fromPaise(subtotalPaise),
    itemDiscountTotal: fromPaise(itemDiscountTotalPaise),
    invoiceDiscountTotal: fromPaise(invoiceDiscountTotalPaise),
    taxableAmount: fromPaise(taxableTotalPaise),
    cgstAmount: fromPaise(cgstTotalPaise),
    sgstAmount: fromPaise(sgstTotalPaise),
    igstAmount: fromPaise(igstTotalPaise),
    totalTax: fromPaise(totalTaxPaise),
    totalBeforeRoundOff: fromPaise(totalBeforeRoundOffPaise),
    roundOff: fromPaise(roundOffPaise),
    grandTotal: fromPaise(grandTotalPaise),
    lines: computations,
  }
}

/** Same state code/name as the place of supply → CGST + SGST, else IGST. */
export function resolveSupplyType(
  businessState: string,
  placeOfSupply: string,
): SupplyType {
  return businessState.trim().toLowerCase() === placeOfSupply.trim().toLowerCase()
    ? 'intra-state'
    : 'inter-state'
}

export function percentOf(amount: number, percent: number): number {
  return fromPaise(Math.round((toPaise(amount) * percent) / 100))
}
