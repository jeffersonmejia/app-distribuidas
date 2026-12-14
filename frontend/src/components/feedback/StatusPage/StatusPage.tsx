// SOLID: SRP — RENDERIZA PÁGINAS DE ESTADO GENÉRICAS (4xx Y 5xx) SIN EXPONER CÓDIGOS HTTP POR SEGURIDAD.

import type { ReactNode } from 'react'
import { Button } from '../../ui'
import { useRouter } from '../../../app/router'
import './StatusPage.css'

export type StatusPageVariant =
  | 'not_found'
  | 'forbidden'
  | 'unauthorized'
  | 'bad_request'
  | 'rate_limited'
  | 'server_error'
  | 'service_unavailable'

export interface StatusPageProps {
  variant: StatusPageVariant
  onRetry?: () => void
}

interface StatusCopy {
  title: string
  message: string
  primaryLabel: string
  primaryPath?: string
  icon: ReactNode
  tone: 'neutral' | 'warning' | 'error'
}

const STATUS_COPY: Record<StatusPageVariant, StatusCopy> = {
  not_found: {
    title: 'No encontramos esta página',
    message: 'El recurso que buscas no está disponible o cambió de ubicación.',
    primaryLabel: 'Volver al inicio',
    primaryPath: '/',
    tone: 'neutral',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="11" cy="11" r="7.5" stroke="currentColor" strokeWidth="1.75" />
        <path d="m16.5 16.5 4 4M9 9l4 4m0-4-4 4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
    ),
  },
  forbidden: {
    title: 'Acceso restringido',
    message: 'No cuentas con los permisos necesarios para consultar esta sección.',
    primaryLabel: 'Volver al inicio',
    primaryPath: '/',
    tone: 'warning',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="5" y="11" width="14" height="9" rx="2.5" stroke="currentColor" strokeWidth="1.75" />
        <path d="M8 11V8a4 4 0 1 1 8 0v3" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
    ),
  },
  unauthorized: {
    title: 'Sesión no verificada',
    message: 'Tu sesión expiró o necesitas autenticarte nuevamente para continuar.',
    primaryLabel: 'Ir a iniciar sesión',
    primaryPath: '/login',
    tone: 'warning',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.75" />
        <path d="M5 19.5a7 7 0 0 1 14 0" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
    ),
  },
  bad_request: {
    title: 'No pudimos procesar la solicitud',
    message: 'Verifica la información ingresada e intenta nuevamente.',
    primaryLabel: 'Volver al inicio',
    primaryPath: '/',
    tone: 'warning',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
        <path d="M12 8v5m0 3.25h.01" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    ),
  },
  rate_limited: {
    title: 'Demasiadas solicitudes',
    message: 'Espera unos instantes antes de volver a realizar esta acción.',
    primaryLabel: 'Volver al inicio',
    primaryPath: '/',
    tone: 'warning',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
        <path d="M12 7v5l3.5 2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
    ),
  },
  server_error: {
    title: 'Ocurrió un inconveniente inesperado',
    message: 'No pudimos completar esta operación en este momento. Intenta nuevamente más tarde.',
    primaryLabel: 'Volver al inicio',
    primaryPath: '/',
    tone: 'error',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 3.5 2.8 19.5h18.4L12 3.5Z"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path d="M12 10v4.2m0 2.8h.01" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    ),
  },
  service_unavailable: {
    title: 'Servicio temporalmente no disponible',
    message: 'Estamos restableciendo la conexión del sistema. Intenta nuevamente en unos momentos.',
    primaryLabel: 'Volver al inicio',
    primaryPath: '/',
    tone: 'neutral',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M6.5 19h11a4 4 0 0 0 .8-7.92A5.5 5.5 0 0 0 7.6 9.5 3.5 3.5 0 0 0 6.5 19Z"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path d="M9.5 14.5h5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
    ),
  },
}

export function StatusPage({ variant, onRetry }: StatusPageProps) {
  const { navigate } = useRouter()
  const copy = STATUS_COPY[variant]

  return (
    <section className="status-page" aria-labelledby="status-page-title">
      <div className="status-page__card">
        <div className={`status-page__icon status-page__icon--${copy.tone}`}>
          {copy.icon}
        </div>
        <h1 id="status-page-title" className="status-page__title">
          {copy.title}
        </h1>
        <p className="status-page__message">{copy.message}</p>
        <div className="status-page__actions">
          {onRetry ? (
            <Button type="button" variant="secondary" onClick={onRetry}>
              Reintentar
            </Button>
          ) : null}
          {copy.primaryPath ? (
            <Button type="button" variant="primary" onClick={() => navigate(copy.primaryPath!, { replace: true })}>
              {copy.primaryLabel}
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  )
}
