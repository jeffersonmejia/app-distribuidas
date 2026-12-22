//SOLID: SRP — RENDERIZA LAS SECCIONES MODULARES DEL PANEL GENERAL SIN DUPLICAR PRESENTACIÓN ENTRE PESTAÑAS.

import { Link } from '../../../app/router/Link'
import { Badge, Button, Card, MetricCard, type BadgeVariant } from '../../../components/ui'
import { formatMoney } from '../../../utils/formatMoney'
import type { SliceStatus, DashboardDataState } from '../hooks'
import type { SaleStatus } from '../../pos/types/sale'
import { DashboardCardBody } from './DashboardCardBody'

const MAX_OPERATION_ROWS = 5

function getSaleBadge(status: SaleStatus): { label: string; variant: BadgeVariant } {
  switch (status) {
    case 'paid':
      return { label: 'Pagada', variant: 'success' }
    case 'pending':
      return { label: 'Pendiente', variant: 'warning' }
    case 'overdue':
      return { label: 'Vencida', variant: 'error' }
    case 'confirmed':
      return { label: 'Confirmada', variant: 'info' }
  }
}

function buildRetryBadge(status: SliceStatus, onRetry: () => void) {
  if (status !== 'error') {
    return undefined
  }
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="dashboard-page__kpi-retry"
      onClick={onRetry}
    >
      Reintentar
    </Button>
  )
}

export interface DashboardSectionProps {
  data: DashboardDataState
  onRetry: () => void
}

export function DashboardKpisSection({ data, onRetry }: DashboardSectionProps) {
  const salesKpiValue =
    data.pos.status === 'loading'
      ? '...'
      : data.pos.status === 'error' || data.pos.data?.totalSalesThisMonthCents == null
        ? 'No disponible'
        : formatMoney(data.pos.data.totalSalesThisMonthCents)

  const salesSubtitle =
    data.pos.status === 'loading'
      ? 'Cargando ventas...'
      : data.pos.status === 'error'
        ? data.pos.error ?? undefined
        : 'Facturación acumulada'

  const receivableKpiValue =
    data.pos.status === 'loading'
      ? '...'
      : data.pos.status === 'error'
        ? 'No disponible'
        : formatMoney(data.pos.data?.pendingCents ?? 0)

  const receivableSubtitle =
    data.pos.status === 'loading'
      ? 'Cargando cartera...'
      : data.pos.status === 'error'
        ? data.pos.error ?? undefined
        : data.pos.data
          ? `${data.pos.data.pendingCount} ${data.pos.data.pendingCount === 1 ? 'pendiente' : 'pendientes'}`
          : undefined

  const crmKpiValue =
    data.crm.status === 'loading'
      ? '...'
      : data.crm.status === 'error'
        ? 'No disponible'
        : data.crm.data?.activeCustomers ?? 0

  const crmSubtitle =
    data.crm.status === 'loading'
      ? 'Cargando clientes...'
      : data.crm.status === 'error'
        ? data.crm.error ?? undefined
        : data.crm.data
          ? data.crm.data.totalCustomers === 0
            ? 'Sin clientes registrados'
            : `${data.crm.data.totalCustomers} registrados`
          : undefined

  const lowStockKpiValue =
    data.inventory.status === 'loading'
      ? '...'
      : data.inventory.status === 'error'
        ? 'No disponible'
        : data.inventory.data?.lowStockCount ?? 0

  const lowStockSubtitle =
    data.inventory.status === 'loading'
      ? 'Cargando inventario...'
      : data.inventory.status === 'error'
        ? data.inventory.error ?? undefined
        : data.inventory.data
          ? data.inventory.data.totalProducts === 0
            ? 'Sin productos registrados'
            : `De ${data.inventory.data.totalProducts} productos`
          : undefined

  return (
    <section className="dashboard-page__kpis" aria-label="Indicadores clave del negocio">
      <MetricCard
        title="Ventas del mes"
        value={salesKpiValue}
        subtitle={salesSubtitle}
        badge={buildRetryBadge(data.pos.status, onRetry)}
        iconVariant="primary"
        icon={
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 3v18M16 7.5c0-1.66-1.79-3-4-3s-4 1.34-4 3 1.79 3 4 3 4 1.34 4 3-1.79 3-4 3-4-1.34-4-3"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>
        }
      />

      <MetricCard
        title="Por cobrar"
        value={receivableKpiValue}
        subtitle={receivableSubtitle}
        badge={buildRetryBadge(data.pos.status, onRetry)}
        iconVariant="warning"
        icon={
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
            <path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          </svg>
        }
      />

      <MetricCard
        title="Clientes activos"
        value={crmKpiValue}
        subtitle={crmSubtitle}
        badge={buildRetryBadge(data.crm.status, onRetry)}
        iconVariant="success"
        icon={
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
            <circle cx="9.5" cy="8" r="3" stroke="currentColor" strokeWidth="1.75" />
            <path
              d="M20.5 19v-1a4 4 0 0 0-3-3.87M16 5.13a3 3 0 0 1 0 5.75"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>
        }
      />

      <MetricCard
        title="Productos con stock bajo"
        value={lowStockKpiValue}
        subtitle={lowStockSubtitle}
        badge={buildRetryBadge(data.inventory.status, onRetry)}
        iconVariant="neutral"
        icon={
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8Z"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <path d="M12 9v4m0 3h.01" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          </svg>
        }
      />
    </section>
  )
}

