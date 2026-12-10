// SOLID: SRP — PANTALLA PRINCIPAL DE CONFIGURACIÓN CON HERO ESTILO STITCH Y PESTAÑAS ACCESIBLES.

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Button } from '../../../../components/ui/Button'
import { Alert, Spinner } from '../../../../components/feedback'
import { useSession } from '../../../identity/hooks/useSession'
import { useOrganizationSettings } from '../../hooks'
import { AppearanceTab, OrganizationTab, UsersTab } from '../../components'
import { getSettingsRepository, type SettingsRepository } from '../../services'
import './SettingsPage.css'

type SettingsTabId = 'empresa' | 'usuarios' | 'apariencia'

const TAB_ORDER: SettingsTabId[] = ['empresa', 'usuarios', 'apariencia']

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
  const [usersTotal, setUsersTotal] = useState<number | null>(null)
  const [usersReloadTick, setUsersReloadTick] = useState(0)
  const tabRefs = useRef<Partial<Record<SettingsTabId, HTMLButtonElement | null>>>({})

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

  function handleTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const currentIndex = TAB_ORDER.indexOf(activeTab)
    let nextIndex = -1

    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % TAB_ORDER.length
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + TAB_ORDER.length) % TAB_ORDER.length
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = TAB_ORDER.length - 1
    }

    if (nextIndex >= 0) {
      event.preventDefault()
      const nextId = TAB_ORDER[nextIndex]
      setActiveTab(nextId)
      tabRefs.current[nextId]?.focus()
    }
  }

  return (
    <div className="settings-page">
      {/* Hero azul de borde a borde */}
      <section className="settings-page__hero" aria-label="Encabezado de configuración">
        <div className="settings-page__glow settings-page__glow--top-right" aria-hidden="true" />
        <div className="settings-page__glow settings-page__glow--bottom-left" aria-hidden="true" />

        <div className="settings-page__hero-inner">
          <div className="settings-page__hero-info">
            <span className="settings-page__hero-badge">
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4 6h16M7 12h10M10 18h4"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
              </svg>
              <span>PANEL DE ADMINISTRACIÓN GLOBAL</span>
            </span>
            <h1 className="settings-page__hero-title">Configuración</h1>
            <p className="settings-page__hero-subtitle">
              Administración de la organización, permisos de usuario y preferencias del sistema.
            </p>
          </div>

          {settings ? (
            <div className="settings-page__org-pill">
              <span className="settings-page__org-dot" aria-hidden="true" />
              <span>Organización: {settings.organizationCode}</span>
            </div>
          ) : null}
        </div>
      </section>

      {/* Tarjeta flotante de pestañas que solapa la base del hero */}
      <div className="settings-page__tabs-container">
        <div
          className="settings-page__tablist"
          role="tablist"
          aria-label="Secciones de configuración"
          onKeyDown={handleTabKeyDown}
        >
          <button
            ref={(el) => {
              tabRefs.current.empresa = el
            }}
            id="tab-empresa"
            type="button"
            role="tab"
            aria-selected={activeTab === 'empresa'}
            aria-controls="panel-empresa"
            tabIndex={activeTab === 'empresa' ? 0 : -1}
            className={`settings-page__tab${activeTab === 'empresa' ? ' settings-page__tab--active' : ''}`}
            onClick={() => setActiveTab('empresa')}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="settings-page__tab-icon">
              <path
                d="M4 20h16M6 20V6l6-3 6 3v14M9 9h2m-2 4h2m4-4h2m-2 4h2"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Empresa</span>
            {activeTab === 'empresa' ? <span className="settings-page__tab-dot" aria-hidden="true" /> : null}
          </button>

          <button
            ref={(el) => {
              tabRefs.current.usuarios = el
            }}
            id="tab-usuarios"
            type="button"
            role="tab"
            aria-selected={activeTab === 'usuarios'}
            aria-controls="panel-usuarios"
            tabIndex={activeTab === 'usuarios' ? 0 : -1}
            className={`settings-page__tab${activeTab === 'usuarios' ? ' settings-page__tab--active' : ''}`}
            onClick={() => setActiveTab('usuarios')}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="settings-page__tab-icon">
              <path
                d="M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              <circle cx="9.5" cy="8" r="3" stroke="currentColor" strokeWidth="1.75" />
              <path
                d="M20 19v-1a4 4 0 0 0-3-3.87"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
            <span>Usuarios y roles</span>
            {usersTotal !== null ? <span className="settings-page__tab-count">{usersTotal}</span> : null}
          </button>

          <button
            ref={(el) => {
              tabRefs.current.apariencia = el
            }}
            id="tab-apariencia"
            type="button"
            role="tab"
            aria-selected={activeTab === 'apariencia'}
            aria-controls="panel-apariencia"
            tabIndex={activeTab === 'apariencia' ? 0 : -1}
            className={`settings-page__tab${activeTab === 'apariencia' ? ' settings-page__tab--active' : ''}`}
            onClick={() => setActiveTab('apariencia')}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="settings-page__tab-icon">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
              <circle cx="9" cy="10" r="1.25" fill="currentColor" />
              <circle cx="13" cy="8.5" r="1.25" fill="currentColor" />
              <circle cx="15.5" cy="12" r="1.25" fill="currentColor" />
            </svg>
            <span>Apariencia</span>
          </button>
        </div>
      </div>

      {/* Contenido de la pestaña activa */}
      <div className="settings-page__body">
        {activeTab === 'empresa' ? (
          <div id="panel-empresa" role="tabpanel" aria-labelledby="tab-empresa">
            {isLoading ? (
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
            ) : null}
          </div>
        ) : null}

        {activeTab === 'usuarios' ? (
          <div id="panel-usuarios" role="tabpanel" aria-labelledby="tab-usuarios">
            <UsersTab repository={resolvedRepo} onTotalLoaded={setUsersTotal} />
          </div>
        ) : null}

        {activeTab === 'apariencia' ? (
          <div id="panel-apariencia" role="tabpanel" aria-labelledby="tab-apariencia">
            <AppearanceTab />
          </div>
        ) : null}
      </div>
    </div>
  )
}
