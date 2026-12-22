// SOLID: SRP — ALMACENA LA SESIÓN ACTIVA EN MEMORIA Y SESSIONSTORAGE PARA PERSISTIR AL RECARGAR LA PESTAÑA.

export interface AuthSessionState {
  accessToken: string | null
  idToken?: string | null
  tenantId: string | null
  actorId: string | null
  permissions: string[]
}

const SESSION_STORAGE_KEY = 'erp.auth.session'

type UnauthorizedListener = () => void

function readPersistedSession(): AuthSessionState {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) {
      return { accessToken: null, idToken: null, tenantId: null, actorId: null, permissions: [] }
    }
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) {
      return { accessToken: null, idToken: null, tenantId: null, actorId: null, permissions: [] }
    }
    const parsed = JSON.parse(raw) as Partial<AuthSessionState>
    return {
      accessToken: typeof parsed.accessToken === 'string' && parsed.accessToken.trim() !== '' ? parsed.accessToken : null,
      idToken: typeof parsed.idToken === 'string' && parsed.idToken.trim() !== '' ? parsed.idToken : null,
      tenantId: typeof parsed.tenantId === 'string' && parsed.tenantId.trim() !== '' ? parsed.tenantId : null,
      actorId: typeof parsed.actorId === 'string' && parsed.actorId.trim() !== '' ? parsed.actorId : null,
      permissions: Array.isArray(parsed.permissions)
        ? parsed.permissions.filter((p): p is string => typeof p === 'string')
        : [],
    }
  } catch {
    return { accessToken: null, idToken: null, tenantId: null, actorId: null, permissions: [] }
  }
}

function writePersistedSession(next: AuthSessionState): void {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) {
      return
    }
    if (!next.accessToken) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
      return
    }
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

let state: AuthSessionState = readPersistedSession()

const unauthorizedListeners = new Set<UnauthorizedListener>()
const sessionChangedListeners = new Set<UnauthorizedListener>()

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
    idToken: state.idToken ?? null,
    tenantId: state.tenantId ?? dev.tenantId,
    actorId: state.actorId,
    permissions: [...state.permissions],
  }
}

export function setAuthSession(next: Partial<AuthSessionState>): void {
  state = {
    accessToken: next.accessToken !== undefined ? next.accessToken : state.accessToken,
    idToken: next.idToken !== undefined ? next.idToken : (state.idToken ?? null),
    tenantId: next.tenantId !== undefined ? next.tenantId : state.tenantId,
    actorId: next.actorId !== undefined ? next.actorId : state.actorId,
    permissions: next.permissions !== undefined ? [...next.permissions] : state.permissions,
  }
  writePersistedSession(state)
}

export function clearAuthSession(): void {
  state = {
    accessToken: null,
    idToken: null,
    tenantId: null,
    actorId: null,
    permissions: [],
  }
  writePersistedSession(state)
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

export function subscribeSessionChanged(listener: UnauthorizedListener): () => void {
  sessionChangedListeners.add(listener)
  return () => {
    sessionChangedListeners.delete(listener)
  }
}

export function notifySessionChanged(): void {
  for (const listener of sessionChangedListeners) {
    listener()
  }
}
