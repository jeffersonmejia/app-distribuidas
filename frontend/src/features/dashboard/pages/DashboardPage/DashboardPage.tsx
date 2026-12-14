//SOLID: SRP — PANTALLA DEL PANEL GENERAL DE SOLO LECTURA ORGANIZADA EN CUATRO PESTAÑAS CON ESTADO LOCAL.

import { useId, useState } from 'react'
import { ModuleLayout } from '../../../../app/layouts'
import { CompactModuleHeader, ModuleTabs, type ModuleTabItem } from '../../../../components/navigation'
import { useSession } from '../../../identity/hooks/useSession'
import {
  DashboardKpisSection,
  DashboardManagementSection,
  DashboardOperationsSection,
  DashboardShortcutsSection,
} from '../../components'
import { DashboardAnalytics } from '../../components/DashboardAnalytics'
import { useDashboardData, type DashboardRepositories } from '../../hooks'
import './DashboardPage.css'

export type DashboardTabId = 'analitica' | 'indicadores' | 'operaciones' | 'gestion-finanzas'

const DASHBOARD_TABS: ModuleTabItem<DashboardTabId>[] = [
  { id: 'analitica', label: 'Analítica' },
  { id: 'indicadores', label: 'Indicadores' },
  { id: 'operaciones', label: 'Operaciones' },
  { id: 'gestion-finanzas', label: 'Gestión y Finanzas' },
]

export interface DashboardPageProps {
  repositories?: DashboardRepositories
  initialTab?: DashboardTabId
}

export function DashboardPage({ repositories, initialTab = 'analitica' }: DashboardPageProps) {
  const { tenant, user } = useSession()
  const { data, reload } = useDashboardData(repositories)
  const [activeTab, setActiveTab] = useState<DashboardTabId>(initialTab)
  const tabsIdPrefix = useId()

  const organizationName = tenant?.name ?? user?.tenantName ?? 'Organización'

  return (
    <ModuleLayout
      idPrefix={tabsIdPrefix}
      activeTabId={activeTab}
      showGlobalSearch
      tabs={
        <ModuleTabs
          tabs={DASHBOARD_TABS}
          activeTab={activeTab}
          onChange={setActiveTab}
          ariaLabel="Vistas del panel general"
          idPrefix={tabsIdPrefix}
        />
      }
    >
      <div className="dashboard-page">
        {activeTab === 'analitica' ? (
          <>
            <CompactModuleHeader
              title="Panel general"
              description={`Resumen operativo y financiero de ${organizationName}`}
              badgeText="Panel Ejecutivo · Resumen General"
            />
            <DashboardAnalytics data={data} />
          </>
        ) : null}

        {activeTab === 'indicadores' ? (
          <>
            <CompactModuleHeader
              title="Panel general"
              description={`Resumen operativo y financiero de ${organizationName}`}
              badgeText="Panel Ejecutivo · Resumen General"
            />
            <DashboardKpisSection data={data} onRetry={reload} />
            <DashboardShortcutsSection />
          </>
        ) : null}

        {activeTab === 'operaciones' ? (
          <>
            <h1 className="dashboard-page__sr-only">Panel general — Operaciones</h1>
            <DashboardOperationsSection data={data} onRetry={reload} layout="balanced" />
          </>
        ) : null}

        {activeTab === 'gestion-finanzas' ? (
          <>
            <h1 className="dashboard-page__sr-only">Panel general — Gestión y Finanzas</h1>
            <DashboardManagementSection data={data} onRetry={reload} />
          </>
        ) : null}
      </div>
    </ModuleLayout>
  )
}
