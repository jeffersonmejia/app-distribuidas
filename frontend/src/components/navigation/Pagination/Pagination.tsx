import './Pagination.css'

//SOLID: SRP — GESTIONA LA NAVEGACIÓN PAGINADA ACCESIBLE CON UN MÁXIMO DE 5 BOTONES DE PÁGINA.

const MAX_PAGE_BUTTONS = 5

export interface PaginationProps {
  currentPage: number // Base 0
  hasNext: boolean
  onPageChange: (page: number) => void
  isLoading?: boolean
  itemsCount?: number
  itemLabel?: string
  itemLabelPlural?: string
  totalPages?: number
}

function getVisiblePages(currentPage: number, totalPages: number): number[] {
  const safeTotal = Math.max(1, totalPages, currentPage + 1)
  const count = Math.min(MAX_PAGE_BUTTONS, safeTotal)
  let start = Math.max(0, currentPage - Math.floor(count / 2))
  if (start + count > safeTotal) {
    start = Math.max(0, safeTotal - count)
  }
  return Array.from({ length: count }, (_, idx) => start + idx)
}

export function Pagination({
  currentPage,
  hasNext,
  onPageChange,
  isLoading = false,
  itemsCount,
  itemLabel,
  itemLabelPlural,
  totalPages,
}: PaginationProps) {
  const isPreviousDisabled = currentPage <= 0 || isLoading
  const isNextDisabled = !hasNext || isLoading

  const singular = itemLabel ?? 'cliente'
  const plural = itemLabelPlural ?? (itemLabel ? `${itemLabel}s` : 'clientes')
  const noun = itemsCount === 1 ? singular : plural

  const resolvedTotalPages = totalPages ?? (hasNext ? currentPage + 2 : currentPage + 1)
  const visiblePages = getVisiblePages(currentPage, resolvedTotalPages)

  return (
    <nav className="pagination" aria-label="Navegación de páginas">
      <div className="pagination__summary">
        {itemsCount !== undefined ? (
          <span>
            Mostrando <strong>{itemsCount}</strong> {noun} (Página {currentPage + 1})
          </span>
        ) : (
          <span>Página {currentPage + 1}</span>
        )}
      </div>

      <div className="pagination__controls">
        <button
          type="button"
          className="pagination__button pagination__button--nav"
          disabled={isPreviousDisabled}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="Ir a página anterior"
        >
          <span aria-hidden="true">&larr;</span>
          <span>Anterior</span>
        </button>

        <div className="pagination__pages" role="group" aria-label="Páginas">
          {visiblePages.map((pageIndex) => {
            const isCurrent = pageIndex === currentPage
            return (
              <button
                key={pageIndex}
                type="button"
                className={`pagination__button pagination__button--page${isCurrent ? ' pagination__button--active' : ''}`}
                disabled={isLoading}
                aria-label={`Ir a página ${pageIndex + 1}`}
                aria-current={isCurrent ? 'page' : undefined}
                onClick={() => {
                  if (!isCurrent) {
                    onPageChange(pageIndex)
                  }
                }}
              >
                {pageIndex + 1}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          className="pagination__button pagination__button--nav"
          disabled={isNextDisabled}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Ir a página siguiente"
        >
          <span>Siguiente</span>
          <span aria-hidden="true">&rarr;</span>
        </button>
      </div>
    </nav>
  )
}
