// SOLID: SRP — RENDERIZA LA MACBOOK LIQUID GLASS DEL LOGIN CON MINICURSOR ANIMADO, DARK MODE, COLORES, GUÍA Y ACCESIBILIDAD.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import './LoginPreviewCard.css'

interface PreviewScene {
  id: string
  dark: boolean
  accent: string
  accentSoft: string
  cursorX: string
  cursorY: string
  thought: string
  showGuide: boolean
  showA11y: boolean
}

const PREVIEW_SCENES: PreviewScene[] = [
  {
    id: 'intro-light',
    dark: false,
    accent: '#2563EB',
    accentSoft: 'rgba(37, 99, 235, 0.14)',
    cursorX: '36%',
    cursorY: '56%',
    thought: 'Todo tu ERP conectado en tiempo real.',
    showGuide: false,
    showA11y: false,
  },
  {
    id: 'dark-mode',
    dark: true,
    accent: '#0A84FF',
    accentSoft: 'rgba(10, 132, 255, 0.2)',
    cursorX: '77%',
    cursorY: '13%',
    thought: 'Modo oscuro mate para descansar tu vista.',
    showGuide: false,
    showA11y: false,
  },
  {
    id: 'color-emerald',
    dark: true,
    accent: '#30D158',
    accentSoft: 'rgba(48, 209, 88, 0.2)',
    cursorX: '83%',
    cursorY: '13%',
    thought: '10 colores Apple guardados en tu perfil.',
    showGuide: false,
    showA11y: false,
  },
  {
    id: 'color-violet',
    dark: false,
    accent: '#AF52DE',
    accentSoft: 'rgba(175, 82, 222, 0.16)',
    cursorX: '83%',
    cursorY: '13%',
    thought: 'Cambia de color y tema con un toque.',
    showGuide: false,
    showA11y: false,
  },
  {
    id: 'guide-voice',
    dark: false,
    accent: '#007AFF',
    accentSoft: 'rgba(0, 122, 255, 0.14)',
    cursorX: '70%',
    cursorY: '13%',
    thought: 'Di "guía" y el sistema te explica paso a paso.',
    showGuide: true,
    showA11y: false,
  },
  {
    id: 'a11y-vision-voice',
    dark: true,
    accent: '#FF9F0A',
    accentSoft: 'rgba(255, 159, 10, 0.2)',
    cursorX: '89%',
    cursorY: '13%',
    thought: 'Accesibilidad en Visión y Voz (TalkBack).',
    showGuide: false,
    showA11y: true,
  },
]

const BAR_SERIES = [
  { id: 'ene', label: 'E', h: 46 },
  { id: 'feb', label: 'F', h: 62 },
  { id: 'mar', label: 'M', h: 54 },
  { id: 'abr', label: 'A', h: 78 },
  { id: 'may', label: 'M', h: 70 },
  { id: 'jun', label: 'J', h: 94 },
]

interface LoginPreviewCardProps {
  heading?: ReactNode
}

