import { useEffect, useRef, useState } from 'react'
import { useSession } from '../../../features/identity/hooks/useSession'
import { useOrganizationSettings } from '../../../features/settings/hooks/useOrganizationSettings'
import {
  DASHBOARD_SECTIONS,
  useDashboardSection,
} from '../../../features/dashboard/state/dashboardSectionStore'
import './TopBar.css'

// SOLID: SRP - RENDERIZA LA BARRA SUPERIOR CON SUBSECCIONES DE RESUMEN A LA IZQUIERDA Y BUSCADOR EXPANDIBLE A LA DERECHA.

export interface TopBarProps {
  currentPath?: string
  organizationRuc?: string | null
}

export function TopBar({ currentPath = '/', organizationRuc }: TopBarProps) {
  const { tenant, user } = useSession()
  const { settings } = useOrganizationSettings()
  const [activeSection, setActiveSection] = useDashboardSection()
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const searchInputRef = useRef<HTMLInputElement>(null)

  const isDashboard = currentPath === '/'
  const organizationName = tenant?.name ?? user?.tenantName ?? 'Organización'
  const resolvedRuc = organizationRuc !== undefined ? organizationRuc : (settings?.ruc ?? null)

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus()
    }
  }, [searchOpen])

  function handleOpenSearch() {
    setSearchOpen(true)
  }

  function handleCloseSearch() {
    setSearchOpen(false)
    setSearchQuery('')
  }

  return (
    <header className="app-topbar" aria-label="Barra superior">
      {/* Izquierda: subsecciones solo para Resumen (/), se ocultan suavemente al abrir el buscador */}
      <div
        className={`app-topbar__left${searchOpen ? ' app-topbar__left--hidden' : ''}`}
        aria-hidden={searchOpen ? 'true' : undefined}
      >
        {isDashboard ? (
          <nav className="app-topbar__subnav" aria-label="Subsecciones del resumen" role="tablist">
            {DASHBOARD_SECTIONS.map((section) => {
              const isActive = activeSection === section.id
              return (
                <button
                  key={section.id}
                  type="button"
                  role="tab"
                  tabIndex={searchOpen ? -1 : 0}
                  aria-selected={isActive}
                  className={`app-topbar__tab${isActive ? ' app-topbar__tab--active' : ''}`}
                  onClick={() => setActiveSection(section.id)}
                >
                  <span>{section.label}</span>
                  {isActive ? <span className="app-topbar__tab-indicator" aria-hidden="true" /> : null}
                </button>
              )
            })}
          </nav>
        ) : null}
      </div>

      {/* Derecha: buscador expandible tipo Instagram + contexto de organización */}
      <div className="app-topbar__meta">
        <div className={`app-topbar__ig-search${searchOpen ? ' app-topbar__ig-search--open' : ''}`}>
          {!searchOpen ? (
            <button
              type="button"
              className="app-topbar__search-trigger"
              aria-label="Abrir buscador"
              title="Buscar"
              onClick={handleOpenSearch}
            >
              <svg className="app-topbar__search-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M11 19a8 8 0 1 1 5.29-14l.01.01A8 8 0 0 1 11 19Zm10 2-4.35-4.35"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          ) : (
            <div className="app-topbar__search-box">
              <svg className="app-topbar__search-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M11 19a8 8 0 1 1 5.29-14l.01.01A8 8 0 0 1 11 19Zm10 2-4.35-4.35"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
              <input
                ref={searchInputRef}
                className="app-topbar__search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    handleCloseSearch()
                  }
                }}
                placeholder="Buscar clientes, facturas, productos..."
                aria-label="Buscar clientes, facturas, transacciones"
              />
              <button
                type="button"
                className="app-topbar__search-close"
                aria-label="Cerrar buscador"
                onClick={handleCloseSearch}
              >
                ✕
              </button>
            </div>
          )}
        </div>

        <div className="app-topbar__org" aria-label={`Organización actual: ${organizationName}`}>
          <svg className="app-topbar__org-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M4 20h16M7 20V7l5-3 5 3v13M9 10h2m-2 4h2m4-4h2m-2 4h2"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="app-topbar__org-name" title={organizationName}>
            {organizationName}
          </span>
          {resolvedRuc ? (
            <span className="app-topbar__org-ruc">RUC {resolvedRuc}</span>
          ) : null}
        </div>
      </div>
    </header>
  )
}
