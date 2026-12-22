import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Sidebar } from '../../../components/navigation/Sidebar'
import './AppLayout.css'

// SOLID: SRP - ESTRUCTURA EL CONTENEDOR PRINCIPAL, SKIP LINK, SIDEBAR Y SKELETON SUAVE ENTRE SECCIONES.

export interface AppLayoutProps {
  currentPath: string
  children: ReactNode
}

export function AppLayout({ currentPath, children }: AppLayoutProps) {
  const prevPathRef = useRef(currentPath)
  const [transitioning, setTransitioning] = useState(false)

  useEffect(() => {
    if (prevPathRef.current === currentPath) return
    prevPathRef.current = currentPath
    setTransitioning(true)
    const timer = window.setTimeout(() => setTransitioning(false), 220)
    return () => window.clearTimeout(timer)
  }, [currentPath])

  return (
    <div className="app-layout">
      <a href="#main-content" className="app-layout__skip-link">
        Saltar al contenido principal
      </a>

      <Sidebar currentPath={currentPath} />

      <main id="main-content" className="app-layout__content" tabIndex={-1}>
        {transitioning ? (
          <div className="app-layout__section-skeleton" role="status" aria-label="Cargando sección">
            <div className="app-layout__skeleton-bar app-layout__skeleton-bar--hero" />
            <div className="app-layout__skeleton-grid">
              <div className="app-layout__skeleton-card" />
              <div className="app-layout__skeleton-card" />
              <div className="app-layout__skeleton-card" />
            </div>
            <div className="app-layout__skeleton-bar app-layout__skeleton-bar--table" />
          </div>
        ) : null}
        {children}
      </main>
    </div>
  )
}
