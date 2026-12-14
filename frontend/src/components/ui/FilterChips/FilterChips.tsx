// SOLID: SRP — AGRUPA FILTROS TIPO CHIP ACCESIBLES CON ESTILO SÓLIDO REUTILIZABLE FUERA DEL BANNER.

import './FilterChips.css'

export interface FilterChipItem<T extends string = string> {
  id: T
  label: string
  count?: number | string
}

export interface FilterChipsProps<T extends string = string> {
  items: FilterChipItem<T>[]
  activeId: T
  onSelect: (id: T) => void
  ariaLabel?: string
  className?: string
}

export function FilterChips<T extends string = string>({
  items,
  activeId,
  onSelect,
  ariaLabel = 'Filtros',
  className = '',
}: FilterChipsProps<T>) {
  return (
    <div className={`ui-filter-chips ${className}`.trim()} role="group" aria-label={ariaLabel}>
      {items.map((item) => {
        const isSelected = item.id === activeId
        return (
          <button
            key={item.id || 'all'}
            type="button"
            aria-pressed={isSelected}
            className={`ui-filter-chips__chip${isSelected ? ' ui-filter-chips__chip--active' : ''}`}
            onClick={() => onSelect(item.id)}
          >
            <span>{item.label}</span>
            {item.count !== undefined ? (
              <span className="ui-filter-chips__chip-count">{item.count}</span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
