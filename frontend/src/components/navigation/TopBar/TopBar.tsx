import { useSession } from '../../../features/identity/hooks/useSession'
import { useOrganizationSettings } from '../../../features/settings/hooks/useOrganizationSettings'
import './TopBar.css'

// SOLID: SRP - RENDERIZA LA BARRA SUPERIOR CON BUSCADOR DESACTIVADO Y CONTEXTO DE ORGANIZACION.

export interface TopBarProps {
  organizationRuc?: string | null
}

export function TopBar({ organizationRuc }: TopBarProps) {
  const { tenant, user } = useSession()
  const { settings } = useOrganizationSettings()

  const organizationName = tenant?.name ?? user?.tenantName ?? 'Organización'
  const resolvedRuc = organizationRuc !== undefined ? organizationRuc : (settings?.ruc ?? null)

  return (
    <header className="app-topbar" aria-label="Barra superior">
      <div
        className="app-topbar__search"
        aria-disabled="true"
        title="Próximamente"
      >
        <svg className="app-topbar__search-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M11 19a8 8 0 1 1 5.29-14l.01.01A8 8 0 0 1 11 19Zm10 2-4.35-4.35"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
        <input
          className="app-topbar__search-input"
          type="search"
          placeholder="Buscar clientes, facturas, transacciones…"
          disabled
          aria-disabled="true"
          aria-label="Buscar clientes, facturas, transacciones"
          aria-describedby="topbar-search-description"
          tabIndex={-1}
        />
        <span id="topbar-search-description" className="app-topbar__sr-only">
          Próximamente
        </span>
      </div>

      <div className="app-topbar__meta">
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
