import { describe, expect, it } from 'vitest'

import type { DocumentLine } from '@/features/billing/types/billing.types'
import {
  calculateDocument,
  percentOf,
  resolveSupplyType,
  roundTo2,
  toPaise,
} from '@/features/billing/utils/gst-calculations'

function line(overrides: Partial<DocumentLine> = {}): DocumentLine {
  return {
    id: overrides.id ?? 'line-1',
    productId: 'prd_001',
    productName: 'Tile',
    sku: 'TILE-1',
    hsnCode: '6907',
    unit: 'box',
    quantity: 1,
    rate: 100,
    discountPercent: 0,
    gstRate: 18,
    ...overrides,
  }
}

describe('calculateDocument', () => {
  it('computes item discount, invoice discount, intra-state GST and rupee round-off', () => {
    const totals = calculateDocument([line({ quantity: 3, rate: 99.99, discountPercent: 10 })], {
      supplyType: 'intra-state',
      invoiceDiscountPercent: 5,
    })

    expect(totals.subtotal).toBe(299.97)
    expect(totals.itemDiscountTotal).toBe(30)
    expect(totals.invoiceDiscountTotal).toBe(13.5)
    expect(totals.taxableAmount).toBe(256.47)
    expect(totals.totalTax).toBe(46.16)
    expect(totals.cgstAmount).toBe(23.08)
    expect(totals.sgstAmount).toBe(23.08)
    expect(totals.igstAmount).toBe(0)
    expect(totals.totalBeforeRoundOff).toBe(302.63)
    expect(totals.grandTotal).toBe(303)
    expect(totals.roundOff).toBe(0.37)
  })

  it('charges IGST for inter-state supply and splits tax with floor/remainder for intra-state', () => {
    const interState = calculateDocument([line({ quantity: 1, rate: 100, gstRate: 18 })], {
      supplyType: 'inter-state',
    })
    expect(interState.igstAmount).toBe(18)
    expect(interState.cgstAmount).toBe(0)
    expect(interState.sgstAmount).toBe(0)

    const oddTax = calculateDocument([line({ quantity: 1, rate: 33.33, gstRate: 18 })], {
      supplyType: 'intra-state',
    })
    // Tax 6.00 → 3.00 / 3.00; a half-paisa case must still add up exactly.
    const half = calculateDocument([line({ quantity: 1, rate: 25, gstRate: 18 })], {
      supplyType: 'intra-state',
    })
    // 25 × 18% = 4.50 → CGST floor(2.25) = 2.25, SGST 2.25 … exact halves.
    expect(oddTax.totalTax).toBe(6)
    expect(oddTax.cgstAmount + oddTax.sgstAmount).toBe(oddTax.totalTax)

    const halfPaise = calculateDocument([line({ quantity: 1, rate: 25.01, gstRate: 18 })], {
      supplyType: 'intra-state',
    })
    expect(toPaise(halfPaise.cgstAmount) + toPaise(halfPaise.sgstAmount)).toBe(
      toPaise(halfPaise.totalTax),
    )
    expect(Number.isInteger(toPaise(halfPaise.cgstAmount))).toBe(true)
    expect(half.totalTax).toBe(4.5)
  })

  it('allocates the invoice discount pool across lines to the exact paisa', () => {
    const lines = [
      line({ id: 'a', quantity: 1, rate: 10 }),
      line({ id: 'b', quantity: 1, rate: 10 }),
      line({ id: 'c', quantity: 1, rate: 10 }),
    ]
    const totals = calculateDocument(lines, {
      supplyType: 'intra-state',
      invoiceDiscountPercent: 10,
    })

    // Pool 3.00 across three equal lines → 1.00 each.
    expect(totals.lines.map((entry) => entry.invoiceDiscountAmount)).toEqual([1, 1, 1])
    expect(totals.invoiceDiscountTotal).toBe(3)

    const remainder = calculateDocument(
      [line({ id: 'a', rate: 1 }), line({ id: 'b', rate: 1 }), line({ id: 'c', rate: 1 })],
      { supplyType: 'intra-state', invoiceDiscountPercent: 1 },
    )
    // Pool 0.03 across three 1.00 lines → largest-remainder gives one paisa to each line.
    const allocatedPaise = remainder.lines.reduce(
      (sum, entry) => sum + toPaise(entry.invoiceDiscountAmount),
      0,
    )
    expect(allocatedPaise).toBe(toPaise(remainder.invoiceDiscountTotal))
    expect(allocatedPaise).toBe(3)
  })

  it('keeps totals consistent for every line and for zero/100% edge cases', () => {
    const totals = calculateDocument(
      [
        line({ id: 'a', quantity: 2.5, rate: 249.5, discountPercent: 12.5, gstRate: 18 }),
        line({ id: 'b', quantity: 7, rate: 41.25, discountPercent: 0, gstRate: 5 }),
        line({ id: 'c', quantity: 1.25, rate: 0.99, discountPercent: 33, gstRate: 12 }),
      ],
      { supplyType: 'intra-state', invoiceDiscountPercent: 3.5 },
    )

    for (const computation of totals.lines) {
      expect(toPaise(computation.taxableAmount)).toBe(
        toPaise(computation.grossAmount) -
          toPaise(computation.discountAmount) -
          toPaise(computation.invoiceDiscountAmount),
      )
      expect(toPaise(computation.lineTotal)).toBe(
        toPaise(computation.taxableAmount) + toPaise(computation.totalTax),
      )
      expect(
        toPaise(computation.cgstAmount) +
          toPaise(computation.sgstAmount) +
          toPaise(computation.igstAmount),
      ).toBe(toPaise(computation.totalTax))
    }

    expect(toPaise(totals.taxableAmount)).toBe(
      totals.lines.reduce((sum, entry) => sum + toPaise(entry.taxableAmount), 0),
    )
    expect(toPaise(totals.totalTax)).toBe(
      totals.lines.reduce((sum, entry) => sum + toPaise(entry.totalTax), 0),
    )
    expect(totals.grandTotal).toBe(Math.round(totals.totalBeforeRoundOff))
    expect(toPaise(totals.grandTotal)).toBe(
      toPaise(totals.totalBeforeRoundOff) + toPaise(totals.roundOff),
    )

    const discountedOut = calculateDocument([line({ discountPercent: 100 })], {
      supplyType: 'intra-state',
      invoiceDiscountPercent: 50,
    })
    expect(discountedOut.taxableAmount).toBe(0)
    expect(discountedOut.totalTax).toBe(0)
    expect(discountedOut.grandTotal).toBe(0)

    const empty = calculateDocument([], { supplyType: 'inter-state' })
    expect(empty.grandTotal).toBe(0)
    expect(empty.totalTax).toBe(0)

    const negativeInputs = calculateDocument(
      [line({ quantity: -4, rate: 100, discountPercent: -20, gstRate: -5 })],
      { supplyType: 'intra-state', invoiceDiscountPercent: -10 },
    )
    expect(negativeInputs.grandTotal).toBe(0)
    expect(negativeInputs.totalTax).toBe(0)
  })

  it('does not accumulate floating point drift across many lines', () => {
    const lines = Array.from({ length: 12 }, (_, index) =>
      line({ id: `l-${index}`, quantity: 1, rate: 0.1, gstRate: 18 }),
    )
    const totals = calculateDocument(lines, { supplyType: 'intra-state' })
    expect(totals.subtotal).toBe(1.2)
    expect(totals.taxableAmount).toBe(1.2)
    // GST is rounded per line (0.10 × 18% = 1.8 paise → 2 paise per line).
    expect(totals.totalTax).toBe(0.24)
    expect(totals.totalBeforeRoundOff).toBe(1.44)
    expect(totals.grandTotal).toBe(1)
    expect(totals.roundOff).toBe(-0.44)
  })
})

describe('rounding helpers', () => {
  it('rounds half away from the convention boundary with integer paise', () => {
    expect(roundTo2(1.005)).toBe(1.01)
    expect(roundTo2(2.675)).toBe(2.68)
    expect(roundTo2(-1.005)).toBe(-1.01)
    expect(toPaise(Number.NaN)).toBe(0)
    expect(percentOf(199.99, 18)).toBe(36)
  })
})

describe('resolveSupplyType', () => {
  it('treats matching states as intra-state regardless of case/whitespace', () => {
    expect(resolveSupplyType('Rajasthan', ' rajasthan ')).toBe('intra-state')
    expect(resolveSupplyType('Rajasthan', 'Maharashtra')).toBe('inter-state')
  })
})
