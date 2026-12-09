import type { ReactNode } from 'react'
import { Link } from '../../../app/router/Link'
import { UserMenu } from '../../../features/identity/components/UserMenu'
import { NotificationBell } from '../../../features/identity/components/NotificationBell/NotificationBell'
import './Sidebar.css'

// SOLID: SRP - RENDERIZA LA BARRA LATERAL PRINCIPAL DE NAVEGACION GLOBAL DEL ERP + CRM.

export interface NavItemConfig {
  path: string
  label: string
  icon: () => ReactNode
}

export interface SidebarProps {
  currentPath: string
  footer?: ReactNode
}

function DashboardIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M4 4h7v7H4V4Zm9 0h7v4h-7V4Zm0 7h7v9h-7v-9ZM4 14h7v6H4v-6Z" fill="currentColor" />
    </svg>
  )
}

function AccountingIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M4 19h16M7 16V9m5 7V5m5 11v-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M4 7.5 9.5 4l4 2.5L20 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function CustomersIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="9.5" cy="8" r="3" stroke="currentColor" strokeWidth="1.8" />
      <path d="M20 19v-1a4 4 0 0 0-3-3.87M16 5.13a3 3 0 0 1 0 5.75" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function InventoryIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M3 7.5 12 3l9 4.5-9 4.5-9-4.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="m3 7.5 9 4.5 9-4.5M3 12l9 4.5 9-4.5M3 16.5 12 21l9-4.5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}

function ReceiptLongIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M7 3h10a2 2 0 0 1 2 2v16l-2.5-1.5L14 21l-2-1.5L10 21l-2.5-1.5L5 21V5a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8.5 8h7M8.5 12h7M8.5 16h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function ProjectsIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2Z" stroke="currentColor" strokeWidth="1.8" />
      <path d="m9 14 2 2 4-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function MarketingIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="m3 11 14-6v14L3 13v-2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M7 14v4.5a1.5 1.5 0 0 0 2.4 1.2L12 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M17 9a3 3 0 0 1 0 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function SettingsIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" stroke="currentColor" strokeWidth="1.8" />
      <path d="M19 12a7 7 0 0 0-.1-1l2.1-1.6-1.5-2.6-2.5 1a7.2 7.2 0 0 0-1.7-1l-.4-2.6h-3l-.4 2.6c-.6.2-1.2.6-1.7 1l-2.5-1-1.5 2.6L5.1 11a7 7 0 0 0 0 2l-2.1 1.6 1.5 2.6 2.5-1c.5.4 1.1.8 1.7 1l.4 2.6h3l.4-2.6c.6-.2 1.2-.6 1.7-1l2.5 1 1.5-2.6L18.9 13c.1-.3.1-.7.1-1Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  )
}

export const SIDEBAR_NAV_ITEMS: NavItemConfig[] = [
  { path: '/', label: 'Panel general', icon: DashboardIcon },
  { path: '/accounting', label: 'Contabilidad', icon: AccountingIcon },
  { path: '/crm', label: 'Clientes', icon: CustomersIcon },
  { path: '/inventory', label: 'Inventario', icon: InventoryIcon },
  { path: '/pos', label: 'Ventas', icon: ReceiptLongIcon },
  { path: '/projects', label: 'Proyectos', icon: ProjectsIcon },
  { path: '/marketing', label: 'Marketing', icon: MarketingIcon },
  { path: '/settings', label: 'Configuración', icon: SettingsIcon },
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
      <rect width="24" height="24" rx="8" fill="var(--brand)" />
      <circle cx="8" cy="8" r="1.2" fill="var(--text-on-brand)" />
      <circle cx="16" cy="8" r="1.2" fill="var(--text-on-brand)" />
      <circle cx="12" cy="16" r="1.2" fill="var(--text-on-brand)" />
      <path d="M9 9l2 5 4-5M9.2 8h5.6" stroke="var(--text-on-brand)" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

export function Sidebar({ currentPath, footer }: SidebarProps) {
  return (
    <aside className="app-sidebar" aria-label="Navegación principal">
      <div className="app-sidebar__top">
        <Link to="/" className="app-sidebar__brand" title="ERP + CRM" aria-label="Ir a Panel general">
          <BrandIcon />
        </Link>

        <nav className="app-sidebar__nav" aria-label="Módulos del sistema">
          {SIDEBAR_NAV_ITEMS.map((item) => {
            const isActive = isSidebarItemActive(item.path, currentPath)
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`app-sidebar__item${isActive ? ' app-sidebar__item--active' : ''}`}
                title={item.label}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="app-sidebar__icon">{item.icon()}</span>
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="app-sidebar__footer">{footer ?? <><NotificationBell /><UserMenu /></>}</div>
    </aside>
  )
}
