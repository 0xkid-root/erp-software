import type { IndustryModuleConfig } from '@/industries/types'

import type { TileUnit } from './types'

export interface TilesModuleConfig extends IndustryModuleConfig {
  id: 'tiles'
  units: readonly TileUnit[]
  capabilities: {
    boxToSqftConversion: boolean
    pieceToBoxConversion: boolean
    shadeTracking: boolean
    caliberTracking: boolean
    batchStock: boolean
  }
}

export const tilesModuleConfig: TilesModuleConfig = {
  id: 'tiles',
  label: 'Tiles',
  description:
    'Tile catalogue with box, piece and square-feet units, shade and caliber tracking, and batch-wise stock.',
  units: ['box', 'piece', 'sqft'],
  capabilities: {
    boxToSqftConversion: true,
    pieceToBoxConversion: true,
    shadeTracking: true,
    caliberTracking: true,
    batchStock: true,
  },
}