export function LoginPreviewCard({ heading }: LoginPreviewCardProps) {
  const [sceneIndex, setSceneIndex] = useState(0)
  const [clicking, setClicking] = useState(false)
  const stageRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    let clickTimer: number | null = null
    const id = window.setInterval(() => {
      setSceneIndex((prev) => (prev + 1) % PREVIEW_SCENES.length)
      setClicking(true)
      clickTimer = window.setTimeout(() => setClicking(false), 360)
    }, 3400)
    return () => {
      window.clearInterval(id)
      if (clickTimer !== null) window.clearTimeout(clickTimer)
    }
  }, [])

  const scene = PREVIEW_SCENES[sceneIndex] ?? PREVIEW_SCENES[0]

  useEffect(() => {
    const loginRoot = stageRef.current?.closest<HTMLElement>('.login-screen')
    if (!loginRoot) return
    loginRoot.dataset.loginDark = scene.dark ? 'true' : 'false'
    loginRoot.style.setProperty('--brand', scene.accent)
    return () => {
      delete loginRoot.dataset.loginDark
      loginRoot.style.removeProperty('--brand')
    }
  }, [scene.dark, scene.accent])

  const stageStyle = {
    '--preview-accent': scene.accent,
    '--preview-accent-soft': scene.accentSoft,
  } as CSSProperties

  return (
    <div
      ref={stageRef}
      className={`mac-stage${scene.dark ? ' mac-stage--dark' : ''}`}
      style={stageStyle}
    >
      <div className="mac-stage__backdrop" aria-hidden="true" />
      <div className="mac-stage__aura" aria-hidden="true" />
      <div className="mac-stage__scene">
        <div className="mac-stage__left">
          <div className="mac-apple-reveal mac-apple-reveal--1">{heading}</div>
          <div className="mac-stage__frame mac-apple-reveal mac-apple-reveal--2" aria-hidden="true">
            <div className="mac-mockup">
              <div className="mac-mockup__lid">
                <div className="mac-mockup__camera" />
                <div className={`mac-screen login-preview${scene.dark ? ' mac-screen--dark' : ''}`}>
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
                    {/* Topbar con mini controles reales: Guía, Dark toggle, Color, Accesibilidad */}
                    <div className="mac-erp__topbar">
                      <div className="mac-erp__tabs">
                        <span className="mac-erp__tab mac-erp__tab--active">Analítica</span>
                        <span className="mac-erp__tab">Indicadores</span>
                        <span className="mac-erp__tab">Operaciones</span>
                      </div>
                      <div className="mac-erp__mini-tools">
                        <span
                          className={`mac-mini-pill mac-mini-pill--guide${scene.showGuide ? ' mac-mini-pill--on' : ''}`}
                          title="Guía por voz"
                        />
                        <span
                          className={`mac-mini-switch${scene.dark ? ' mac-mini-switch--on' : ''}`}
                          title="Modo oscuro mate"
                        >
                          <i />
                        </span>
                        <span
                          className="mac-mini-swatch"
                          style={{ background: scene.accent }}
                          title="Color del tema"
                        />
                        <span
                          className={`mac-mini-a11y${scene.showA11y ? ' mac-mini-a11y--on' : ''}`}
                          title="Accesibilidad Visión y Voz"
                        />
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
                        <span className="mac-erp__kpi-chip mac-erp__kpi-chip--accent">98% ret.</span>
                      </div>
                      <div className="mac-erp__kpi">
                        <span className="mac-erp__kpi-lbl">Cartera sana</span>
                        <strong className="mac-erp__kpi-val">88%</strong>
                        <span className="mac-erp__kpi-chip mac-erp__kpi-chip--amber">4 pend.</span>
                      </div>
                    </div>

                    {/* Fila de gráficos */}
                    <div className="mac-erp__charts">
                      <div className="mac-erp__chart-box mac-erp__chart-box--wide">
                        <div className="mac-erp__chart-top">
                          <span>Flujo de ventas</span>
                          <strong style={{ color: scene.accent }}>+18.4%</strong>
                        </div>
                        <svg className="mac-erp__line" viewBox="0 0 180 62" fill="none">
                          <path
                            d="M4 52 C28 48, 38 30, 62 34 C86 38, 102 18, 126 22 C148 25, 162 10, 176 8 L176 58 L4 58 Z"
                            fill={scene.accentSoft}
                          />
                          <path
                            d="M4 52 C28 48, 38 30, 62 34 C86 38, 102 18, 126 22 C148 25, 162 10, 176 8"
                            stroke={scene.accent}
                            strokeWidth="2.4"
                            strokeLinecap="round"
                          />
                          <circle cx="176" cy="8" r="3.5" fill="#ffffff" stroke={scene.accent} strokeWidth="2" />
                        </svg>
                      </div>

                      <div className="mac-erp__chart-box">
                        <div className="mac-erp__chart-top">
                          <span>Semestral</span>
                        </div>
                        <div className="mac-erp__bars">
                          {BAR_SERIES.map((b, idx) => (
                            <div key={b.id} className="mac-erp__bar-col">
                              <div className="mac-erp__bar-track">
                                <div
                                  className="mac-erp__bar-fill"
                                  style={{
                                    height: `${b.h}%`,
                                    background: scene.accent,
                                    opacity: 0.38 + idx * 0.12,
                                  }}
                                />
                              </div>
                              <span>{b.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="mac-erp__chart-box mac-erp__chart-box--donut">
                        <svg className="mac-erp__donut" viewBox="0 0 60 60">
                          <circle cx="30" cy="30" r="21" fill="none" stroke="rgba(148,163,184,0.2)" strokeWidth="7" />
                          <circle
                            cx="30"
                            cy="30"
                            r="21"
                            fill="none"
                            stroke={scene.accent}
                            strokeWidth="7"
                            strokeDasharray="114 132"
                            strokeLinecap="round"
                            transform="rotate(-90 30 30)"
                          />
                          <text
                            x="30"
                            y="34"
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight="700"
                            fill={scene.dark ? '#f5f5f7' : '#1d1d1f'}
                          >
                            88%
                          </text>
                        </svg>
                        <span className="mac-erp__donut-lbl">Liquidez</span>
                      </div>
                    </div>

                    {/* Mini overlay autoexplicativo de Guía por Voz */}
                    {scene.showGuide ? (
                      <div className="mac-mini-callout">
                        <span className="mac-mini-callout__tag">Guía por voz</span>
                        <p>Di &ldquo;guía&rdquo; y te explico cada botón sin tecnicismos.</p>
                      </div>
                    ) : null}

                    {/* Mini overlay de Accesibilidad Visión + Voz */}
                    {scene.showA11y ? (
                      <div className="mac-mini-callout mac-mini-callout--dark">
                        <span className="mac-mini-callout__tag">Visión · Voz</span>
                        <p>Daltonismo, Alto Contraste AAA y TalkBack activos.</p>
                      </div>
                    ) : null}
                  </div>

                  {/* Minicursor estilo Apple macOS con pulso de clic */}
                  <div
                    className={`mac-cursor${clicking ? ' mac-cursor--click' : ''}`}
                    style={{ left: scene.cursorX, top: scene.cursorY }}
                  >
                    <svg viewBox="0 0 24 24" fill="none">
                      <path
                        d="M5 3.5 18.5 13l-6.2 1.1L9.5 20 5 3.5Z"
                        fill="#111827"
                        stroke="#ffffff"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="mac-cursor__pulse" />
                  </div>
                </div>
              </div>

              <div className="mac-mockup__base">
                <div className="mac-mockup__lip" />
              </div>
            </div>
          </div>

          <p className="mac-stage__caption mac-apple-reveal mac-apple-reveal--3" aria-hidden="true">
            Modo oscuro mate · 10 colores · Accesibilidad y guía por voz.
          </p>
        </div>

        <div className="mac-stage__side mac-apple-reveal mac-apple-reveal--3" aria-hidden="true">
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

          {/* Burbuja de pensamiento del muñequito explicando brevemente cada función */}
          <div className="mac-thought">
            <span className="mac-thought__bubble" key={scene.id}>
              <span className="mac-thought__dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span>{scene.thought}</span>
            </span>
            <span className="mac-thought__tail mac-thought__tail--lg" />
            <span className="mac-thought__tail mac-thought__tail--sm" />
          </div>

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
