// SOLID: SRP — PANTALLA DEL PANEL GENERAL CON SUBSECCIONES TIPO TABS DEBAJO DEL NAVBAR.

import { useState } from 'react'
import { Link } from '../../../../app/router/Link'
import { PageHeader } from '../../../../components/navigation'
import { Badge, Card, MetricCard, type BadgeVariant } from '../../../../components/ui'
import { Alert, EmptyState, Spinner } from '../../../../components/feedback'
import { useSession } from '../../../identity/hooks/useSession'
import { formatMoney } from '../../../../utils/formatMoney'
import type { SaleStatus } from '../../../pos/types/sale'
import { useDashboardData, type DashboardRepositories } from '../../hooks'
import './DashboardPage.css'

export interface DashboardPageProps {
  repositories?: DashboardRepositories
}

type DashboardSectionId = 'kpis' | 'operations' | 'management' | 'all'

const DASHBOARD_SECTIONS: { id: DashboardSectionId; label: string }[] = [
  { id: 'kpis', label: 'Indicadores' },
  { id: 'operations', label: 'Operaciones' },
  { id: 'management', label: 'Gestión y Finanzas' },
  { id: 'all', label: 'Vista completa' },
]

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

export function DashboardPage({ repositories }: DashboardPageProps) {
  const { tenant, user } = useSession()
  const { data } = useDashboardData(repositories)
  const [activeSection, setActiveSection] = useState<DashboardSectionId>('kpis')

  const showKpis = activeSection === 'kpis' || activeSection === 'all'
  const showOperations = activeSection === 'operations' || activeSection === 'all'
  const showManagement = activeSection === 'management' || activeSection === 'all'
  const showShortcuts = activeSection === 'kpis' || activeSection === 'all'

  const organizationName = tenant?.name ?? user?.tenantName ?? 'Organización'

  const salesKpiValue =
    data.pos.status === 'loading'
      ? '...'
      : data.pos.status === 'error'
        ? 'No disponible'
        : formatMoney(data.pos.data?.totalSalesThisMonthCents ?? 0)

  const receivableKpiValue =
    data.pos.status === 'loading'
      ? '...'
      : data.pos.status === 'error'
        ? 'No disponible'
        : formatMoney(data.pos.data?.pendingCents ?? 0)

  const receivableSubtitle =
    data.pos.status === 'error'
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
    data.crm.status === 'error'
      ? data.crm.error ?? undefined
      : data.crm.data
        ? `${data.crm.data.totalCustomers} registrados`
        : undefined

  const lowStockKpiValue =
    data.inventory.status === 'loading'
      ? '...'
      : data.inventory.status === 'error'
        ? 'No disponible'
        : data.inventory.data?.lowStockCount ?? 0

  const lowStockSubtitle =
    data.inventory.status === 'error'
      ? data.inventory.error ?? undefined
      : data.inventory.data
        ? `De ${data.inventory.data.totalProducts} productos`
        : undefined

  return (
    <div className="dashboard-page">
      {/* Barra de subsecciones tipo TikTok justo debajo del navbar */}
      <nav className="dashboard-subnav" aria-label="Subsecciones del resumen" role="tablist">
        {DASHBOARD_SECTIONS.map((section) => {
          const isActive = activeSection === section.id
          return (
            <button
              key={section.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`dashboard-subnav__tab${isActive ? ' dashboard-subnav__tab--active' : ''}`}
              onClick={() => setActiveSection(section.id)}
            >
              <span>{section.label}</span>
              {isActive ? <span className="dashboard-subnav__indicator" aria-hidden="true" /> : null}
            </button>
          )
        })}
      </nav>

      <PageHeader
        title="Panel general"
        description={`Resumen operativo y financiero de ${organizationName}`}
        badgeText="Panel Ejecutivo · Resumen General"
      />

      {/* Fila 1: 4 MetricCards */}
      {showKpis ? (
      <section className="dashboard-page__kpis" aria-label="Indicadores clave del negocio">
        <MetricCard
          title="Ventas del mes"
          value={salesKpiValue}
          subtitle={data.pos.status === 'error' ? data.pos.error ?? undefined : 'Facturación acumulada'}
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
      ) : null}

      {/* Fila 2: Últimas operaciones (2/3) + Stock crítico (1/3) */}
      {showOperations ? (
      <div className="dashboard-page__row-2">
        <Card className="dashboard-page__panel">
          <div className="dashboard-page__panel-header">
            <h2 className="dashboard-page__panel-title">Últimas operaciones</h2>
            <Link to="/pos" className="dashboard-page__panel-link">
              Ver todas
            </Link>
          </div>

          {data.pos.status === 'loading' ? (
            <div className="dashboard-page__state" role="status">
              <Spinner size="md" label="Cargando últimas operaciones..." />
            </div>
          ) : data.pos.status === 'error' ? (
            <Alert variant="error" title="Ventas no disponible">
              {data.pos.error}
            </Alert>
          ) : (data.pos.data?.recentSales.length ?? 0) === 0 ? (
            <EmptyState title="Sin ventas recientes" description="Aún no se registran comprobantes." />
          ) : (
            <ul className="dashboard-page__ops-list">
              {data.pos.data!.recentSales.map((sale) => {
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
          )}
        </Card>

        <Card className="dashboard-page__panel">
          <div className="dashboard-page__panel-header">
            <h2 className="dashboard-page__panel-title">Stock crítico</h2>
            <Link to="/inventory" className="dashboard-page__panel-link">
              Ver inventario
            </Link>
          </div>

          {data.inventory.status === 'loading' ? (
            <div className="dashboard-page__state" role="status">
              <Spinner size="md" label="Cargando stock crítico..." />
            </div>
          ) : data.inventory.status === 'error' ? (
            <Alert variant="error" title="Inventario no disponible">
              {data.inventory.error}
            </Alert>
          ) : (data.inventory.data?.criticalProducts.length ?? 0) === 0 ? (
            <EmptyState title="Stock saludable" description="No hay productos por debajo del mínimo." />
          ) : (
            <ul className="dashboard-page__stock-list">
              {data.inventory.data!.criticalProducts.map((product) => {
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
          )}
        </Card>
      </div>
      ) : null}

      {/* Fila 3: Proyectos en curso, Marketing y Contabilidad */}
      {showManagement ? (
      <div className="dashboard-page__row-3">
        <Card className="dashboard-page__panel">
          <div className="dashboard-page__panel-header">
            <h2 className="dashboard-page__panel-title">Proyectos en curso</h2>
            <Link to="/projects" className="dashboard-page__panel-link">
              Ver proyectos
            </Link>
          </div>

          {data.projects.status === 'loading' ? (
            <div className="dashboard-page__state" role="status">
              <Spinner size="md" label="Cargando proyectos..." />
            </div>
          ) : data.projects.status === 'error' ? (
            <Alert variant="error" title="Proyectos no disponible">
              {data.projects.error}
            </Alert>
          ) : (data.projects.data?.items.length ?? 0) === 0 ? (
            <EmptyState title="Sin proyectos activos" description="Aún no hay proyectos registrados." />
          ) : (
            <ul className="dashboard-page__projects-list">
              {data.projects.data!.items.map(({ project, progress }) => (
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
          )}
        </Card>

        <Card className="dashboard-page__panel">
          <div className="dashboard-page__panel-header">
            <h2 className="dashboard-page__panel-title">Marketing</h2>
            <Link to="/marketing" className="dashboard-page__panel-link">
              Ver campañas
            </Link>
          </div>

          {data.marketing.status === 'loading' ? (
            <div className="dashboard-page__state" role="status">
              <Spinner size="md" label="Cargando marketing..." />
            </div>
          ) : data.marketing.status === 'error' ? (
            <Alert variant="error" title="Marketing no disponible">
              {data.marketing.error}
            </Alert>
          ) : data.marketing.data ? (
            <div className="dashboard-page__summary-grid">
              <div className="dashboard-page__summary-stat">
                <span className="dashboard-page__summary-label">Campañas activas</span>
                <strong className="dashboard-page__summary-value">{data.marketing.data.active}</strong>
                <span className="dashboard-page__summary-sub">
                  De {data.marketing.data.total} campañas registradas
                </span>
              </div>
              <div className="dashboard-page__summary-stat">
                <span className="dashboard-page__summary-label">Envíos del día</span>
                <strong className="dashboard-page__summary-value">
                  {data.marketing.data.sentToday}/20
                </strong>
                <span className="dashboard-page__summary-sub">
                  {data.marketing.data.contacts} contactos en audiencia
                </span>
              </div>
            </div>
          ) : null}
        </Card>

        <Card className="dashboard-page__panel">
          <div className="dashboard-page__panel-header">
            <h2 className="dashboard-page__panel-title">Contabilidad</h2>
            <Link to="/accounting" className="dashboard-page__panel-link">
              Ver libro diario
            </Link>
          </div>

          {data.accounting.status === 'loading' ? (
            <div className="dashboard-page__state" role="status">
              <Spinner size="md" label="Cargando contabilidad..." />
            </div>
          ) : data.accounting.status === 'error' ? (
            <Alert variant="error" title="Contabilidad no disponible">
              {data.accounting.error}
            </Alert>
          ) : data.accounting.data ? (
            <div className="dashboard-page__summary-grid">
              <div className="dashboard-page__summary-stat">
                <span className="dashboard-page__summary-label">Asientos pendientes</span>
                <strong className="dashboard-page__summary-value">
                  {data.accounting.data.pendingEntries ?? 0}
                </strong>
                <span className="dashboard-page__summary-sub">
                  De {data.accounting.data.totalEntries} asientos registrados
                </span>
              </div>
              <div className="dashboard-page__summary-stat">
                <span className="dashboard-page__summary-label">Total débitos</span>
                <strong className="dashboard-page__summary-value">
                  {formatMoney(data.accounting.data.totalDebitCents)}
                </strong>
                <span className="dashboard-page__summary-sub">Partida doble balanceada</span>
              </div>
            </div>
          ) : null}
        </Card>
      </div>
      ) : null}

      {/* Accesos rápidos */}
      {showShortcuts ? (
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
      ) : null}
    </div>
  )
}
