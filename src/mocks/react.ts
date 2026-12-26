'use client'

import { useSyncExternalStore } from 'react'

import { mockDb, type MockDatabase } from './db'

/**
 * Subscribes a client component to a slice of the mock database. Select stable
 * slices (for example `state => state.products`) and derive filtered lists with
 * `useMemo`.
 */
export function useMockDb<T>(selector: (db: MockDatabase) => T): T {
  return useSyncExternalStore(
    mockDb.subscribe,
    () => selector(mockDb.getSnapshot()),
    () => selector(mockDb.getSnapshot()),
  )
}
