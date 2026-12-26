import { roundTo2 } from '@/features/billing/utils/gst-calculations'

import type { BathroomSet, BathroomSetItem } from '../types/bathroom-set.types'

export interface BathroomSetView extends BathroomSet {
  subtotal: number
  discountAmount: number
  total: number
}

export interface BathroomSetTotals {
  subtotal: number
  discountAmount: number
  total: number
}

/** Package pricing: per-product prices → subtotal → discount → package price. */
export function calculateBathroomSetTotals(
  items: readonly Pick<BathroomSetItem, 'quantity' | 'unitPrice'>[],
  discountPercent: number,
): BathroomSetTotals {
  const subtotal = roundTo2(
    items.reduce((sum, item) => sum + Math.max(0, item.quantity) * Math.max(0, item.unitPrice), 0),
  )
  const safeDiscount = Math.min(100, Math.max(0, Number.isFinite(discountPercent) ? discountPercent : 0))
  const discountAmount = roundTo2((subtotal * safeDiscount) / 100)
  return {
    subtotal,
    discountAmount,
    total: roundTo2(subtotal - discountAmount),
  }
}

export function buildBathroomSetViews(sets: readonly BathroomSet[]): BathroomSetView[] {
  return sets.map((set) => ({
    ...set,
    ...calculateBathroomSetTotals(set.items, set.discountPercent),
  }))
}
