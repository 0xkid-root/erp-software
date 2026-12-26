import type { TileConversionConfig } from '../types'

export const SQFT_PER_SQM = 10.7639104

export type RoomAreaUnit = 'ft' | 'm'

export interface RoomEstimateInput {
  length: number
  width: number
  areaUnit: RoomAreaUnit
  wastagePercent: number
  tile: (TileConversionConfig & { sellingPrice: number }) | null
}

export interface RoomEstimateStep {
  label: string
  formula: string
  value: string
}

export interface RoomEstimateResult {
  areaSqft: number
  wastageSqft: number
  requiredSqft: number
  rawBoxes: number | null
  requiredBoxes: number | null
  requiredPieces: number | null
  estimatedCost: number | null
  steps: RoomEstimateStep[]
  warning: string | null
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * Room-wise tile requirement calculated entirely in the Tiles industry layer.
 * Boxes are always rounded **up** (ceil) and the rounding expression is
 * returned in `steps` so the UI can show the logic instead of hiding it.
 * Cost assumes the tile's selling price is per BOX.
 */
export function estimateRoom(input: RoomEstimateInput): RoomEstimateResult {
  const length = Math.max(0, input.length)
  const width = Math.max(0, input.width)
  const wastagePercent = Math.max(0, input.wastagePercent)
  const steps: RoomEstimateStep[] = []

  const areaSqft =
    input.areaUnit === 'ft'
      ? length * width
      : length * width * SQFT_PER_SQM

  steps.push({
    label: 'Area',
    formula:
      input.areaUnit === 'ft'
        ? `${length} ft × ${width} ft`
        : `${length} m × ${width} m × ${SQFT_PER_SQM.toFixed(4)} sqft/sqm`,
    value: `${round2(areaSqft)} sqft`,
  })

  const wastageSqft = areaSqft * (wastagePercent / 100)
  steps.push({
    label: 'Wastage',
    formula: `${round2(areaSqft)} sqft × ${wastagePercent}%`,
    value: `${round2(wastageSqft)} sqft`,
  })

  const requiredSqft = areaSqft + wastageSqft
  steps.push({
    label: 'Required tile area',
    formula: `${round2(areaSqft)} + ${round2(wastageSqft)}`,
    value: `${round2(requiredSqft)} sqft`,
  })

  if (!input.tile) {
    return {
      areaSqft: round2(areaSqft),
      wastageSqft: round2(wastageSqft),
      requiredSqft: round2(requiredSqft),
      rawBoxes: null,
      requiredBoxes: null,
      requiredPieces: null,
      estimatedCost: null,
      steps,
      warning: 'Select a tile product to calculate boxes and estimated cost.',
    }
  }

  const rawBoxes =
    input.tile.sqftPerBox > 0 ? requiredSqft / input.tile.sqftPerBox : 0
  const requiredBoxes = Math.ceil(rawBoxes - 1e-9)

  steps.push({
    label: 'Boxes',
    formula: `ceil(${round2(requiredSqft)} sqft ÷ ${input.tile.sqftPerBox} sqft per box) = ceil(${round2(rawBoxes)})`,
    value: `${requiredBoxes} BOX`,
  })

  const requiredPieces = requiredBoxes * input.tile.piecesPerBox
  steps.push({
    label: 'Pieces',
    formula: `${requiredBoxes} BOX × ${input.tile.piecesPerBox} pcs per box`,
    value: `${requiredPieces} PCS`,
  })

  const estimatedCost = requiredBoxes * input.tile.sellingPrice
  steps.push({
    label: 'Estimated cost',
    formula: `${requiredBoxes} BOX × ${input.tile.sellingPrice.toFixed(2)} per box`,
    value: `${round2(estimatedCost).toFixed(2)}`,
  })

  return {
    areaSqft: round2(areaSqft),
    wastageSqft: round2(wastageSqft),
    requiredSqft: round2(requiredSqft),
    rawBoxes: round2(rawBoxes),
    requiredBoxes,
    requiredPieces,
    estimatedCost: round2(estimatedCost),
    steps,
    warning: null,
  }
}
