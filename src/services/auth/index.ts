import type { AuthSession, LoginCredentials } from './types'

/**
 * Contract for the future authentication implementation. No local mock of
 * this service exists by design — real sessions arrive with the backend.
 */
export interface AuthService {
  login(credentials: LoginCredentials): Promise<AuthSession>
  logout(): Promise<void>
  getSession(): Promise<AuthSession | null>
}

export { SESSION_COOKIE_NAME } from './constants'
export type { AuthSession, AuthUser, LoginCredentials } from './types'
