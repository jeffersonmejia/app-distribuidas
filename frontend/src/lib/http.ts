// SOLID: SRP — CLIENTE HTTP COMPARTIDO QUE INYECTA AUTHORIZATION Y X-TENANT-ID DESDE MEMORIA.

import { getAuthSession, notifyUnauthorized } from './sessionStore'

export function getApiBaseUrl(): string {
  const raw = import.meta.env['VITE_API_BASE_URL']
  return typeof raw === 'string' ? raw.trim().replace(/\/+$/, '') : ''
}

export function buildAuthHeaders(extra?: HeadersInit, includeTenant = true): Record<string, string> {
  const session = getAuthSession()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  if (session.accessToken) {
    headers['Authorization'] = `Bearer ${session.accessToken}`
  }
  if (includeTenant && session.tenantId) {
    headers['X-Tenant-ID'] = session.tenantId
  }

  if (extra) {
    const merged = new Headers(extra)
    merged.forEach((value, key) => {
      headers[key] = value
    })
  }

  return headers
}

export interface ApiFetchOptions extends RequestInit {
  includeTenant?: boolean
  notifyOnUnauthorized?: boolean
}

export async function apiFetch(path: string, options: ApiFetchOptions = {}): Promise<Response> {
  const { includeTenant = true, notifyOnUnauthorized = true, headers: extraHeaders, ...init } = options
  const url = `${getApiBaseUrl()}${path}`
  const response = await fetch(url, {
    ...init,
    headers: buildAuthHeaders(extraHeaders, includeTenant),
  })

  if (response.status === 401 && notifyOnUnauthorized) {
    notifyUnauthorized()
  }

  return response
}
