import type { IndustryId } from '@/config/industry-config'

import { tilesSanitarywareExtension } from './tiles-sanitaryware'
import type { IndustryExtension } from './types'

/**
 * Registry of implemented industry extensions. Add an entry here when a new
 * industry module is built; planned industries stay absent until then.
 */
export const industryExtensions: Partial<Record<IndustryId, IndustryExtension>> = {
  'tiles-sanitaryware': tilesSanitarywareExtension,
}

export function getIndustryExtension(
  industryId: IndustryId,
): IndustryExtension | undefined {
  return industryExtensions[industryId]
}

export * from './tiles-sanitaryware'
export type { IndustryExtension, IndustryModuleConfig } from './types'
