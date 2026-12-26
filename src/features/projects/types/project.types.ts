import type { RoomAreaUnit } from '@/industries/tiles-sanitaryware/tiles'

export type ProjectStatus = 'planning' | 'in-progress' | 'completed' | 'on-hold'

export type ProjectType =
  | 'residential'
  | 'commercial'
  | 'villa'
  | 'apartment'
  | 'renovation'
  | 'other'

export type RoomType =
  | 'living-room'
  | 'bedroom'
  | 'kitchen'
  | 'bathroom'
  | 'balcony'
  | 'other'

export interface ProjectRoom {
  id: string
  roomType: RoomType
  name: string
  length: number
  width: number
  areaUnit: RoomAreaUnit
  wastagePercent: number
  /** Tile product used for this room; empty string means not selected yet. */
  tileProductId: string
}

export interface Project {
  id: string
  projectNumber: string
  name: string
  customerId: string
  location: string
  projectType: ProjectType
  startDate: string
  expectedCompletion: string
  notes: string
  status: ProjectStatus
  rooms: ProjectRoom[]
  createdAt: string
  updatedAt: string
}

export type ProjectInput = Omit<
  Project,
  'id' | 'createdAt' | 'updatedAt' | 'status'
>

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  planning: 'Planning',
  'in-progress': 'In Progress',
  completed: 'Completed',
  'on-hold': 'On Hold',
}

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  residential: 'Residential',
  commercial: 'Commercial',
  villa: 'Villa',
  apartment: 'Apartment',
  renovation: 'Renovation',
  other: 'Other',
}

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  'living-room': 'Living Room',
  bedroom: 'Bedroom',
  kitchen: 'Kitchen',
  bathroom: 'Bathroom',
  balcony: 'Balcony',
  other: 'Other',
}

export const PROJECT_STATUS_TRANSITIONS: Record<ProjectStatus, readonly ProjectStatus[]> = {
  planning: ['in-progress', 'on-hold'],
  'in-progress': ['completed', 'on-hold'],
  'on-hold': ['in-progress'],
  completed: [],
}
