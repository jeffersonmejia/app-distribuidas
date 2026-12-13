// SOLID: SRP — RENDERIZA UNA MAC BLANCA QUE SE ABRE AL CARGAR MOSTRANDO LA VISTA ANALÍTICA DEL RESUMEN.
import './LoginPreviewCard.css'

const MINI_BARS = [
  { label: 'Fact.', height: 84, color: '#007aff' },
  { label: 'Cobr.', height: 42, color: '#ff9500' },
  { label: 'Déb.', height: 68, color: '#5856d6' },
  { label: 'Clien.', height: 76, color: '#34c759' },
]

export function LoginPreviewCard() {
  return (
    <div className="mac-mockup" aria-hidden="true">
      <div className="mac-mockup__lid">
        <div className="mac-mockup__camera" />
        <div className="mac-screen login-preview">
          {/* Mini topbar igual al Resumen */}
          <div className="mac-screen__topbar">
            <div className="mac-screen__dots">
              <span className="mac-screen__dot mac-screen__dot--red" />
              <span className="mac-screen__dot mac-screen__dot--amber" />
              <span className="mac-screen__dot mac-screen__dot--green" />
            </div>
            <div className="mac-screen__tabs">
              <span className="mac-screen__tab mac-screen__tab--active">Analítica</span>
              <span className="mac-screen__tab">Indicadores</span>
              <span className="mac-screen__tab">Operaciones</span>
            </div>
            <span className="mac-screen__org">ERP</span>
          </div>

          {/* Mini encabezado Panel general */}
          <div className="mac-screen__hero">
            <strong>Panel general</strong>
            <span>Resumen operativo y financiero</span>
          </div>

          {/* Mini banner de recomendación */}
          <div className="mac-screen__insight">
            <span className="mac-screen__insight-dot" />
            <span>Operación estable: 88% de cartera cobrada y stock óptimo.</span>
          </div>

          {/* Los 3 gráficos iguales a la primera página (Línea, Barras verticales, Pie Chart) */}
          <div className="mac-screen__charts">
            {/* 1. Línea */}
            <div className="mac-screen__card">
              <span className="mac-screen__card-title">Tendencia</span>
              <svg className="mac-screen__line-svg" viewBox="0 0 110 56" fill="none">
                <line x1="6" y1="16" x2="104" y2="16" stroke="rgba(0,0,0,0.06)" strokeDasharray="2 3" />
                <line x1="6" y1="34" x2="104" y2="34" stroke="rgba(0,0,0,0.06)" strokeDasharray="2 3" />
                <polyline
                  points="10,42 36,30 62,34 86,18 102,12"
                  stroke="#007aff"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="102" cy="12" r="3.5" fill="#ffffff" stroke="#007aff" strokeWidth="2" />
              </svg>
              <span className="mac-screen__card-meta">$148.2k</span>
            </div>

            {/* 2. Barras verticales */}
            <div className="mac-screen__card">
              <span className="mac-screen__card-title">Finanzas</span>
              <div className="mac-screen__bars">
                {MINI_BARS.map((bar) => (
                  <div key={bar.label} className="mac-screen__bar-col">
                    <div className="mac-screen__bar-track">
                      <div
                        className="mac-screen__bar-fill"
                        style={{ height: `${bar.height}%`, backgroundColor: bar.color }}
                      />
                    </div>
                    <span className="mac-screen__bar-lbl">{bar.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Pie / Donut */}
            <div className="mac-screen__card mac-screen__card--pie">
              <span className="mac-screen__card-title">Cartera</span>
              <svg className="mac-screen__pie-svg" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r="22" fill="none" stroke="rgba(0,0,0,0.06)" strokeWidth="8" />
                <circle
                  cx="32"
                  cy="32"
                  r="22"
                  fill="none"
                  stroke="#34c759"
                  strokeWidth="8"
                  strokeDasharray="116 138"
                  transform="rotate(-90 32 32)"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="22"
                  fill="none"
                  stroke="#ff9500"
                  strokeWidth="8"
                  strokeDasharray="22 138"
                  strokeDashoffset="-116"
                  transform="rotate(-90 32 32)"
                />
                <text x="32" y="36" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1d1d1f">
                  88%
                </text>
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Base blanca aluminio de la Mac */}
      <div className="mac-mockup__base">
        <div className="mac-mockup__lip" />
      </div>
    </div>
  )
}
