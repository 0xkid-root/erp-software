import { mockDb } from '@/mocks/db'

import type { BusinessSettings, NumberingSettings } from '../types/settings.types'

const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/
const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]$/
const PREFIX_PATTERN = /^[A-Z0-9]{1,6}$/

function validateNumbering(numbering: NumberingSettings) {
  for (const [key, value] of Object.entries(numbering)) {
    if (!PREFIX_PATTERN.test(value)) {
      throw new Error(`Numbering prefix "${key}" must be 1-6 uppercase letters or digits.`)
    }
  }
}

/** Mock settings service — configuration lives only in the browser mock DB. */
export const settingsService = {
  async update(input: BusinessSettings): Promise<BusinessSettings> {
    const normalized: BusinessSettings = {
      ...input,
      businessName: input.businessName.trim(),
      legalName: input.legalName.trim(),
      gstin: input.gstin.trim().toUpperCase(),
      pan: input.pan.trim().toUpperCase(),
      numbering: Object.fromEntries(
        Object.entries(input.numbering).map(([key, value]) => [key, value.trim().toUpperCase()]),
      ) as unknown as NumberingSettings,
    }

    if (normalized.businessName.length < 2) throw new Error('Business name is required.')
    if (!GSTIN_PATTERN.test(normalized.gstin)) {
      throw new Error('GSTIN must be a valid 15-character GST number.')
    }
    if (!PAN_PATTERN.test(normalized.pan)) {
      throw new Error('PAN must be in the format ABCDE1234F.')
    }
    if (!/^[1-9][0-9]{5}$/.test(input.pinCode.trim())) {
      throw new Error('PIN code must be 6 digits.')
    }
    validateNumbering(normalized.numbering)

    mockDb.mutate((draft) => {
      draft.settings = { ...normalized, pinCode: input.pinCode.trim() }
    })

    return mockDb.getSnapshot().settings
  },
}