export function DashboardShortcutsSection() {
  return (
    <section className="dashboard-page__shortcuts" aria-label="Accesos rápidos">
      <h2 className="dashboard-page__shortcuts-title">Accesos rápidos</h2>
      <div className="dashboard-page__shortcuts-grid">
        <Link to="/pos/new" className="dashboard-page__shortcut-card">
          <span className="dashboard-page__shortcut-label">Nueva venta</span>
          <span className="dashboard-page__shortcut-desc">Emitir comprobante y facturar</span>
        </Link>
        <Link to="/crm" className="dashboard-page__shortcut-card">
          <span className="dashboard-page__shortcut-label">Clientes</span>
          <span className="dashboard-page__shortcut-desc">Directorio comercial CRM</span>
        </Link>
        <Link to="/inventory" className="dashboard-page__shortcut-card">
          <span className="dashboard-page__shortcut-label">Inventario</span>
          <span className="dashboard-page__shortcut-desc">Productos y existencias</span>
        </Link>
        <Link to="/settings" className="dashboard-page__shortcut-card">
          <span className="dashboard-page__shortcut-label">Configuración</span>
          <span className="dashboard-page__shortcut-desc">Datos de empresa y usuarios</span>
        </Link>
      </div>
    </section>
  )
}

export interface DashboardOperationsSectionProps extends DashboardSectionProps {
  layout?: 'balanced' | 'weighted'
}

