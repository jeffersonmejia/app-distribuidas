// SOLID: SRP — UNIFICA PESTAÑAS, BUSCADOR GLOBAL OPCIONAL Y CONTEXTO DE ORGANIZACIÓN EN UNA SOLA FILA.

import { useEffect, useState, type ReactNode } from 'react'
import { useSession } from '../../../features/identity/hooks/useSession'
import { useOrganizationSettings } from '../../../features/settings/hooks/useOrganizationSettings'
import './ModuleBar.css'

function getOnlineStatus(): boolean {
  if (typeof navigator === 'undefined') {
    return true
  }
  return navigator.onLine
}

export interface ModuleBarProps {
  tabs?: ReactNode
  showGlobalSearch?: boolean
  organizationRuc?: string | null
}

export function ModuleBar({ tabs, showGlobalSearch = false, organizationRuc }: ModuleBarProps) {
  const { tenant, user } = useSession()
  const { settings } = useOrganizationSettings()
  const [isOnline, setIsOnline] = useState<boolean>(getOnlineStatus)

  useEffect(() => {
    function handleOnline() {
      setIsOnline(true)
    }

    function handleOffline() {
      setIsOnline(false)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const organizationName = tenant?.name ?? user?.tenantName ?? 'Organización'
  const resolvedRuc = organizationRuc !== undefined ? organizationRuc : (settings?.ruc ?? null)
  const statusLabel = isOnline ? 'Online' : 'Sin conexión'

  return (
    <header className="module-bar" aria-label="Barra del módulo">
      <div className="module-bar__tabs">{tabs}</div>

      <div className="module-bar__meta">
        {showGlobalSearch ? (
          <button
            type="button"
            className="module-bar__search-btn"
            disabled
            aria-disabled="true"
            title="Próximamente"
            aria-label="Buscar en el sistema"
          >
            <svg className="module-bar__search-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M11 19a8 8 0 1 1 5.29-14l.01.01A8 8 0 0 1 11 19Zm10 2-4.35-4.35"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
          </button>
        ) : null}

        <div className="module-bar__org" aria-label={`Organización actual: ${organizationName}`}>
          <svg className="module-bar__org-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M4 20h16M7 20V7l5-3 5 3v13M9 10h2m-2 4h2m4-4h2m-2 4h2"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="module-bar__org-name" title={organizationName}>
            {organizationName}
          </span>
          {resolvedRuc ? (
            <span className="module-bar__org-ruc">RUC {resolvedRuc}</span>
          ) : null}
        </div>

        <span className="module-bar__divider" aria-hidden="true" />

        <div
          className="module-bar__status"
          role="status"
          aria-live="polite"
          aria-label={`Estado de conexión: ${statusLabel}`}
        >
          <span
            className={`module-bar__status-dot ${isOnline ? 'module-bar__status-dot--online' : 'module-bar__status-dot--offline'}`}
            aria-hidden="true"
          />
          <span className="module-bar__status-label">{statusLabel}</span>
        </div>
      </div>
    </header>
  )
}
