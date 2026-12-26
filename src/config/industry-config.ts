export const INDUSTRY_IDS = [
  'tiles-sanitaryware',
  'medical',
  'hardware',
  'electronics',
] as const

export type IndustryId = (typeof INDUSTRY_IDS)[number]

export type IndustryStatus = 'available' | 'planned'

export interface IndustryConfig {
  id: IndustryId
  name: string
  shortName: string
  description: string
  status: IndustryStatus
}

export const industryConfigs: Record<IndustryId, IndustryConfig> = {
  'tiles-sanitaryware': {
    id: 'tiles-sanitaryware',
    name: 'Tiles & Sanitaryware ERP',
    shortName: 'Tiles & Sanitaryware',
    description:
      'Box, piece and square-feet billing with shade, caliber, batch stock and sanitaryware variants.',
    status: 'available',
  },
  medical: {
    id: 'medical',
    name: 'Medical Store ERP',
    shortName: 'Medical',
    description:
      'Batch and expiry tracking, medicine units and prescription-led billing workflows.',
    status: 'planned',
  },
  hardware: {
    id: 'hardware',
    name: 'Hardware ERP',
    shortName: 'Hardware',
    description:
      'Mixed-unit stock, cut-length items and contractor-led wholesale billing.',
    status: 'planned',
  },
  electronics: {
    id: 'electronics',
    name: 'Electronics ERP',
    shortName: 'Electronics',
    description:
      'Serial-number tracking, warranty records and brand-wise service workflows.',
    status: 'planned',
  },
}

export const DEFAULT_INDUSTRY_ID: IndustryId = 'tiles-sanitaryware'

export function getIndustryConfig(id: IndustryId): IndustryConfig {
  return industryConfigs[id]
}
