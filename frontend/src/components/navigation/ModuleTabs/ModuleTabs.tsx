//SOLID: SRP — RENDERIZA UNA BARRA DE PESTAÑAS ACCESIBLE CON SUBRAYADO ACTIVO Y NAVEGACIÓN POR TECLADO.

import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { getModulePanelId, getModuleTabId } from './moduleTabIds'
import './ModuleTabs.css'

export interface ModuleTabItem<T extends string = string> {
  id: T
  label: string
  count?: number | string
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
