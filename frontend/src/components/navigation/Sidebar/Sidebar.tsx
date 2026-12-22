import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from '../../../app/router/Link'
import { useSession } from '../../../features/identity/hooks'
import { UserMenu } from '../../../features/identity/components/UserMenu'
import { NotificationBell } from '../../../features/identity/components/NotificationBell/NotificationBell'
import { getAuthSession } from '../../../lib/sessionStore'
import { isPathIncludedInPlan } from '../../../features/billing/utils/planAccess'
import { readOrgLogo, subscribeOrgLogo } from '../../../features/settings/services/orgLogoStore'
import './Sidebar.css'

// SOLID: SRP - RENDERIZA LA BARRA LATERAL PRINCIPAL DE NAVEGACION GLOBAL DEL ERP + CRM.

export interface NavItemConfig {
  path: string
  label: string
  shortLabel?: string
  icon: () => ReactNode
}

export interface SidebarProps {
  currentPath: string
  footer?: ReactNode
}

function DashboardIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.75" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.75" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.75" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  )
}

function AccountingIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M3 9.5 12 4l9 5.5H3Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
      <path d="M5.5 9.5v8M10 9.5v8M14 9.5v8M18.5 9.5v8M3 17.5h18M2.5 20.5h19" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  )
}

function CustomersIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <circle cx="9.5" cy="8" r="3" stroke="currentColor" strokeWidth="1.75" />
      <path d="M20.5 19v-1a4 4 0 0 0-3-3.87M16 5.13a3 3 0 0 1 0 5.75" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  )
}

function InventoryIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
      <path d="M3.27 6.96 12 12.01l8.73-5.05M12 22.08V12" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ReceiptLongIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M7 3h10a2 2 0 0 1 2 2v16l-2.5-1.5L14 21l-2-1.5L10 21l-2.5-1.5L5 21V5a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
      <path d="M8.5 8h7M8.5 12h7M8.5 16h4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  )
}

function ProjectsIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <rect x="3" y="4" width="18" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.75" />
      <path d="M7.5 8v8M12 8v5M16.5 8v7" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  )
}

function MarketingIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="m3 11 14-6v14L3 13v-2Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
      <path d="M7 14v4.5a1.5 1.5 0 0 0 2.4 1.2L12 18" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M17 9a3 3 0 0 1 0 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  )
}

function SettingsIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" stroke="currentColor" strokeWidth="1.75" />
      <path d="M19 12a7 7 0 0 0-.1-1l2.1-1.6-1.5-2.6-2.5 1a7.2 7.2 0 0 0-1.7-1l-.4-2.6h-3l-.4 2.6c-.6.2-1.2.6-1.7 1l-2.5-1-1.5 2.6L5.1 11a7 7 0 0 0 0 2l-2.1 1.6 1.5 2.6 2.5-1c.5.4 1.1.8 1.7 1l.4 2.6h3l.4-2.6c.6-.2 1.2-.6 1.7-1l2.5 1 1.5-2.6L18.9 13c.1-.3.1-.7.1-1Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
    </svg>
  )
}

export const SIDEBAR_NAV_ITEMS: NavItemConfig[] = [
  { path: '/', label: 'Panel general', shortLabel: 'Inicio', icon: DashboardIcon },
  { path: '/accounting', label: 'Contabilidad', shortLabel: 'Contab.', icon: AccountingIcon },
  { path: '/crm', label: 'Clientes', shortLabel: 'Clientes', icon: CustomersIcon },
  { path: '/inventory', label: 'Inventario', shortLabel: 'Stock', icon: InventoryIcon },
  { path: '/pos', label: 'Ventas', shortLabel: 'Ventas', icon: ReceiptLongIcon },
  { path: '/projects', label: 'Proyectos', shortLabel: 'Proyectos', icon: ProjectsIcon },
  { path: '/marketing', label: 'Marketing', shortLabel: 'Marketing', icon: MarketingIcon },
  { path: '/settings', label: 'Configuración', shortLabel: 'Ajustes', icon: SettingsIcon },
]

export function isSidebarItemActive(itemPath: string, currentPath: string): boolean {
  if (itemPath === '/') {
    return currentPath === '/'
  }
  return currentPath === itemPath || currentPath.startsWith(itemPath + '/')
}

function BrandIcon() {
  return (
    <svg className="app-sidebar__brand-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 9.5V5.65M14.32 11.07l3.65-1.46M13.44 14.04l2.41 3.41M10.56 14.04l-2.41 3.41M9.68 11.07 6.03 9.61"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.75" />
      <circle cx="12" cy="4" r="1.65" stroke="currentColor" strokeWidth="1.65" />
      <circle cx="19.5" cy="9" r="1.65" stroke="currentColor" strokeWidth="1.65" />
      <circle cx="16.8" cy="18.8" r="1.65" stroke="currentColor" strokeWidth="1.65" />
      <circle cx="7.2" cy="18.8" r="1.65" stroke="currentColor" strokeWidth="1.65" />
      <circle cx="4.5" cy="9" r="1.65" stroke="currentColor" strokeWidth="1.65" />
    </svg>
  )
}

function AdminShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
      <path d="m9.2 12.2 1.9 1.9 3.8-4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Sidebar({ currentPath, footer }: SidebarProps) {
  const { user, isLoading } = useSession()
  const [orgLogo, setOrgLogo] = useState<string | null>(() => readOrgLogo())
  const [moreOpen, setMoreOpen] = useState(false)
  useEffect(() => subscribeOrgLogo(setOrgLogo), [])

  useEffect(() => {
    if (!moreOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [moreOpen])

  const showSkeletons = isLoading && Boolean(getAuthSession().accessToken)
  const permissions = user?.permissions?.length ? user.permissions : getAuthSession().permissions
  const isAdmin = permissions.includes('tenancy:onboarding:manage')
  const navItems: NavItemConfig[] = isAdmin
    ? [
        SIDEBAR_NAV_ITEMS[0],
        { path: '/admin', label: 'Administración', shortLabel: 'Admin', icon: AdminShieldIcon },
        ...SIDEBAR_NAV_ITEMS.slice(1),
      ]
    : SIDEBAR_NAV_ITEMS

  const visibleItems = navItems.filter((item) => isPathIncludedInPlan(item.path, getAuthSession().permissions))
  const hasMobileOverflow = visibleItems.length > 5
  const overflowItems = hasMobileOverflow ? visibleItems.slice(4) : []
  const isOverflowActive = overflowItems.some((item) => isSidebarItemActive(item.path, currentPath))

  return (
    <aside className="app-sidebar" aria-label="Navegación principal">
      <div className="app-sidebar__top">
        <Link to="/" className="app-sidebar__brand" title="ERP" aria-label="Ir a Panel general">
          {orgLogo ? (
            <img src={orgLogo} alt="Logotipo de la organización" className="app-sidebar__brand-img" />
          ) : (
            <BrandIcon />
          )}
          <span className="app-sidebar__tooltip" aria-hidden="true">
            ERP
          </span>
        </Link>

        <nav className="app-sidebar__nav" aria-label="Módulos del sistema">
          {showSkeletons ? (
            <div className="app-sidebar__skeletons" aria-label="Cargando secciones" role="status">
              {SIDEBAR_NAV_ITEMS.map((item) => (
                <span key={item.path} className="app-sidebar__skeleton" aria-hidden="true" />
              ))}
            </div>
          ) : (
            <>
              {visibleItems.map((item, idx) => {
                const isActive = isSidebarItemActive(item.path, currentPath)
                const isAdminItem = item.path === '/admin'
                const isMobileOverflow = hasMobileOverflow && idx >= 4
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`app-sidebar__item${isActive ? ' app-sidebar__item--active' : ''}${isAdminItem ? ' app-sidebar__item--admin' : ''}${isMobileOverflow ? ' app-sidebar__item--mobile-overflow' : ''}`}
                    title={item.label}
                    aria-label={item.label}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span className="app-sidebar__icon">{item.icon()}</span>
                    <span className="app-sidebar__mobile-label" aria-hidden="true">
                      {item.shortLabel ?? item.label}
                    </span>
                    <span className="app-sidebar__tooltip" aria-hidden="true">
                      {item.label}
                    </span>
                  </Link>
                )
              })}

              {hasMobileOverflow ? (
                <button
                  type="button"
                  className={`app-sidebar__item app-sidebar__more-btn${isOverflowActive || moreOpen ? ' app-sidebar__item--active' : ''}`}
                  aria-label="Más secciones"
                  aria-expanded={moreOpen}
                  aria-haspopup="menu"
                  onClick={() => setMoreOpen((open) => !open)}
                >
                  <span className="app-sidebar__icon" aria-hidden="true">
                    <svg fill="none" viewBox="0 0 24 24">
                      <circle cx="5.5" cy="12" r="1.75" fill="currentColor" />
                      <circle cx="12" cy="12" r="1.75" fill="currentColor" />
                      <circle cx="18.5" cy="12" r="1.75" fill="currentColor" />
                    </svg>
                  </span>
                  <span className="app-sidebar__mobile-label" aria-hidden="true">
                    Más
                  </span>
                </button>
              ) : null}
            </>
          )}
        </nav>
      </div>

      <div className="app-sidebar__footer">{footer ?? <><NotificationBell /><UserMenu /></>}</div>

      {moreOpen && hasMobileOverflow && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="app-sidebar__mobile-backdrop"
              onClick={() => setMoreOpen(false)}
              role="presentation"
            >
              <div
                className="app-sidebar__mobile-sheet"
                role="menu"
                aria-label="Más secciones del sistema"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="app-sidebar__mobile-sheet-grabber" aria-hidden="true" />
                <div className="app-sidebar__mobile-sheet-title">Más secciones</div>
                <div className="app-sidebar__mobile-sheet-list">
                  {overflowItems.map((item) => {
                    const isActive = isSidebarItemActive(item.path, currentPath)
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        role="menuitem"
                        className={`app-sidebar__mobile-sheet-item${isActive ? ' app-sidebar__mobile-sheet-item--active' : ''}`}
                        onClick={() => setMoreOpen(false)}
                      >
                        <span className="app-sidebar__icon">{item.icon()}</span>
                        <span>{item.label}</span>
                      </Link>
                    )
                  })}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </aside>
  )
}
