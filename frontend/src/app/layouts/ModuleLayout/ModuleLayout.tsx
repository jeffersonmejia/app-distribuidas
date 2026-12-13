//SOLID: SRP — ESTRUCTURA UN MÓDULO CON PESTAÑAS SUPERIORES OPCIONALES Y CONTENIDO AJUSTADO AL ALTO DISPONIBLE SIN SCROLL DE PÁGINA.

import type { ReactNode } from 'react'
import { getModulePanelId, getModuleTabId } from '../../../components/navigation/ModuleTabs'
import './ModuleLayout.css'

export interface ModuleLayoutProps {
  tabs?: ReactNode
  activeTabId?: string
  idPrefix?: string
  children: ReactNode
  className?: string
  bodyClassName?: string
}

export function ModuleLayout({
  tabs,
  activeTabId,
  idPrefix,
  children,
  className = '',
  bodyClassName = '',
}: ModuleLayoutProps) {
  const hasPanelLinkage = activeTabId !== undefined && idPrefix !== undefined

  return (
    <section className={`module-layout ${className}`.trim()}>
      {tabs ? <div className="module-layout__tabs">{tabs}</div> : null}
      <div
        className={`module-layout__body ${bodyClassName}`.trim()}
        role={hasPanelLinkage ? 'tabpanel' : undefined}
        id={hasPanelLinkage ? getModulePanelId(idPrefix!, activeTabId!) : undefined}
        aria-labelledby={hasPanelLinkage ? getModuleTabId(idPrefix!, activeTabId!) : undefined}
        tabIndex={hasPanelLinkage ? 0 : undefined}
      >
        {children}
      </div>
    </section>
  )
}
