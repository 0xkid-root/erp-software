import { configureWorkspaceService } from '@/services/workspace'

import { mockHandlers } from './handlers'

/** Registers the Phase 2 mock shell data source with the workspace service contract. */
export function registerMockWorkspaceService(): void {
  configureWorkspaceService(() => mockHandlers.workspace.shell())
}
