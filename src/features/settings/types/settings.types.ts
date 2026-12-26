export type ThemePreference = 'light' | 'dark' | 'system'

export interface NumberingSettings {
  invoicePrefix: string
  quotationPrefix: string
  salesOrderPrefix: string
  purchasePrefix: string
  paymentPrefix: string
  deliveryPrefix: string
  projectPrefix: string
  transferPrefix: string
  adjustmentPrefix: string
}

export interface TaxSettings {
  defaultGstRate: number
  gstInclusivePricing: boolean
  roundOffEnabled: boolean
}

export interface UserPreferences {
  language: 'en-IN'
  dateFormat: 'dd MMM yyyy' | 'dd/MM/yyyy' | 'yyyy-MM-dd'
  defaultPageSize: number
  theme: ThemePreference
}

/** Mock business configuration stored in the frontend mock database. */
export interface BusinessSettings {
  businessName: string
  legalName: string
  businessType: string
  gstin: string
  pan: string
  phone: string
  email: string
  website: string
  addressLine1: string
  addressLine2: string
  city: string
  state: string
  pinCode: string
  numbering: NumberingSettings
  tax: TaxSettings
  units: {
    defaultUnit: 'box' | 'piece' | 'sqft' | 'sqm' | 'set'
    weightUnit: 'kg'
    dimensionUnit: 'mm'
  }
  invoiceTerms: string
  quotationTerms: string
  preferences: UserPreferences
}

export type SettingsInput = BusinessSettings
