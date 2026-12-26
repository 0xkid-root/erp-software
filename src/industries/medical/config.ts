import { getIndustryConfig } from '@/config/industry-config'

/**
 * Medical industry extension point (planned).
 * Keep medical-specific fields/rules here when the module is implemented.
 * Do not expose unfinished medical workflows in production navigation.
 */
export const medicalIndustryExtension = {
  industry: getIndustryConfig('medical'),
  features: {
    batchTracking: true,
    expiryTracking: true,
    mrpTracking: true,
    shadeTracking: false,
    caliberTracking: false,
  },
} as const
