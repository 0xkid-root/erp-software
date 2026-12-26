export type SanitarywareUnit = 'piece' | 'set'

export type SanitarywareProductType =
  | 'western-toilet'
  | 'indian-toilet'
  | 'wash-basin'
  | 'faucet'
  | 'shower'
  | 'sink'
  | 'bathroom-accessory'

/** Product attributes that only exist for sanitaryware. Stored on `Product.sanitaryware`. */
export interface SanitarywareProductSpec {
  productType: SanitarywareProductType
  brand: string
  modelNumber: string
  size: string
  colour: string
  finish: string
  material: string
  warrantyMonths: number
  serialTracked: boolean
}

export interface SanitarywareVariant {
  id: string
  name: string
  finish?: string
  size?: string
}
