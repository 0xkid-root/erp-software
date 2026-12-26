import { getDashboardOverview } from './dashboard'
import { getMockProduct, listMockProducts } from './products'
import { getWorkspaceShell } from './workspace'

export const mockHandlers = {
  products: {
    list: listMockProducts,
    get: getMockProduct,
  },
  dashboard: {
    overview: getDashboardOverview,
  },
  workspace: {
    shell: getWorkspaceShell,
  },
} as const

export {
  defineMockHandler,
  mockDelay,
  type DefineMockHandlerOptions,
  type MockContext,
  type MockHandler,
} from './mock-handler'
export { getDashboardOverview } from './dashboard'
export { getMockProduct, listMockProducts } from './products'
export { getWorkspaceShell, type MockSearchItem } from './workspace'
