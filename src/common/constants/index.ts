export const APP_LOCALE = 'en-IN'
export const APP_CURRENCY = 'INR'

export const DEFAULT_PAGE_SIZE = 10
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const

export const THEME_STORAGE_KEY = 'merchant-erp-theme'
export const SIDEBAR_COOKIE_NAME = 'merchant-erp-sidebar'

export type UnitCode = 'box' | 'piece' | 'sqft' | 'sqm' | 'set'

export const UNIT_LABELS: Record<UnitCode, string> = {
  box: 'BOX',
  piece: 'PCS',
  sqft: 'SQFT',
  sqm: 'SQM',
  set: 'SET',
}

/** Indian states and union territories offered by every address form. */
export const STATE_OPTIONS = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
] as const
