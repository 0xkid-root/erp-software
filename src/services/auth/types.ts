import type { IndustryId } from '@/config/industry-config'
import type { Role } from '@/config/permissions'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: Role
  tenantId: string
  industryId?: IndustryId
}

export interface AuthSession {
  user: AuthUser
  expiresAt: string
}

export interface LoginCredentials {
  email: string
  password: string
}
