import { describe, expect, it } from 'vitest'

import {
  formatTileStock,
  fromPieces,
  splitPiecesIntoBoxes,
  toPieces,
  type TileConversionConfig,
} from '@/industries/tiles-sanitaryware/tiles'
import { estimateRoom, SQFT_PER_SQM } from '@/industries/tiles-sanitaryware/tiles/utils/room-estimator'
import { mockProducts } from '@/mocks/data/products'
import { isTileProduct, toBaseQuantity } from '@/features/inventory/utils/stock-units'
import type { Product } from '@/features/products/types/product.types'

// 600 × 600 mm vitrified tile from the seed catalogue.
const config: TileConversionConfig = { piecesPerBox: 4, sqftPerBox: 16, sqmPerBox: 1.44 }
const tileProduct = mockProducts.find((product) => product.id === 'prd_001') as Product
const toiletProduct = mockProducts.find((product) => product.id === 'prd_007') as Product

describe('tile unit conversions', () => {
  it('converts between BOX, PCS, SQFT and SQM using the product configuration', () => {
    expect(toPieces(1, 'box', config)).toBe(4)
    expect(toPieces(2, 'piece', config)).toBe(2)
    expect(toPieces(16, 'sqft', config)).toBe(4)
    expect(toPieces(1.44, 'sqm', config)).toBeCloseTo(4, 6)

    expect(fromPieces(4, 'box', config)).toBe(1)
    expect(fromPieces(4, 'sqft', config)).toBe(16)
    expect(fromPieces(4, 'sqm', config)).toBeCloseTo(1.44, 6)
  })

  it('round-trips partial-box quantities consistently', () => {
    for (const unit of ['box', 'piece', 'sqft', 'sqm'] as const) {
      const pieces = toPieces(3.5, unit, config)
      expect(fromPieces(pieces, unit, config)).toBeCloseTo(3.5, 6)
    }
  })

  it('splits stock into boxes and loose pieces, including partial boxes', () => {
    expect(splitPiecesIntoBoxes(10, config)).toEqual({
      totalPieces: 10,
      fullBoxes: 2,
      loosePieces: 2,
      sqft: 40,
      sqm: 3.6,
    })
    expect(formatTileStock(0, config)).toBe('0 PCS')
    expect(formatTileStock(8, config)).toBe('2 BOX')
    expect(formatTileStock(2, config)).toBe('2 PCS')
    expect(formatTileStock(10, config)).toBe('2 BOX + 2 PCS')
    expect(splitPiecesIntoBoxes(-4, config).totalPieces).toBe(0)
  })

  it('converts a sell-unit quantity into base pieces for the actual product', () => {
    expect(toBaseQuantity(tileProduct, 2, 'box')).toBe(8)
    expect(toBaseQuantity(tileProduct, 16, 'sqft')).toBe(4)
    expect(toBaseQuantity(tileProduct, 1.44, 'sqm')).toBe(4)
    expect(toBaseQuantity(tileProduct, 3, 'piece')).toBe(3)
    expect(isTileProduct(tileProduct)).toBe(true)
    expect(isTileProduct(toiletProduct)).toBe(false)
  })

  it('rejects zero, negative and mismatched units for non-tile products', () => {
    expect(() => toBaseQuantity(tileProduct, 0, 'box')).toThrow(/greater than zero/i)
    expect(() => toBaseQuantity(tileProduct, -2, 'box')).toThrow(/greater than zero/i)
    expect(() => toBaseQuantity(toiletProduct, 2, 'box')).toThrow(/stocked in PCS/i)
    expect(toBaseQuantity(toiletProduct, 2, 'piece')).toBe(2)
  })
})

describe('room-wise tile estimator', () => {
  const tile = { ...config, sellingPrice: 1180 }

  it('adds wastage, rounds boxes UP to the ceiling and computes cost per box', () => {
    const result = estimateRoom({
      length: 12,
      width: 10,
      areaUnit: 'ft',
      wastagePercent: 10,
      tile,
    })

    expect(result.areaSqft).toBe(120)
    expect(result.wastageSqft).toBe(12)
    expect(result.requiredSqft).toBe(132)
    expect(result.rawBoxes).toBe(8.25)
    expect(result.requiredBoxes).toBe(9)
    expect(result.requiredPieces).toBe(36)
    expect(result.estimatedCost).toBe(10620)
    expect(result.warning).toBeNull()
    expect(result.steps.map((step) => step.label)).toEqual([
      'Area',
      'Wastage',
      'Required tile area',
      'Boxes',
      'Pieces',
      'Estimated cost',
    ])
  })

  it('never rounds a whole number of boxes up by one', () => {
    const result = estimateRoom({
      length: 8,
      width: 8,
      areaUnit: 'ft',
      wastagePercent: 0,
      tile,
    })
    // 64 sqft ÷ 16 = exactly 4 boxes.
    expect(result.rawBoxes).toBe(4)
    expect(result.requiredBoxes).toBe(4)
    expect(result.requiredPieces).toBe(16)
  })

  it('handles metric rooms using the sqft/sqm constant', () => {
    const result = estimateRoom({
      length: 3,
      width: 4,
      areaUnit: 'm',
      wastagePercent: 5,
      tile,
    })
    const area = 12 * SQFT_PER_SQM
    expect(result.areaSqft).toBeCloseTo(area, 2)
    expect(result.requiredSqft).toBeCloseTo(area * 1.05, 2)
    expect(result.requiredBoxes).toBe(Math.ceil((area * 1.05) / 16))
  })

  it('returns area steps and a warning when no tile is selected', () => {
    const result = estimateRoom({
      length: 10,
      width: 10,
      areaUnit: 'ft',
      wastagePercent: 10,
      tile: null,
    })
    expect(result.areaSqft).toBe(100)
    expect(result.requiredBoxes).toBeNull()
    expect(result.estimatedCost).toBeNull()
    expect(result.warning).toMatch(/select a tile/i)
  })
})
