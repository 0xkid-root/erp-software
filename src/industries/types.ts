import type { IndustryId } from '@/config/industry-config'

export interface IndustryModuleConfig {
  id: string
  label: string
  description: string
  units: readonly string[]
}

export interface IndustryExtension {
  industryId: IndustryId
  modules: readonly IndustryModuleConfig[]
}
