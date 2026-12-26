import type { WorkspaceShellData } from './types'

export type WorkspaceShellLoader = () => Promise<WorkspaceShellData>

let loadWorkspaceShell: WorkspaceShellLoader | null = null

/**
 * Binds the concrete data source for the merchant shell. The mock loader is
 * registered once at the app boundary (merchant layout); the future API client
 * replaces that registration without `services/` importing mock code.
 */
export function configureWorkspaceService(loader: WorkspaceShellLoader): void {
  loadWorkspaceShell = loader
}

export async function getWorkspaceShell(): Promise<WorkspaceShellData> {
  if (!loadWorkspaceShell) {
    throw new Error('Workspace data source has not been configured.')
  }
  return loadWorkspaceShell()
}
