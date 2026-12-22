// SOLID: SRP — UNIFICA PESTAÑAS, BUSCADOR GLOBAL OPCIONAL Y CONTEXTO DE ORGANIZACIÓN EN UNA SOLA FILA.

import { useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { RouterContext } from '../../../app/router/router'
import { useSession } from '../../../features/identity/hooks/useSession'
import { useOrganizationSettings } from '../../../features/settings/hooks/useOrganizationSettings'
import { ModuleGuideModal } from '../../../features/module-guide/components/ModuleGuideModal'
import {
  getCurrentThemeState,
  saveThemePreference,
  subscribeTheme,
  THEME_ACCENTS,
  type AppAccent,
  type ThemeState,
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
  const [themeState, setThemeState] = useState<ThemeState>(getCurrentThemeState)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [bubblingId, setBubblingId] = useState<string | null>(null)
  const paletteRef = useRef<HTMLDivElement | null>(null)
  const currentPath = router?.pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/')

  useEffect(() => subscribeTheme(setThemeState), [])

  useEffect(() => {
    if (!paletteOpen) return
    const handleOutside = (event: MouseEvent) => {
      if (paletteRef.current && !paletteRef.current.contains(event.target as Node)) {
        setPaletteOpen(false)
      }
    }
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPaletteOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [paletteOpen])

  const triggerBubble = (id: string) => {
    setBubblingId(id)
    window.setTimeout(() => setBubblingId((curr) => (curr === id ? null : curr)), 420)
  }

  const handleToggleDark = () => {
    const nextTheme = themeState.theme === 'dark' ? 'light' : 'dark'
    triggerBubble('dark-toggle')
    void saveThemePreference(nextTheme, themeState.accent)
  }

  const handleSelectAccent = (accent: AppAccent) => {
    triggerBubble(`accent-${accent}`)
    void saveThemePreference(themeState.theme, accent)
    setPaletteOpen(false)
  }

  const activeAccentOption =
    THEME_ACCENTS.find((option) => option.id === themeState.accent) ?? THEME_ACCENTS[0]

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
              d="M12 6.25c-1.8-1.35-4.4-1.85-7.25-1.5v13.1c2.85-.35 5.45.15 7.25 1.5m0-13.1c1.8-1.35 4.4-1.85 7.25-1.5v13.1c-2.85-.35-5.45.15-7.25 1.5m0-13.1v13.1"
              stroke="currentColor"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>Guía</span>
        </button>

        <div className="module-bar__theme-group">
          <button
            type="button"
            role="switch"
            aria-checked={themeState.theme === 'dark'}
            className={`ios-theme-switch${themeState.theme === 'dark' ? ' ios-theme-switch--dark' : ''}${bubblingId === 'dark-toggle' ? ' ios-bubble-pop' : ''}`}
            onClick={handleToggleDark}
            title={themeState.theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro mate'}
            aria-label={themeState.theme === 'dark' ? 'Modo oscuro activado' : 'Activar modo oscuro'}
          >
            <span className="ios-theme-switch__track" aria-hidden="true">
              <svg className="ios-theme-switch__sf ios-theme-switch__sf--sun" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7" />
                <path d="M12 2.75v2.1M12 19.15v2.1M4.75 12h-2M21.25 12h-2M5.8 5.8l1.45 1.45M16.75 16.75l1.45 1.45M18.2 5.8l-1.45 1.45M7.25 16.75L5.8 18.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
              <svg className="ios-theme-switch__sf ios-theme-switch__sf--moon" viewBox="0 0 24 24" fill="none">
                <path d="M20.2 14.3A7.8 7.8 0 0 1 9.7 3.8a8.2 8.2 0 1 0 10.5 10.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="ios-theme-switch__thumb" />
            </span>
          </button>

          <div className="module-bar__palette" ref={paletteRef}>
            <button
              type="button"
              className={`ios-accent-trigger${paletteOpen ? ' ios-accent-trigger--open' : ''}`}
              onClick={() => setPaletteOpen((open) => !open)}
              title={`Color del tema: ${activeAccentOption.label}`}
              aria-label="Cambiar color de tema"
              aria-expanded={paletteOpen}
              aria-haspopup="menu"
            >
              <span
                className="ios-accent-trigger__dot"
                style={{ backgroundColor: activeAccentOption.swatch }}
                aria-hidden="true"
              />
            </button>

            {paletteOpen ? (
              <div className="ios-accent-popover" role="menu" aria-label="Colores del tema">
                {THEME_ACCENTS.map((option) => {
                  const isActive = option.id === themeState.accent
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isActive}
                      aria-label={option.label}
                      title={option.label}
                      className={`ios-accent-bubble${isActive ? ' ios-accent-bubble--active' : ''}${bubblingId === `accent-${option.id}` ? ' ios-bubble-pop' : ''}`}
                      style={{ backgroundColor: option.swatch }}
                      onClick={() => handleSelectAccent(option.id)}
                    />
                  )
                })}
              </div>
            ) : null}
          </div>
        </div>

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
