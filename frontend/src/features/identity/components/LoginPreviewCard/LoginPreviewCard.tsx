// SOLID: SRP — RENDERIZA UNA MAC BLANCA CON APERTURA 3D MOSTRANDO UNA RÉPLICA REALISTA DEL ERP Y MENSAJE INFERIOR.
import { useEffect, useState } from 'react'
import './LoginPreviewCard.css'

const THOUGHT_PHRASES = [
  'Centraliza ventas, inventario y finanzas',
  'Controla toda tu empresa en un solo panel',
  'Facturación, clientes y proyectos en vivo',
]

const BAR_SERIES = [
  { id: 'ene', label: 'E', h: 46, color: '#bfdbfe' },
  { id: 'feb', label: 'F', h: 62, color: '#93c5fd' },
  { id: 'mar', label: 'M', h: 54, color: '#93c5fd' },
  { id: 'abr', label: 'A', h: 78, color: '#60a5fa' },
  { id: 'may', label: 'M', h: 70, color: '#3b82f6' },
  { id: 'jun', label: 'J', h: 94, color: '#2563eb' },
]

export function LoginPreviewCard() {
  const [thoughtIndex, setThoughtIndex] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => {
      setThoughtIndex((prev) => (prev + 1) % THOUGHT_PHRASES.length)
    }, 3200)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div className="mac-stage" aria-hidden="true">
      <div className="mac-stage__aura" />
      <div className="mac-stage__scene">
        <div className="mac-stage__frame">
          <div className="mac-mockup">
        <div className="mac-mockup__lid">
          <div className="mac-mockup__camera" />
          <div className="mac-screen login-preview">
            {/* Sidebar miniatura del ERP */}
            <div className="mac-erp__sidebar">
              <span className="mac-erp__brand-dot" />
              <span className="mac-erp__nav-dot mac-erp__nav-dot--active" />
              <span className="mac-erp__nav-dot" />
              <span className="mac-erp__nav-dot" />
              <span className="mac-erp__nav-dot" />
              <span className="mac-erp__nav-dot" />
            </div>

            {/* Área principal del ERP */}
            <div className="mac-erp__main">
              {/* Topbar */}
              <div className="mac-erp__topbar">
                <div className="mac-erp__tabs">
                  <span className="mac-erp__tab mac-erp__tab--active">Analítica</span>
                  <span className="mac-erp__tab">Indicadores</span>
                  <span className="mac-erp__tab">Operaciones</span>
                </div>
                <div className="mac-erp__org-pill">
                  <span className="mac-erp__org-dot" />
                  <span>ERP</span>
                </div>
              </div>

              {/* KPIs compactos */}
              <div className="mac-erp__kpis">
                <div className="mac-erp__kpi">
                  <span className="mac-erp__kpi-lbl">Ingresos mes</span>
                  <strong className="mac-erp__kpi-val">$148,250</strong>
                  <span className="mac-erp__kpi-chip mac-erp__kpi-chip--up">+14.2%</span>
                </div>
                <div className="mac-erp__kpi">
                  <span className="mac-erp__kpi-lbl">Clientes activos</span>
                  <strong className="mac-erp__kpi-val">342</strong>
                  <span className="mac-erp__kpi-chip mac-erp__kpi-chip--blue">98% ret.</span>
                </div>
                <div className="mac-erp__kpi">
                  <span className="mac-erp__kpi-lbl">Cartera sana</span>
                  <strong className="mac-erp__kpi-val">88%</strong>
                  <span className="mac-erp__kpi-chip mac-erp__kpi-chip--amber">4 pend.</span>
                </div>
              </div>

              {/* Fila de gráficos: Línea + Barras + Donut */}
              <div className="mac-erp__charts">
                <div className="mac-erp__chart-box mac-erp__chart-box--wide">
                  <div className="mac-erp__chart-top">
                    <span>Flujo de ventas</span>
                    <strong>+18.4%</strong>
                  </div>
                  <svg className="mac-erp__line" viewBox="0 0 180 62" fill="none">
                    <path
                      d="M4 52 C28 48, 38 30, 62 34 C86 38, 102 18, 126 22 C148 25, 162 10, 176 8 L176 58 L4 58 Z"
                      fill="rgba(0, 122, 255, 0.1)"
                    />
                    <path
                      d="M4 52 C28 48, 38 30, 62 34 C86 38, 102 18, 126 22 C148 25, 162 10, 176 8"
                      stroke="#007aff"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <circle cx="176" cy="8" r="3.5" fill="#ffffff" stroke="#007aff" strokeWidth="2" />
                  </svg>
                </div>

                <div className="mac-erp__chart-box">
                  <div className="mac-erp__chart-top">
                    <span>Semestral</span>
                  </div>
                  <div className="mac-erp__bars">
                    {BAR_SERIES.map((b) => (
                      <div key={b.id} className="mac-erp__bar-col">
                        <div className="mac-erp__bar-track">
                          <div className="mac-erp__bar-fill" style={{ height: `${b.h}%`, background: b.color }} />
                        </div>
                        <span>{b.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mac-erp__chart-box mac-erp__chart-box--donut">
                  <svg className="mac-erp__donut" viewBox="0 0 60 60">
                    <circle cx="30" cy="30" r="21" fill="none" stroke="rgba(0,0,0,0.06)" strokeWidth="7" />
                    <circle
                      cx="30"
                      cy="30"
                      r="21"
                      fill="none"
                      stroke="#34c759"
                      strokeWidth="7"
                      strokeDasharray="114 132"
                      strokeLinecap="round"
                      transform="rotate(-90 30 30)"
                    />
                    <text x="30" y="34" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1d1d1f">
                      88%
                    </text>
                  </svg>
                  <span className="mac-erp__donut-lbl">Liquidez</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mac-mockup__base">
          <div className="mac-mockup__lip" />
        </div>
        </div>
        </div>

        <div className="mac-stage__side">
          {/* QR grande arriba del señor, sin caja exterior */}
          <div className="mac-stage__qr-bare">
            <img
              src="/assets/app-qr.svg"
              alt=""
              className="mac-stage__qr-big"
              width={116}
              height={116}
            />
            <span className="mac-stage__qr-label">Disponible aquí</span>
          </div>

          {/* Burbuja de pensamiento explicando brevemente el sistema */}
          <div className="mac-thought">
            <span className="mac-thought__bubble" key={thoughtIndex}>
              <span className="mac-thought__dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span>{THOUGHT_PHRASES[thoughtIndex]}</span>
            </span>
            <span className="mac-thought__tail mac-thought__tail--lg" />
            <span className="mac-thought__tail mac-thought__tail--sm" />
          </div>

          {/* Empresario 3D vestido de celeste SIN caja, con boca, cabeza y mano articuladas */}
          <svg
            className="mac-exec-svg"
            viewBox="0 0 180 190"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Sombra suave en la base del personaje */}
            <ellipse cx="92" cy="182" rx="46" ry="7" fill="rgba(8, 28, 74, 0.22)" />

            {/* Torso / Blazer celeste + camisa blanca + corbata azul */}
            <g className="mac-exec__body">
              <path
                d="M44 176 C44 134, 58 118, 92 118 C126 118, 140 134, 140 176 Z"
                fill="#7dd3fc"
              />
              {/* Solapas blazer celeste */}
              <path d="M72 118 L92 152 L80 120 Z" fill="#38bdf8" />
              <path d="M112 118 L92 152 L104 120 Z" fill="#38bdf8" />
              {/* Camisa blanca */}
              <path d="M78 118 L92 150 L106 118 Z" fill="#ffffff" />
              {/* Corbata azul base */}
              <path d="M89 124 L95 124 L94 148 L92 153 L90 148 Z" fill="#1d4ed8" />
              {/* Brazo derecho apoyado suavemente */}
              <path
                d="M130 134 C146 144, 150 162, 142 176 L128 176 C132 162, 130 150, 122 142 Z"
                fill="#67c7f9"
              />
            </g>

            {/* Brazo y mano izquierda articulada señalando hacia la MacBook */}
            <g className="mac-exec__arm-left">
              <path
                d="M54 134 C36 138, 22 126, 16 112"
                stroke="#7dd3fc"
                strokeWidth="17"
                strokeLinecap="round"
              />
              {/* Puño blanco */}
              <circle cx="17" cy="112" r="8.5" fill="#ffffff" />
              {/* Mano gesticulando hacia la pantalla */}
              <g className="mac-exec__hand">
                <circle cx="12" cy="103" r="8.5" fill="#f7c8a4" />
                <path
                  d="M6 101 L1 94"
                  stroke="#f7c8a4"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
                <path
                  d="M11 96 L8 88"
                  stroke="#f7c8a4"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
              </g>
            </g>

            {/* Cabeza articulada (asiente y habla) */}
            <g className="mac-exec__head">
              {/* Cuello */}
              <rect x="83" y="102" width="18" height="20" rx="9" fill="#e9b28a" />
              {/* Orejas */}
              <circle cx="58" cy="74" r="8" fill="#f2bc95" />
              <circle cx="126" cy="74" r="8" fill="#f2bc95" />
              {/* Rostro 3D suave */}
              <rect x="60" y="34" width="64" height="76" rx="31" fill="#f9cba7" />
              {/* Sombra suave mejilla */}
              <ellipse cx="73" cy="82" rx="6" ry="3.5" fill="rgba(239, 114, 114, 0.22)" />
              <ellipse cx="111" cy="82" rx="6" ry="3.5" fill="rgba(239, 114, 114, 0.22)" />
              {/* Cabello moderno */}
              <path
                d="M58 66 C56 42, 70 24, 93 24 C117 24, 129 40, 126 66 C122 52, 110 46, 94 46 C76 46, 65 52, 58 66 Z"
                fill="#1e293b"
              />
              <path
                d="M72 34 C86 27, 105 28, 116 37"
                stroke="#334155"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              {/* Gafas sutiles modernas */}
              <rect x="68" y="64" width="20" height="14" rx="6" fill="rgba(255,255,255,0.28)" stroke="#1e293b" strokeWidth="2.4" />
              <rect x="96" y="64" width="20" height="14" rx="6" fill="rgba(255,255,255,0.28)" stroke="#1e293b" strokeWidth="2.4" />
              <path d="M88 71 L96 71" stroke="#1e293b" strokeWidth="2.4" />
              {/* Ojos */}
              <circle cx="78" cy="71" r="3" fill="#0f172a" />
              <circle cx="106" cy="71" r="3" fill="#0f172a" />
              <circle cx="79" cy="70" r="1" fill="#ffffff" />
              <circle cx="107" cy="70" r="1" fill="#ffffff" />
              {/* Boca animada hablando */}
              <ellipse className="mac-exec__mouth" cx="92" cy="92" rx="8" ry="4.5" fill="#9f1239" />
              <path d="M86 90 Q92 92 98 90" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
            </g>
          </svg>
        </div>
      </div>

      <p className="mac-stage__caption">
        Control financiero, operativo y comercial en tiempo real.
      </p>
    </div>
  )
}