export function DashboardOperationsSection({
  data,
  onRetry,
  layout = 'balanced',
}: DashboardOperationsSectionProps) {
  const recentSales = data.pos.data?.recentSales.slice(0, MAX_OPERATION_ROWS) ?? []
  const criticalProducts = data.inventory.data?.criticalProducts.slice(0, MAX_OPERATION_ROWS) ?? []

  return (
    <div className={`dashboard-page__row-2 dashboard-page__row-2--${layout}`}>
      <Card className="dashboard-page__panel">
        <div className="dashboard-page__panel-header">
          <h2 className="dashboard-page__panel-title">Últimas operaciones</h2>
          <Link to="/pos" className="dashboard-page__panel-link">
            Ver todas
          </Link>
        </div>

        <DashboardCardBody
          status={data.pos.status}
          loadingLabel="Cargando últimas operaciones..."
          errorTitle="Ventas no disponible"
          errorMessage={data.pos.error}
          onRetry={onRetry}
          isEmpty={recentSales.length === 0}
          emptyTitle="Sin ventas recientes"
          emptyDescription="Aún no se registran comprobantes."
        >
          <ul className="dashboard-page__ops-list">
            {recentSales.map((sale) => {
              const badge = getSaleBadge(sale.status)
              return (
                <li key={sale.id} className="dashboard-page__ops-row">
                  <div className="dashboard-page__ops-main">
                    <span className="dashboard-page__ops-customer">
                      {sale.customerName ?? 'Cliente registrado'}
                    </span>
                    <span className="dashboard-page__ops-receipt">
                      {sale.receiptNumber ?? sale.saleId ?? sale.id}
                    </span>
                  </div>
                  <div className="dashboard-page__ops-side">
                    <span className="dashboard-page__ops-amount">{formatMoney(sale.totalCents)}</span>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                  </div>
                </li>
              )
            })}
          </ul>
        </DashboardCardBody>
      </Card>

      <Card className="dashboard-page__panel">
        <div className="dashboard-page__panel-header">
          <h2 className="dashboard-page__panel-title">Stock crítico</h2>
          <Link to="/inventory" className="dashboard-page__panel-link">
            Ver inventario
          </Link>
        </div>

        <DashboardCardBody
          status={data.inventory.status}
          loadingLabel="Cargando stock crítico..."
          errorTitle="Inventario no disponible"
          errorMessage={data.inventory.error}
          onRetry={onRetry}
          isEmpty={criticalProducts.length === 0}
          emptyTitle="Stock saludable"
          emptyDescription="No hay productos por debajo del mínimo."
        >
          <ul className="dashboard-page__stock-list">
            {criticalProducts.map((product) => {
              const pct =
                product.minStock > 0
                  ? Math.min(100, Math.round((product.stock / product.minStock) * 100))
                  : 100
              return (
                <li key={product.id} className="dashboard-page__stock-item">
                  <div className="dashboard-page__stock-top">
                    <div className="dashboard-page__stock-info">
                      <span className="dashboard-page__stock-name">{product.name}</span>
                      <span className="dashboard-page__stock-sku">{product.sku}</span>
                    </div>
                    <span className="dashboard-page__stock-qty">
                      {product.stock} / {product.minStock} {product.unit}
                    </span>
                  </div>
                  <div
                    className="dashboard-page__progress-track"
                    role="progressbar"
                    aria-valuenow={product.stock}
                    aria-valuemin={0}
                    aria-valuemax={Math.max(product.minStock, 1)}
                    aria-label={`Existencia de ${product.name}`}
                  >
                    <div
                      className="dashboard-page__progress-fill dashboard-page__progress-fill--warning"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        </DashboardCardBody>
      </Card>
    </div>
  )
}

export function DashboardManagementSection({ data, onRetry }: DashboardSectionProps) {
  const projectItems = data.projects.data?.items ?? []
  const marketingData = data.marketing.data
  const accountingData = data.accounting.data

  const isMarketingEmpty =
    !marketingData ||
    (marketingData.total === 0 && marketingData.contacts === 0 && marketingData.sentToday === 0)

  const isAccountingEmpty = !accountingData || accountingData.totalEntries === 0

  return (
    <div className="dashboard-page__row-3">
      <Card className="dashboard-page__panel">
        <div className="dashboard-page__panel-header">
          <h2 className="dashboard-page__panel-title">Proyectos en curso</h2>
          <Link to="/projects" className="dashboard-page__panel-link">
            Ver proyectos
          </Link>
        </div>

        <DashboardCardBody
          status={data.projects.status}
          loadingLabel="Cargando proyectos..."
          errorTitle="Proyectos no disponible"
          errorMessage={data.projects.error}
          onRetry={onRetry}
          isEmpty={projectItems.length === 0}
          emptyTitle="Sin proyectos activos"
          emptyDescription="Aún no hay proyectos registrados."
        >
          <ul className="dashboard-page__projects-list">
            {projectItems.map(({ project, progress }) => (
              <li key={project.id} className="dashboard-page__project-item">
                <div className="dashboard-page__project-top">
                  <span className="dashboard-page__project-name">{project.name}</span>
                  <span className="dashboard-page__project-pct">{progress.percentage}%</span>
                </div>
                <div
                  className="dashboard-page__progress-track"
                  role="progressbar"
                  aria-valuenow={progress.percentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Avance de ${project.name}`}
                >
                  <div
                    className="dashboard-page__progress-fill dashboard-page__progress-fill--brand"
                    style={{ width: `${progress.percentage}%` }}
                  />
                </div>
                <span className="dashboard-page__project-meta">
                  {progress.completedTasks} de {progress.totalTasks} tareas completadas
                </span>
              </li>
            ))}
          </ul>
        </DashboardCardBody>
      </Card>

      <Card className="dashboard-page__panel">
        <div className="dashboard-page__panel-header">
          <h2 className="dashboard-page__panel-title">Marketing</h2>
          <Link to="/marketing" className="dashboard-page__panel-link">
            Ver campañas
          </Link>
        </div>

        <DashboardCardBody
          status={data.marketing.status}
          loadingLabel="Cargando marketing..."
          errorTitle="Marketing no disponible"
          errorMessage={data.marketing.error}
          onRetry={onRetry}
          isEmpty={isMarketingEmpty}
          emptyTitle="Sin campañas registradas"
          emptyDescription="Aún no hay campañas ni contactos en marketing."
        >
          {marketingData ? (
            <div className="dashboard-page__summary-grid">
              <div className="dashboard-page__summary-stat">
                <span className="dashboard-page__summary-label">Campañas activas</span>
                <strong className="dashboard-page__summary-value">{marketingData.active}</strong>
                <span className="dashboard-page__summary-sub">
                  De {marketingData.total} campañas registradas
                </span>
              </div>
              <div className="dashboard-page__summary-stat">
                <span className="dashboard-page__summary-label">Envíos del día</span>
                <strong className="dashboard-page__summary-value">
                  {marketingData.sentToday}/20
                </strong>
                <span className="dashboard-page__summary-sub">
                  {marketingData.contacts} contactos en audiencia
                </span>
              </div>
            </div>
          ) : null}
        </DashboardCardBody>
      </Card>

      <Card className="dashboard-page__panel">
        <div className="dashboard-page__panel-header">
          <h2 className="dashboard-page__panel-title">Contabilidad</h2>
          <Link to="/accounting" className="dashboard-page__panel-link">
            Ver libro diario
          </Link>
        </div>

        <DashboardCardBody
          status={data.accounting.status}
          loadingLabel="Cargando contabilidad..."
          errorTitle="Contabilidad no disponible"
          errorMessage={data.accounting.error}
          onRetry={onRetry}
          isEmpty={isAccountingEmpty}
          emptyTitle="Sin asientos contables"
          emptyDescription="Aún no se registran movimientos en el libro diario."
        >
          {accountingData ? (
            <div className="dashboard-page__summary-grid">
              <div className="dashboard-page__summary-stat">
                <span className="dashboard-page__summary-label">Asientos pendientes</span>
                <strong className="dashboard-page__summary-value">
                  {accountingData.pendingEntries ?? 0}
                </strong>
                <span className="dashboard-page__summary-sub">
                  De {accountingData.totalEntries} asientos registrados
                </span>
              </div>
              <div className="dashboard-page__summary-stat">
                <span className="dashboard-page__summary-label">Total débitos</span>
                <strong className="dashboard-page__summary-value">
                  {formatMoney(accountingData.totalDebitCents)}
                </strong>
                <span className="dashboard-page__summary-sub">Partida doble balanceada</span>
              </div>
            </div>
          ) : null}
        </DashboardCardBody>
      </Card>
    </div>
  )
}
