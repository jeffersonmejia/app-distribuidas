import { createContext } from 'react'
import type { SessionUser, Tenant } from '../types/session'
import type { AuthProvider } from '../services'

export interface SessionContextValue {
  user: SessionUser | null
  tenant: Tenant | null
  isLoading: boolean
  signIn: (email?: string, password?: string) => Promise<void>
  signInWithProvider: (provider: AuthProvider) => Promise<void>
  completeOidcCallback: (search: string) => Promise<void>
  signOut: () => Promise<void>
  refreshSession: () => Promise<void>
}

export const SessionContext = createContext<SessionContextValue | null>(null)
