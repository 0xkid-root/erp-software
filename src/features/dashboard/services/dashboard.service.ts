import { mockHandlers } from '@/mocks'

import type { DashboardOverview } from '../types/dashboard.types'

/**
 * Loads the dashboard snapshot. The mock handler is swapped for a real API
 * call when the backend endpoints exist — components depend only on this
 * service and the `DashboardOverview` contract.
 */
export async function getDashboardOverview(): Promise<DashboardOverview> {
  return mockHandlers.dashboard.overview()
}
