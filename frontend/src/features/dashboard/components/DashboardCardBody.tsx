//SOLID: SRP — RENDERIZA LOS ESTADOS DE CARGA, ERROR CON REINTENTO Y VACÍO DE CADA TARJETA DEL PANEL.

import type { ReactNode } from 'react'
import { Alert, EmptyState, Spinner } from '../../../components/feedback'
import { Button } from '../../../components/ui'
import type { SliceStatus } from '../hooks'

export interface DashboardCardBodyProps {
  status: SliceStatus
  loadingLabel: string
  errorTitle: string
  errorMessage: string | null
  onRetry: () => void
  isEmpty: boolean
  emptyTitle: string
  emptyDescription: string
  children: ReactNode
}

export function DashboardCardBody({
  status,
  loadingLabel,
  errorTitle,
  errorMessage,
  onRetry,
  isEmpty,
  emptyTitle,
  emptyDescription,
  children,
}: DashboardCardBodyProps) {
  if (status === 'loading') {
    return (
      <div className="dashboard-page__state" role="status">
        <Spinner size="md" label={loadingLabel} />
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="dashboard-page__error-state">
        <Alert variant="error" title={errorTitle}>
          {errorMessage ?? 'No se pudo cargar la información. Intenta nuevamente.'}
        </Alert>
        <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
          Reintentar
        </Button>
      </div>
    )
  }

  if (isEmpty) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />
  }

  return <>{children}</>
}
