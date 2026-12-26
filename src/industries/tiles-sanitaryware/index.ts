import type { IndustryExtension } from '@/industries/types'

import { sanitarywareModuleConfig } from './sanitaryware'
import { tilesModuleConfig } from './tiles'

export const tilesSanitarywareExtension: IndustryExtension = {
  industryId: 'tiles-sanitaryware',
  modules: [tilesModuleConfig, sanitarywareModuleConfig],
}

export * from './sanitaryware'
export * from './tiles'
