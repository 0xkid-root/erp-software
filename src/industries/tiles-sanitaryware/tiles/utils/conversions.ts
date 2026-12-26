import type { TileConversionConfig, TileProductSpec, TileUnit } from '../types'

export function getTileConversion(spec: TileProductSpec): TileConversionConfig {
  return {
    piecesPerBox: spec.piecesPerBox,
    sqftPerBox: spec.sqftPerBox,
    sqmPerBox: spec.sqmPerBox,
  }
}

export function getSqftPerPiece(config: TileConversionConfig): number {
  return config.sqftPerBox / config.piecesPerBox
}

export function getSqmPerPiece(config: TileConversionConfig): number {
  return config.sqmPerBox / config.piecesPerBox
}

/**
 * Converts a quantity in any tile sell unit into the stock base unit (PCS),
 * using the conversion configured on the specific tile product.
 */
export function toPieces(
  quantity: number,
  unit: TileUnit,
  config: TileConversionConfig,
): number {
  switch (unit) {
    case 'box':
      return quantity * config.piecesPerBox
    case 'piece':
      return quantity
    case 'sqft':
      return quantity / getSqftPerPiece(config)
    case 'sqm':
      return quantity / getSqmPerPiece(config)
  }
}

/** Converts a stock balance in PCS back to a sell unit. */
export function fromPieces(
  pieces: number,
  unit: TileUnit,
  config: TileConversionConfig,
): number {
  switch (unit) {
    case 'box':
      return pieces / config.piecesPerBox
    case 'piece':
      return pieces
    case 'sqft':
      return pieces * getSqftPerPiece(config)
    case 'sqm':
      return pieces * getSqmPerPiece(config)
  }
}

export interface TileStockBreakdown {
  totalPieces: number
  fullBoxes: number
  loosePieces: number
  sqft: number
  sqm: number
}

/** Splits a piece balance into sellable boxes, loose pieces and area. */
export function splitPiecesIntoBoxes(
  pieces: number,
  config: TileConversionConfig,
): TileStockBreakdown {
  const safePieces = Math.max(0, pieces)
  const fullBoxes = Math.floor(safePieces / config.piecesPerBox)
  const loosePieces = Number((safePieces - fullBoxes * config.piecesPerBox).toFixed(2))

  return {
    totalPieces: Number(safePieces.toFixed(2)),
    fullBoxes,
    loosePieces,
    sqft: Number((safePieces * getSqftPerPiece(config)).toFixed(2)),
    sqm: Number((safePieces * getSqmPerPiece(config)).toFixed(2)),
  }
}

/** e.g. "12 BOX + 2 PCS" for a piece balance. */
export function formatTileStock(pieces: number, config: TileConversionConfig): string {
  const { fullBoxes, loosePieces } = splitPiecesIntoBoxes(pieces, config)
  if (fullBoxes === 0 && loosePieces === 0) {
    return '0 PCS'
  }
  if (loosePieces === 0) {
    return `${fullBoxes} BOX`
  }
  if (fullBoxes === 0) {
    return `${loosePieces} PCS`
  }
  return `${fullBoxes} BOX + ${loosePieces} PCS`
}

export const TILE_UNIT_LABELS: Record<TileUnit, string> = {
  box: 'BOX',
  piece: 'PCS',
  sqft: 'SQFT',
  sqm: 'SQM',
}
