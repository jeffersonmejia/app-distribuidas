// SOLID: SRP — ALMACENA LA SESIÓN ACTIVA (TOKEN Y TENANT) EXCLUSIVAMENTE EN MEMORIA.

export interface AuthSessionState {
  accessToken: string | null
  tenantId: string | null
  actorId: string | null
  permissions: string[]
}

type UnauthorizedListener = () => void

let state: AuthSessionState = {
  accessToken: null,
  tenantId: null,
  actorId: null,
  permissions: [],
}

const unauthorizedListeners = new Set<UnauthorizedListener>()

// SOLID: SRP — OBTIENE EL FALLBACK DE DESARROLLO LOCAL SI NO EXISTE SESIÓN EN MEMORIA.
function readDevFallback(): Pick<AuthSessionState, 'accessToken' | 'tenantId'> {
  if (!import.meta.env.DEV) {
    return { accessToken: null, tenantId: null }
  }
  const rawToken = import.meta.env['VITE_DEV_ACCESS_TOKEN']
  const rawTenant = import.meta.env['VITE_DEV_TENANT_ID']
  return {
    accessToken: typeof rawToken === 'string' && rawToken.trim() !== '' ? rawToken.trim() : null,
    tenantId: typeof rawTenant === 'string' && rawTenant.trim() !== '' ? rawTenant.trim() : null,
  }
}

export function getAuthSession(): AuthSessionState {
  if (state.accessToken) {
    return { ...state, permissions: [...state.permissions] }
  }
  const dev = readDevFallback()
  return {
    accessToken: dev.accessToken,
    tenantId: state.tenantId ?? dev.tenantId,
    actorId: state.actorId,
    permissions: [...state.permissions],
  }
}

export function setAuthSession(next: Partial<AuthSessionState>): void {
  state = {
    accessToken: next.accessToken !== undefined ? next.accessToken : state.accessToken,
    tenantId: next.tenantId !== undefined ? next.tenantId : state.tenantId,
    actorId: next.actorId !== undefined ? next.actorId : state.actorId,
    permissions: next.permissions !== undefined ? [...next.permissions] : state.permissions,
  }
}

export function clearAuthSession(): void {
  state = {
    accessToken: null,
    tenantId: null,
    actorId: null,
    permissions: [],
  }
}

export function subscribeUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener)
  return () => {
    unauthorizedListeners.delete(listener)
  }
}

export function notifyUnauthorized(): void {
  clearAuthSession()
  for (const listener of unauthorizedListeners) {
    listener()
  }
}
