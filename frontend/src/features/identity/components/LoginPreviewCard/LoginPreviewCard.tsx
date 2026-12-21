// SOLID: SRP — RENDERIZA UNA MAC BLANCA CON APERTURA 3D MOSTRANDO UNA RÉPLICA REALISTA DEL ERP Y MENSAJE INFERIOR.
import { useEffect, useState, type ReactNode } from 'react'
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

interface LoginPreviewCardProps {
  heading?: ReactNode
}

export function LoginPreviewCard({ heading }: LoginPreviewCardProps) {
  const [thoughtIndex, setThoughtIndex] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => {
      setThoughtIndex((prev) => (prev + 1) % THOUGHT_PHRASES.length)
    }, 3200)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div className="mac-stage">
      <div className="mac-stage__aura" aria-hidden="true" />
      <div className="mac-stage__scene">
        <div className="mac-stage__left">
          {heading}
          <div className="mac-stage__frame" aria-hidden="true">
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

          <p className="mac-stage__caption" aria-hidden="true">
            Control financiero, operativo y comercial en tiempo real.
          </p>
        </div>

        <div className="mac-stage__side" aria-hidden="true">
          {/* QR grande arriba del señor, sin caja exterior */}
          <div className="mac-stage__qr-bare">
            <span className="mac-stage__qr-label">Disponible en cualquier dispositivo</span>
            <img
              src="/assets/app-qr.svg"
              alt=""
              className="mac-stage__qr-big"
              width={156}
              height={156}
            />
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

          {/* Empresario 3D real vestido de celeste (PNG transparente sin caja) */}
          <img
            src="/assets/empresario-3d.png"
            alt=""
            className="mac-exec-3d"
            loading="eager"
            decoding="async"
          />
        </div>
      </div>
    </div>
  )
}
