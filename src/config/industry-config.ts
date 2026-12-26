export const INDUSTRY_IDS = [
  'tiles-sanitaryware',
  'medical',
  'hardware',
  'electronics',
] as const

export type IndustryId = (typeof INDUSTRY_IDS)[number]

export type IndustryStatus = 'available' | 'planned'

export interface IndustryFeatureFlags {
  boxToPieceConversion: boolean
  sqftCalculation: boolean
  sqmCalculation: boolean
  shadeTracking: boolean
  caliberTracking: boolean
  batchTracking: boolean
  expiryTracking: boolean
  mrpTracking: boolean
  serialNumberTracking: boolean
  warrantyTracking: boolean
  unitConversion: boolean
}

export interface IndustryConfig {
  id: IndustryId
  name: string
  shortName: string
  description: string
  status: IndustryStatus
  /** Industry capability flags used by extension points and navigation. */
  features: IndustryFeatureFlags
}

const NO_FEATURES: IndustryFeatureFlags = {
  boxToPieceConversion: false,
  sqftCalculation: false,
  sqmCalculation: false,
  shadeTracking: false,
  caliberTracking: false,
  batchTracking: false,
  expiryTracking: false,
  mrpTracking: false,
  serialNumberTracking: false,
  warrantyTracking: false,
  unitConversion: false,
}

export const industryConfigs: Record<IndustryId, IndustryConfig> = {
  'tiles-sanitaryware': {
    id: 'tiles-sanitaryware',
    name: 'Tiles & Sanitaryware ERP',
    shortName: 'Tiles & Sanitaryware',
    description:
      'Box, piece and square-feet billing with shade, caliber, batch stock and sanitaryware variants.',
    status: 'available',
    features: {
      ...NO_FEATURES,
      boxToPieceConversion: true,
      sqftCalculation: true,
      sqmCalculation: true,
      shadeTracking: true,
      caliberTracking: true,
      batchTracking: true,
      unitConversion: true,
    },
  },
  medical: {
    id: 'medical',
    name: 'Medical Store ERP',
    shortName: 'Medical',
    description:
      'Batch and expiry tracking, medicine units and prescription-led billing workflows.',
    status: 'planned',
    features: {
      ...NO_FEATURES,
      batchTracking: true,
      expiryTracking: true,
      mrpTracking: true,
      unitConversion: true,
    },
  },
  hardware: {
    id: 'hardware',
    name: 'Hardware ERP',
    shortName: 'Hardware',
    description:
      'Mixed-unit stock, cut-length items and contractor-led wholesale billing.',
    status: 'planned',
    features: {
      ...NO_FEATURES,
      unitConversion: true,
    },
  },
  electronics: {
    id: 'electronics',
    name: 'Electronics ERP',
    shortName: 'Electronics',
    description:
      'Serial-number tracking, warranty records and brand-wise service workflows.',
    status: 'planned',
    features: {
      ...NO_FEATURES,
      serialNumberTracking: true,
      warrantyTracking: true,
    },
  },
}

export const DEFAULT_INDUSTRY_ID: IndustryId = 'tiles-sanitaryware'

export function getIndustryConfig(id: IndustryId): IndustryConfig {
  return industryConfigs[id]
}
