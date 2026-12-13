// SOLID: SRP — MUESTRA LA PESTAÑA DE APARIENCIA EN MODO CLARO ÚNICO Y CUMPLIMIENTO WCAG AA.

import './AppearanceTab.css'

export function AppearanceTab() {
  return (
    <section className="appearance-tab" aria-label="Apariencia de la interfaz">
      <div className="appearance-tab__header">
        <div className="appearance-tab__header-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.75" />
            <path
              d="M12 3v2M12 19v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M3 12h2M19 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <div>
          <h2 className="appearance-tab__title">Apariencia de la interfaz</h2>
          <p className="appearance-tab__subtitle">
            Entorno visual estandarizado del sistema de gestión empresarial.
          </p>
        </div>
      </div>

      <div className="appearance-tab__card-grid">
        <article className="appearance-tab__theme-card" aria-label="Tema Claro activo">
          <div className="appearance-tab__theme-top">
            <div className="appearance-tab__theme-meta">
              <div className="appearance-tab__theme-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.75" />
                  <path
                    d="M12 4v1.5M12 18.5V20M6.34 6.34l1.06 1.06M16.6 16.6l1.06 1.06M4 12h1.5M18.5 12H20M6.34 17.66l1.06-1.06M16.6 7.4l1.06-1.06"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <div>
                <h3 className="appearance-tab__theme-name">Claro</h3>
                <span className="appearance-tab__theme-caption">Recomendado para oficina</span>
              </div>
            </div>

            <span className="appearance-tab__check" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="m5 12 4.5 4.5L19 7"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </div>

          {/* Mini vista previa en tema claro */}
          <div className="appearance-tab__preview" aria-hidden="true">
            <div className="appearance-tab__preview-bar">
              <div className="appearance-tab__preview-brand">
                <span className="appearance-tab__preview-dot" />
                <span className="appearance-tab__preview-line appearance-tab__preview-line--sm" />
              </div>
              <span className="appearance-tab__preview-avatar" />
            </div>

            <div className="appearance-tab__preview-kpis">
              <div className="appearance-tab__preview-kpi">
                <span className="appearance-tab__preview-line appearance-tab__preview-line--xs" />
                <span className="appearance-tab__preview-pill appearance-tab__preview-pill--brand" />
              </div>
              <div className="appearance-tab__preview-kpi">
                <span className="appearance-tab__preview-line appearance-tab__preview-line--xs" />
                <span className="appearance-tab__preview-pill appearance-tab__preview-pill--success" />
              </div>
              <div className="appearance-tab__preview-kpi">
                <span className="appearance-tab__preview-line appearance-tab__preview-line--xs" />
                <span className="appearance-tab__preview-pill appearance-tab__preview-pill--neutral" />
              </div>
            </div>

            <div className="appearance-tab__preview-rows">
              <span className="appearance-tab__preview-line appearance-tab__preview-line--full" />
              <span className="appearance-tab__preview-line appearance-tab__preview-line--md" />
            </div>
          </div>
        </article>
      </div>

      {/* Bloque informativo WCAG AA */}
      <div className="appearance-tab__info-box">
        <div className="appearance-tab__info-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
            <path
              d="M12 10v6M12 7.5h.01"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <div className="appearance-tab__info-body">
          <h3 className="appearance-tab__info-title">Accesibilidad y ergonomía visual</h3>
          <p className="appearance-tab__info-text">
            El tema claro está optimizado para entornos de oficina con alto contraste y cumplimiento WCAG AA.
          </p>
        </div>
      </div>
    </section>
  )
}
