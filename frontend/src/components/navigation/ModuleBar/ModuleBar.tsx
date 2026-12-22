// SOLID: SRP — UNIFICA PESTAÑAS, BUSCADOR GLOBAL OPCIONAL Y CONTEXTO DE ORGANIZACIÓN EN UNA SOLA FILA.

import { useContext, useEffect, useState, type ReactNode } from 'react'
import { RouterContext } from '../../../app/router/router'
import { useSession } from '../../../features/identity/hooks/useSession'
import { useOrganizationSettings } from '../../../features/settings/hooks/useOrganizationSettings'
import { ModuleGuideModal } from '../../../features/module-guide/components/ModuleGuideModal'
import {
  getCurrentTheme,
  saveThemePreference,
  subscribeTheme,
  type AppTheme,
} from '../../../features/identity/services/themePreference'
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
  const router = useContext(RouterContext)
  const { tenant, user } = useSession()
  const { settings } = useOrganizationSettings()
  const [isOnline, setIsOnline] = useState<boolean>(getOnlineStatus)
  const [guideOpen, setGuideOpen] = useState(false)
  const [theme, setTheme] = useState<AppTheme>(getCurrentTheme)
  const currentPath = router?.pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/')

  useEffect(() => subscribeTheme(setTheme), [])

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
        <button
          type="button"
          className="module-bar__guide-btn"
          onClick={() => setGuideOpen(true)}
          title="Abrir guía interactiva de este módulo"
          aria-label="Guía del módulo"
        >
          <svg className="module-bar__guide-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>Guía</span>
        </button>

        <button
          type="button"
          className="module-bar__theme-btn"
          onClick={() => void saveThemePreference(theme === 'dark' ? 'light' : 'dark')}
          title={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
          aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
        >
          {theme === 'dark' ? (
            <svg className="module-bar__guide-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.75" />
              <path d="M12 3v2M12 19v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M3 12h2M19 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
            </svg>
          ) : (
            <svg className="module-bar__guide-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
          <span>{theme === 'dark' ? 'Claro' : 'Oscuro'}</span>
        </button>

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
      {guideOpen ? <ModuleGuideModal pathname={currentPath} onClose={() => setGuideOpen(false)} /> : null}
    </header>
  )
}
