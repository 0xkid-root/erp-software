export { SanitarywareManagementPage } from './pages/sanitaryware-management-page'
export { bathroomSetService } from './services/bathroom-set.service'
export type {
  BathroomSet,
  BathroomSetInput,
  BathroomSetItem,
} from './types/bathroom-set.types'
export {
  buildBathroomSetViews,
  calculateBathroomSetTotals,
  type BathroomSetTotals,
  type BathroomSetView,
} from './utils/bathroom-set-views'
