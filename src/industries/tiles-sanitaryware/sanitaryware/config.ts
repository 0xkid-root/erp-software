import type { IndustryModuleConfig } from '@/industries/types'

import type { SanitarywareUnit } from './types'

export interface SanitarywareModuleConfig extends IndustryModuleConfig {
  id: 'sanitaryware'
  units: readonly SanitarywareUnit[]
  capabilities: {
    variants: boolean
    bathroomSetBuilder: boolean
    serialNumberTracking: boolean
    warrantyTracking: boolean
  }
}

export const sanitarywareModuleConfig: SanitarywareModuleConfig = {
  id: 'sanitaryware',
  label: 'Sanitaryware',
  description:
    'Sanitaryware catalogue with product variants, bathroom set building, serial numbers and warranty records.',
  units: ['piece', 'set'],
  capabilities: {
    variants: true,
    bathroomSetBuilder: true,
    serialNumberTracking: true,
    warrantyTracking: true,
  },
}
