import type { IndustryId } from '@/config/industry-config'

export interface MockBusinessProfile {
  id: string
  name: string
  branch: string
  industryId: IndustryId
  industryLabel: string
  gstin: string
  plan: string
}

export type MockBusinessOptionStatus = 'current' | 'coming-soon'

export interface MockBusinessOption {
  id: string
  name: string
  branch: string
  status: MockBusinessOptionStatus
}

export interface MockWorkspaceUser {
  id: string
  name: string
  email: string
  role: string
  roleLabel: string
}

export type MockNotificationType = 'order' | 'low-stock' | 'payment' | 'invoice'

export interface MockWorkspaceNotification {
  id: string
  type: MockNotificationType
  title: string
  description: string
  timeLabel: string
  read: boolean
}

export const mockWorkspaceBusiness: MockBusinessProfile = {
  id: 'biz_001',
  name: 'Shree Ganesh Tiles & Sanitary',
  branch: 'Jaipur Main Showroom',
  industryId: 'tiles-sanitaryware',
  industryLabel: 'Tiles & Sanitaryware',
  gstin: '08AABCS1429P1ZQ',
  plan: 'Growth plan',
}

export const mockWorkspaceBusinessOptions: MockBusinessOption[] = [
  {
    id: 'biz_001',
    name: 'Shree Ganesh Tiles & Sanitary',
    branch: 'Jaipur Main Showroom',
    status: 'current',
  },
  {
    id: 'biz_002',
    name: 'Shree Ganesh Tiles & Sanitary',
    branch: 'Vaishali Nagar Branch',
    status: 'coming-soon',
  },
  {
    id: 'biz_003',
    name: 'Ganesh Bath Studio',
    branch: 'Ajmer Road',
    status: 'coming-soon',
  },
]

export const mockWorkspaceUser: MockWorkspaceUser = {
  id: 'usr_001',
  name: 'Rakesh Agarwal',
  email: 'rakesh@shreeganeshtiles.example',
  role: 'merchant_owner',
  roleLabel: 'Business owner',
}

export const mockWorkspaceNotifications: MockWorkspaceNotification[] = [
  {
    id: 'ntf_001',
    type: 'order',
    title: 'New sales order SO-2026-0312',
    description:
      'Suresh Builders ordered 300 BOX of 800 × 800 mm vitrified tiles · ₹6,90,300',
    timeLabel: 'Today, 11:42 am',
    read: false,
  },
  {
    id: 'ntf_002',
    type: 'low-stock',
    title: 'Low stock alert',
    description:
      'Single Lever Wall Mixer is down to 6 PCS — below the reorder level of 15.',
    timeLabel: 'Today, 10:15 am',
    read: false,
  },
  {
    id: 'ntf_003',
    type: 'payment',
    title: 'Payment received',
    description:
      '₹84,320 received from Sharma Hardware & Sanitary against INV-2026-0146.',
    timeLabel: 'Today, 09:50 am',
    read: false,
  },
  {
    id: 'ntf_004',
    type: 'invoice',
    title: 'Invoice created',
    description: 'INV-2026-0150 raised for Lakshmi Traders · ₹1,51,040.',
    timeLabel: 'Yesterday, 06:20 pm',
    read: true,
  },
]
