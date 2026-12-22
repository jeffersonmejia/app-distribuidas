//SOLID: SRP — PANTALLA PRINCIPAL DE CONFIGURACIÓN DE LA ORGANIZACIÓN CON PESTAÑAS ACCESIBLES.

import { useEffect, useId, useMemo, useState } from 'react'
import { ModuleLayout } from '../../../../app/layouts'
import { CompactModuleHeader, ModuleTabs, type ModuleTabItem } from '../../../../components/navigation'
import { Button } from '../../../../components/ui/Button'
import { Alert, Spinner } from '../../../../components/feedback'
import { useSession } from '../../../identity/hooks/useSession'
import { useOrganizationSettings } from '../../hooks'
import { AppearanceTab, OrganizationTab, UsersTab } from '../../components'
import { getSettingsRepository, type SettingsRepository } from '../../services'
import './SettingsPage.css'

export type SettingsTabId = 'empresa' | 'usuarios' | 'apariencia'

export interface SettingsPageProps {
  repository?: SettingsRepository
  initialTab?: SettingsTabId
}

export function SettingsPage({ repository, initialTab = 'empresa' }: SettingsPageProps) {
  const { tenant } = useSession()
  const tenantId = tenant?.id
  const resolvedRepo = useMemo(() => {
    void tenantId
    return repository ?? getSettingsRepository()
  }, [repository, tenantId])

  const { settings, isLoading, error, reload, save } = useOrganizationSettings(resolvedRepo)
  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab)
  const tabsIdPrefix = useId()
  const [usersTotal, setUsersTotal] = useState<number | null>(null)
  const [usersReloadTick, setUsersReloadTick] = useState(0)

  useEffect(() => {
    let ignore = false
    resolvedRepo
      .listUsers({}, 0)
      .then((res) => {
        if (!ignore) setUsersTotal(res.total)
      })
      .catch(() => {
        if (!ignore) setUsersTotal(null)
      })
    return () => {
      ignore = true
    }
  }, [resolvedRepo, usersReloadTick])

  function handleRetryLoad() {
    reload()
    setUsersReloadTick((t) => t + 1)
  }

  const tabs: ModuleTabItem<SettingsTabId>[] = [
    { id: 'empresa', label: 'Empresa' },
    { id: 'usuarios', label: 'Usuarios y roles', count: usersTotal ?? undefined },
    { id: 'apariencia', label: 'Apariencia' },
  ]

  return (
    <ModuleLayout
      idPrefix={tabsIdPrefix}
      activeTabId={activeTab}
      showGlobalSearch
      bodyClassName="settings-page__layout-body"
      tabs={
        <ModuleTabs
          tabs={tabs}
          activeTab={activeTab}
          onChange={setActiveTab}
          ariaLabel="Secciones de configuración"
          idPrefix={tabsIdPrefix}
        />
      }
    >
      <div className="settings-page">
        <CompactModuleHeader
          title="Configuración"
          description="Administración de la organización, permisos de usuario y preferencias del sistema."
          badgeText={settings ? `Organización: ${settings.organizationCode}` : 'PANEL DE ADMINISTRACIÓN GLOBAL'}
        />

        <div className="settings-page__body">
          {activeTab === 'empresa' ? (
            isLoading ? (
              <div className="settings-page__state" role="status">
                <Spinner size="lg" label="Cargando configuración de la organización..." />
              </div>
            ) : error ? (
              <div className="settings-page__error-box">
                <Alert variant="error" title="No se pudo cargar la configuración">
                  {error}
                </Alert>
                <div>
                  <Button variant="secondary" onClick={handleRetryLoad}>
                    Reintentar
                  </Button>
                </div>
              </div>
            ) : settings ? (
              <OrganizationTab key={settings.organizationCode} settings={settings} onSave={save} />
            ) : null
          ) : null}

          {activeTab === 'usuarios' ? (
            <UsersTab repository={resolvedRepo} onTotalLoaded={setUsersTotal} />
          ) : null}

          {activeTab === 'apariencia' ? <AppearanceTab /> : null}
        </div>
      </div>
    </ModuleLayout>
  )
}
