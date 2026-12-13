// SOLID: SRP — RENDERIZA LA VISTA PREVIA DEL PANEL EJECUTIVO DENTRO DE UN MOCKUP DE MAC CON DIAGRAMA DE BARRAS.
import './LoginPreviewCard.css'

const PREVIEW_BARS = [
  { label: 'Ene', height: 42 },
  { label: 'Feb', height: 58 },
  { label: 'Mar', height: 51 },
  { label: 'Abr', height: 74 },
  { label: 'May', height: 66 },
  { label: 'Jun', height: 92, active: true },
]

export function LoginPreviewCard() {
  return (
    <div className="mac-mockup" aria-hidden="true">
      <div className="mac-mockup__lid">
        <div className="mac-mockup__notch" />
        <div className="login-preview">
          <div className="login-preview__bar">
            <div className="login-preview__dots">
              <span className="login-preview__dot login-preview__dot--red" />
              <span className="login-preview__dot login-preview__dot--amber" />
              <span className="login-preview__dot login-preview__dot--green" />
              <span className="login-preview__label">Panel Ejecutivo</span>
            </div>
            <div className="login-preview__bar-right">
              <span className="login-preview__avatar">ERP</span>
            </div>
          </div>

          <div className="login-preview__kpis">
            <div className="login-preview__kpi">
              <span className="login-preview__kpi-title">Facturación</span>
              <span className="login-preview__kpi-value">$148,250</span>
              <span className="login-preview__kpi-delta login-preview__kpi-delta--up">↑ 14.2%</span>
            </div>
            <div className="login-preview__kpi">
              <span className="login-preview__kpi-title">Clientes</span>
              <span className="login-preview__kpi-value">342</span>
              <span className="login-preview__kpi-delta login-preview__kpi-delta--up">↑ 18 este mes</span>
            </div>
            <div className="login-preview__kpi">
              <span className="login-preview__kpi-title">Por Cobrar</span>
              <span className="login-preview__kpi-value">$34,890</span>
              <span className="login-preview__kpi-delta login-preview__kpi-delta--warn">4 pendientes</span>
            </div>
          </div>

          <div className="login-preview__chart">
            <div className="login-preview__chart-head">
              <span>Ingresos mensuales</span>
              <span className="login-preview__chart-tag">USD · 2026</span>
            </div>
            <div className="login-preview__bars">
              {PREVIEW_BARS.map((bar) => (
                <div key={bar.label} className="login-preview__bar-col">
                  <div className="login-preview__bar-track">
                    <div
                      className={`login-preview__bar-fill${bar.active ? ' login-preview__bar-fill--active' : ''}`}
                      style={{ height: `${bar.height}%` }}
                    />
                  </div>
                  <span className="login-preview__bar-label">{bar.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="login-preview__table">
            <div className="login-preview__row">
              <div className="login-preview__row-main">
                <span className="login-preview__row-title">Inversiones del Pacífico</span>
                <span className="login-preview__row-sub">Factura F001-492</span>
              </div>
              <div className="login-preview__row-side">
                <span className="login-preview__row-amount">$20,690.50</span>
                <span className="login-preview__status login-preview__status--paid">Pagado</span>
              </div>
            </div>
            <div className="login-preview__row">
              <div className="login-preview__row-main">
                <span className="login-preview__row-title">TechSupply Global</span>
                <span className="login-preview__row-sub">Orden OC-4921</span>
              </div>
              <div className="login-preview__row-side">
                <span className="login-preview__row-amount">$18,340.50</span>
                <span className="login-preview__status login-preview__status--pending">Pendiente</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="mac-mockup__base">
        <div className="mac-mockup__lip" />
      </div>
    </div>
  )
}
