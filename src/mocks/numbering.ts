import { getFinancialYearStartYear } from '@/common/utils/date'

import type { MockDatabase, MockSequences } from './db'

export type SequenceKey = keyof MockSequences

/** Formats e.g. `INV-2026-0151` from prefix, financial year and sequence. */
export function formatDocumentNumber(
  prefix: string,
  isoDate: string,
  sequence: number,
  padding = 4,
): string {
  const year = getFinancialYearStartYear(isoDate)
  return `${prefix}-${year}-${String(sequence).padStart(padding, '0')}`
}

/** Peeks the next number without consuming the sequence (for form fields). */
export function peekDocumentNumber(
  sequenceValue: number,
  prefix: string,
  isoDate: string,
): string {
  return formatDocumentNumber(prefix, isoDate, sequenceValue)
}

/** Consumes and returns the next document number inside a mutation recipe. */
export function takeDocumentNumber(
  draft: MockDatabase,
  sequence: SequenceKey,
  prefix: string,
  isoDate: string,
): string {
  const next = draft.sequences[sequence]
  draft.sequences[sequence] = next + 1
  return formatDocumentNumber(prefix, isoDate, next)
}
