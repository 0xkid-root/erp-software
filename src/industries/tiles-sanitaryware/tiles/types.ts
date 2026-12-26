export type TileUnit = 'box' | 'piece' | 'sqft' | 'sqm'

/** Product attributes that only exist for tiles. Stored on `Product.tileSpec`. */
export interface TileProductSpec {
  brand: string
  design: string
  sizeLabel: string
  lengthMm: number
  widthMm: number
  thicknessMm: number
  finish: string
  colour: string
  collection: string
  piecesPerBox: number
  sqftPerBox: number
  sqmPerBox: number
  shadeApplicable: boolean
  caliberApplicable: boolean
}

/** Conversion factors configured per tile product (never global). */
export interface TileConversionConfig {
  piecesPerBox: number
  sqftPerBox: number
  sqmPerBox: number
}

export interface TileStockAttributes {
  shade: string
  caliber: string
  batchNumber: string
}
