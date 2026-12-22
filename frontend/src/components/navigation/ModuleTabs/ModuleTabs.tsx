//SOLID: SRP — RENDERIZA UNA BARRA DE PESTAÑAS ACCESIBLE CON SUBRAYADO ACTIVO Y NAVEGACIÓN POR TECLADO.

import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { getModulePanelId, getModuleTabId } from './moduleTabIds'
import './ModuleTabs.css'

export interface ModuleTabItem<T extends string = string> {
  id: T
  label: string
  count?: number | string
  icon?: ReactNode
}

function renderDefaultTabIcon(id: string, label: string): ReactNode {
  const key = `${id} ${label}`.toLowerCase()
  if (key.includes('analit') || key.includes('graf')) {
    return (
      <svg className="module-tabs__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 18V9m6 9V5m6 13v-6m4 6H3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  if (key.includes('indicador') || key.includes('metric') || key.includes('resumen')) {
    return (
      <svg className="module-tabs__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 15.5 9.5 10l4 4L20 7.5M16 7.5h4v4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  if (key.includes('operacion') || key.includes('movimiento') || key.includes('venta') || key.includes('pos')) {
    return (
      <svg className="module-tabs__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M7 7h12l-1.5 7.5h-9L6 4.5H3.5M9.5 18.5a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm7 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  if (key.includes('usuario') || key.includes('cliente') || key.includes('rol')) {
    return (
      <svg className="module-tabs__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm11 8.5v-1a3.5 3.5 0 0 0-2.5-3.35M15.5 4.8a3 3 0 0 1 0 5.4" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  if (key.includes('empresa') || key.includes('organiza') || key.includes('gestion')) {
    return (
      <svg className="module-tabs__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 20h16M6.5 20V6.5L12 3.5l5.5 3V20M9.5 10h1.5m-1.5 3.5h1.5m2-3.5h1.5m-1.5 3.5h1.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  if (key.includes('apariencia') || key.includes('tema')) {
    return (
      <svg className="module-tabs__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.9-.7 1.9-1.6 0-.5-.2-.9-.5-1.3-.3-.4-.4-.7-.4-1.1 0-.9.7-1.5 1.6-1.5h1.9a4 4 0 0 0 4-4c0-4.2-3.8-7.5-8.5-7.5Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  if (key.includes('producto') || key.includes('stock') || key.includes('invent')) {
    return (
      <svg className="module-tabs__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Zm0 9L4 7.5M12 12l8-4.5M12 12v9" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  if (key.includes('diario') || key.includes('asiento') || key.includes('contab')) {
    return (
      <svg className="module-tabs__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6.5 4h11A1.5 1.5 0 0 1 19 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5v-13A1.5 1.5 0 0 1 6.5 4Zm2.5 4h6M9 12h6M9 16h4" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  return (
    <svg className="module-tabs__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.65" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.65" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.65" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.65" />
    </svg>
  )
}

export interface ModuleTabsProps<T extends string = string> {
  tabs: ModuleTabItem<T>[]
  activeTab: T
  onChange: (id: T) => void
  ariaLabel?: string
  idPrefix?: string
  className?: string
  children?: ReactNode
}

export function ModuleTabs<T extends string = string>({
  tabs,
  activeTab,
  onChange,
  ariaLabel = 'Secciones del módulo',
  idPrefix,
  className = '',
  children,
}: ModuleTabsProps<T>) {
  const generatedId = useId()
  const prefix = idPrefix ?? generatedId
  const tabRefs = useRef<Partial<Record<T, HTMLButtonElement | null>>>({})

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (tabs.length === 0) return

    const currentIndex = tabs.findIndex((tab) => tab.id === activeTab)
    if (currentIndex < 0) return

    let nextIndex = currentIndex

    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % tabs.length
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = tabs.length - 1
    } else {
      return
    }

    event.preventDefault()
    const nextTab = tabs[nextIndex]
    if (!nextTab) return

    if (nextIndex !== currentIndex) {
      onChange(nextTab.id)
    }
    tabRefs.current[nextTab.id]?.focus()
  }

  return (
    <div className={`module-tabs ${className}`.trim()}>
      <div
        className="module-tabs__list"
        role="tablist"
        aria-label={ariaLabel}
        onKeyDown={handleKeyDown}
      >
        {tabs.map((tab) => {
          const isSelected = tab.id === activeTab
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el
              }}
              id={getModuleTabId(prefix, tab.id)}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={getModulePanelId(prefix, tab.id)}
              tabIndex={isSelected ? 0 : -1}
              className={`module-tabs__tab${isSelected ? ' module-tabs__tab--active' : ''}`}
              onClick={() => onChange(tab.id)}
            >
              {tab.icon ?? renderDefaultTabIcon(tab.id, tab.label)}
              <span className="module-tabs__label">{tab.label}</span>
              {tab.count !== undefined ? (
                <span className="module-tabs__count">{tab.count}</span>
              ) : null}
            </button>
          )
        })}
      </div>

      {children !== undefined ? (
        <div
          id={getModulePanelId(prefix, activeTab)}
          role="tabpanel"
          aria-labelledby={getModuleTabId(prefix, activeTab)}
          tabIndex={0}
          className="module-tabs__panel"
        >
          {children}
        </div>
      ) : null}
    </div>
  )
}
