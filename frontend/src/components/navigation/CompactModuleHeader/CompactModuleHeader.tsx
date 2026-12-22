//SOLID: SRP — RENDERIZA UN ENCABEZADO DE MÓDULO COMPACTO EN UNA SOLA FILA CON DEGRADADO DE MARCA Y ACCIONES.

import type { ReactNode } from 'react'
import './CompactModuleHeader.css'

export interface CompactModuleHeaderProps {
  title: string
  description?: string
  badgeText?: string
  searchPlaceholder?: string
  searchValue?: string
  onSearchChange?: (value: string) => void
  actions?: ReactNode
  className?: string
}

export function CompactModuleHeader({
  title,
  description,
  badgeText,
  searchPlaceholder = 'Buscar...',
  searchValue,
  onSearchChange,
  actions,
  className = '',
}: CompactModuleHeaderProps) {
  return (
    <header className={`compact-module-header ${className}`.trim()}>
      <div className="compact-module-header__bubbles" aria-hidden="true">
        <span className="compact-module-header__bubble compact-module-header__bubble--1" />
        <span className="compact-module-header__bubble compact-module-header__bubble--2" />
        <span className="compact-module-header__bubble compact-module-header__bubble--3" />
        <span className="compact-module-header__bubble compact-module-header__bubble--4" />
        <span className="compact-module-header__bubble compact-module-header__bubble--5" />
        <span className="compact-module-header__bubble compact-module-header__bubble--6" />
      </div>

      <div className="compact-module-header__inner">
        <div className="compact-module-header__info">
          <div className="compact-module-header__title-row">
            {badgeText ? (
              <span className="compact-module-header__badge">{badgeText}</span>
            ) : null}
            <h1 className="compact-module-header__title">{title}</h1>
          </div>
          {description ? (
            <p className="compact-module-header__description">{description}</p>
          ) : null}
        </div>

        {(onSearchChange || actions) ? (
          <div className="compact-module-header__controls">
            {onSearchChange ? (
              <div className="compact-module-header__search">
                <span className="compact-module-header__search-icon" aria-hidden="true">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </span>
                <input
                  type="search"
                  className="compact-module-header__search-input"
                  placeholder={searchPlaceholder}
                  value={searchValue ?? ''}
                  onChange={(e) => onSearchChange(e.target.value)}
                  aria-label={searchPlaceholder}
                />
              </div>
            ) : null}

            {actions ? <div className="compact-module-header__actions">{actions}</div> : null}
          </div>
        ) : null}
      </div>
    </header>
  )
}
