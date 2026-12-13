// SOLID: SRP — PUNTO ÚNICO DE LECTURA DE LA CONFIGURACIÓN DE ENTORNO Y SESIÓN EN MEMORIA.

import { getApiBaseUrl } from '../../../lib/http'
import { getAuthSession } from '../../../lib/sessionStore'

export interface ApiConfig {
  dataSource: 'mock' | 'api'
  baseUrl: string
  /** Token de acceso vigente leído desde memoria (o fallback dev en modo desarrollo). */
  accessToken: string | null
  /** Tenant activo leído desde memoria (o fallback dev en modo desarrollo). */
  tenantId: string | null
}

//SOLID: SRP — CONSOLIDA LA LECTURA DE VARIABLES DE ENTORNO Y SESIÓN ACTIVA EN UN SOLO LUGAR.
export function getApiConfig(): ApiConfig {
  const raw = import.meta.env['VITE_DATA_SOURCE']
  const dataSource: 'mock' | 'api' = raw === 'api' ? 'api' : 'mock'
  const baseUrl = getApiBaseUrl()
  const session = getAuthSession()

  return {
    dataSource,
    baseUrl,
    accessToken: session.accessToken,
    tenantId: session.tenantId,
  }
}
