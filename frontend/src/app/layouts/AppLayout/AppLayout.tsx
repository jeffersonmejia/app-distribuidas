import type { ReactNode } from 'react'
import { Sidebar } from '../../../components/navigation/Sidebar'
import { TopBar } from '../../../components/navigation/TopBar/TopBar'
import './AppLayout.css'

// SOLID: SRP - ESTRUCTURA EL CONTENEDOR PRINCIPAL, SKIP LINK, SIDEBAR Y BARRA SUPERIOR.

export interface AppLayoutProps {
  currentPath: string
  children: ReactNode
}

export function AppLayout({ currentPath, children }: AppLayoutProps) {
  return (
    <div className="app-layout">
      <a href="#main-content" className="app-layout__skip-link">
        Saltar al contenido principal
      </a>

      <Sidebar currentPath={currentPath} />
      <TopBar currentPath={currentPath} />

      <main id="main-content" className="app-layout__content" tabIndex={-1}>
        {children}
      </main>
    </div>
  )
}
