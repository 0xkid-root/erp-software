export { ProjectDetailPage } from './pages/project-detail-page'
export { ProjectFormPage } from './pages/project-form-page'
export { ProjectListPage } from './pages/project-list-page'
export {
  previewProjectNumber,
  projectService,
} from './services/project.service'
export {
  PROJECT_STATUS_LABELS,
  PROJECT_STATUS_TRANSITIONS,
  PROJECT_TYPE_LABELS,
  ROOM_TYPE_LABELS,
  type Project,
  type ProjectInput,
  type ProjectRoom,
  type ProjectStatus,
  type ProjectType,
  type RoomType,
} from './types/project.types'
export {
  buildProjectRows,
  estimateProject,
  PROJECT_STATUS_TONES,
  type ProjectEstimate,
  type ProjectRow,
  type RoomEstimateView,
} from './utils/project-views'
