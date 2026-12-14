//SOLID: SRP — ESTRUCTURA UN MÓDULO CON UNA BARRA ÚNICA (PESTAÑAS + CONTEXTO) Y CONTENIDO AJUSTADO AL ALTO DISPONIBLE SIN SCROLL DE PÁGINA.

import type { ReactNode } from 'react'
import { ModuleBar } from '../../../components/navigation/ModuleBar'
import { getModulePanelId, getModuleTabId } from '../../../components/navigation/ModuleTabs'
import './ModuleLayout.css'

export interface ModuleLayoutProps {
  tabs?: ReactNode
  activeTabId?: string
  idPrefix?: string
  showGlobalSearch?: boolean
  children: ReactNode
  className?: string
  bodyClassName?: string
}

export function ModuleLayout({
  tabs,
  activeTabId,
  idPrefix,
  showGlobalSearch = false,
  children,
  className = '',
  bodyClassName = '',
}: ModuleLayoutProps) {
  const hasPanelLinkage = activeTabId !== undefined && idPrefix !== undefined

  return (
    <section className={`module-layout ${className}`.trim()}>
      <ModuleBar tabs={tabs} showGlobalSearch={showGlobalSearch} />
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
