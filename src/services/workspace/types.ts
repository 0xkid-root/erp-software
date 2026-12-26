import type { IndustryId } from '@/config/industry-config'

export interface WorkspaceBusiness {
  id: string
  name: string
  branch: string
  industryId: IndustryId
  industryLabel: string
  gstin: string
  plan: string
}

export type WorkspaceBusinessOptionStatus = 'current' | 'coming-soon'

export interface WorkspaceBusinessOption {
  id: string
  name: string
  branch: string
  status: WorkspaceBusinessOptionStatus
}

export interface WorkspaceUser {
  id: string
  name: string
  email: string
  role: string
  roleLabel: string
}

export type WorkspaceNotificationType =
  | 'order'
  | 'low-stock'
  | 'payment'
  | 'invoice'

export interface WorkspaceNotification {
  id: string
  type: WorkspaceNotificationType
  title: string
  description: string
  timeLabel: string
  read: boolean
}

export type SearchItemType = 'page' | 'customer' | 'product' | 'invoice'

export interface SearchItem {
  id: string
  type: SearchItemType
  label: string
  description: string
  href: string
}

export interface WorkspaceShellData {
  business: WorkspaceBusiness
  businesses: WorkspaceBusinessOption[]
  user: WorkspaceUser
  notifications: WorkspaceNotification[]
  searchItems: SearchItem[]
}
