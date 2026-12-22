// SOLID: SRP — PREVIEW INTERACTIVO ESTILO APPLE EN LOGIN: MACBOOK CON CURSOR, PERSONALIZACIÓN, ACCESIBILIDAD E IPHONE/ESCRITORIO CON QR.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useIsMobileViewport } from '../../../../utils/useIsMobileViewport'
import './LoginPreviewCard.css'

type DeviceMode = 'mac' | 'iphone-qr' | 'tablet-qr' | 'desktop-qr'
type MiniToolTarget =
  | 'guide'
  | 'dark'
  | 'color'
  | 'color-emerald'
  | 'color-violet'
  | 'a11y'
  | 'a11y-rg-pill'
  | 'a11y-voice-tab'
  | null

interface PreviewScene {
  id: string
  device: DeviceMode
  durationMs: number
  dark: boolean
  accent: string
  accentSoft: string
  cursorX: string
  cursorY: string
  targetTool: MiniToolTarget
  thought: string
  guideStep: 'none' | 'kpis' | 'chart'
  a11yTab: 'none' | 'vision-open' | 'vision-daltonism' | 'voice'
  showColorPopover: boolean
}

const CURSOR_GLIDE_LEAD_MS = 560

const MINI_PALETTE = [
  { id: 'blue', hex: '#007AFF' },
  { id: 'emerald', hex: '#30D158' },
  { id: 'violet', hex: '#7C3AED' },
  { id: 'amber', hex: '#FF9F0A' },
  { id: 'rose', hex: '#FF2D55' },
] as const

const PREVIEW_SCENES: PreviewScene[] = [
  {
    id: 'intro-light',
    device: 'mac',
    durationMs: 2200,
    dark: false,
    accent: '#2563EB',
    accentSoft: 'rgba(37, 99, 235, 0.14)',
    cursorX: '34%',
    cursorY: '58%',
    targetTool: null,
    thought: 'Todo tu ERP conectado en tiempo real.',
    guideStep: 'none',
    a11yTab: 'none',
    showColorPopover: false,
  },
  {
    id: 'dark-mode',
    device: 'mac',
    durationMs: 2200,
    dark: true,
    accent: '#2563EB',
    accentSoft: 'rgba(37, 99, 235, 0.22)',
    cursorX: '77%',
    cursorY: '13%',
    targetTool: 'dark',
    thought: 'Personaliza el tema claro u oscuro a tu gusto.',
    guideStep: 'none',
    a11yTab: 'none',
    showColorPopover: false,
  },
  {
    id: 'color-open',
    device: 'mac',
    durationMs: 1100,
    dark: true,
    accent: '#2563EB',
    accentSoft: 'rgba(37, 99, 235, 0.22)',
    cursorX: '83%',
    cursorY: '13%',
    targetTool: 'color',
    thought: 'Elige entre 10 colores guardados en tu perfil.',
    guideStep: 'none',
    a11yTab: 'none',
    showColorPopover: true,
  },
  {
    id: 'color-emerald',
    device: 'mac',
    durationMs: 2200,
    dark: true,
    accent: '#30D158',
    accentSoft: 'rgba(48, 209, 88, 0.2)',
    cursorX: '79%',
    cursorY: '26%',
    targetTool: 'color-emerald',
    thought: 'Elige entre 10 colores guardados en tu perfil.',
    guideStep: 'none',
    a11yTab: 'none',
    showColorPopover: true,
  },
  {
    id: 'color-violet',
    device: 'mac',
    durationMs: 2200,
    dark: true,
    accent: '#7C3AED',
    accentSoft: 'rgba(124, 58, 237, 0.22)',
    cursorX: '83%',
    cursorY: '26%',
    targetTool: 'color-violet',
    thought: 'Cambia el color de todo el sistema al instante.',
    guideStep: 'none',
    a11yTab: 'none',
    showColorPopover: false,
  },
  {
    id: 'light-mode',
    device: 'mac',
    durationMs: 1800,
    dark: false,
    accent: '#7C3AED',
    accentSoft: 'rgba(124, 58, 237, 0.16)',
    cursorX: '77%',
    cursorY: '13%',
    targetTool: 'dark',
    thought: 'Vuelve al modo claro en un clic.',
    guideStep: 'none',
    a11yTab: 'none',
    showColorPopover: false,
  },
  {
    id: 'guide-kpis',
    device: 'mac',
    durationMs: 2700,
    dark: false,
    accent: '#7C3AED',
    accentSoft: 'rgba(124, 58, 237, 0.16)',
    cursorX: '70%',
    cursorY: '13%',
    targetTool: 'guide',
    thought: 'La guía enfoca cada sección y explica conceptos simples.',
    guideStep: 'kpis',
    a11yTab: 'none',
    showColorPopover: false,
  },
  {
    id: 'guide-chart',
    device: 'mac',
    durationMs: 2700,
    dark: false,
    accent: '#7C3AED',
    accentSoft: 'rgba(124, 58, 237, 0.16)',
    cursorX: '44%',
    cursorY: '66%',
    targetTool: null,
    thought: 'Avanza sección por sección o actívala diciendo "guía".',
    guideStep: 'chart',
    a11yTab: 'none',
    showColorPopover: false,
  },
  {
    id: 'a11y-vision-open',
    device: 'mac',
    durationMs: 1400,
    dark: false,
    accent: '#7C3AED',
    accentSoft: 'rgba(124, 58, 237, 0.16)',
    cursorX: '89%',
    cursorY: '13%',
    targetTool: 'a11y',
    thought: 'Accesibilidad separada en Visión y Voz.',
    guideStep: 'none',
    a11yTab: 'vision-open',
    showColorPopover: false,
  },
  {
    id: 'a11y-daltonism',
    device: 'mac',
    durationMs: 2700,
    dark: false,
    accent: '#7C3AED',
    accentSoft: 'rgba(124, 58, 237, 0.16)',
    cursorX: '82%',
    cursorY: '36%',
    targetTool: 'a11y-rg-pill',
    thought: 'Modo daltonismo Rojo-Verde, Azul-Amarillo y alto contraste.',
    guideStep: 'none',
    a11yTab: 'vision-daltonism',
    showColorPopover: false,
  },
  {
    id: 'a11y-voice',
    device: 'mac',
    durationMs: 2600,
    dark: false,
    accent: '#7C3AED',
    accentSoft: 'rgba(124, 58, 237, 0.16)',
    cursorX: '88%',
    cursorY: '24%',
    targetTool: 'a11y-voice-tab',
    thought: 'Lectura por voz guiada en cada sección del sistema.',
    guideStep: 'none',
    a11yTab: 'voice',
    showColorPopover: false,
  },
  {
    id: 'iphone-qr',
    device: 'iphone-qr',
    durationMs: 4200,
    dark: false,
    accent: '#7C3AED',
    accentSoft: 'rgba(124, 58, 237, 0.16)',
    cursorX: '50%',
    cursorY: '50%',
    targetTool: null,
    thought: 'Disponible en móvil, tablet y escritorio.',
    guideStep: 'none',
    a11yTab: 'none',
    showColorPopover: false,
  },
  {
    id: 'tablet-qr',
    device: 'tablet-qr',
    durationMs: 4200,
    dark: false,
    accent: '#7C3AED',
    accentSoft: 'rgba(124, 58, 237, 0.16)',
    cursorX: '50%',
    cursorY: '50%',
    targetTool: null,
    thought: 'Disponible en móvil, tablet y escritorio.',
    guideStep: 'none',
    a11yTab: 'none',
    showColorPopover: false,
  },
  {
    id: 'desktop-qr',
    device: 'desktop-qr',
    durationMs: 4200,
    dark: false,
    accent: '#7C3AED',
    accentSoft: 'rgba(124, 58, 237, 0.16)',
    cursorX: '50%',
    cursorY: '50%',
    targetTool: null,
    thought: 'Disponible en móvil, tablet y escritorio.',
    guideStep: 'none',
    a11yTab: 'none',
    showColorPopover: false,
  },
]

const QR_SCENE_INDICES: Record<'mobile' | 'tablet' | 'desktop', number> = {
  mobile: PREVIEW_SCENES.findIndex((s) => s.device === 'iphone-qr'),
  tablet: PREVIEW_SCENES.findIndex((s) => s.device === 'tablet-qr'),
  desktop: PREVIEW_SCENES.findIndex((s) => s.device === 'desktop-qr'),
}

const BAR_SERIES = [
  { id: 'ene', label: 'E', h: 46 },
  { id: 'feb', label: 'F', h: 62 },
  { id: 'mar', label: 'M', h: 54 },
  { id: 'abr', label: 'A', h: 78 },
  { id: 'may', label: 'M', h: 70 },
  { id: 'jun', label: 'J', h: 94 },
]

const AUTO_EXPLAIN_STORAGE_KEY = 'erp_login_autoexplain_enabled'

// SOLID: SRP — LEE LA PREFERENCIA PERSISTIDA DE AUTOEXPLICACIÓN EN LOGIN (ACTIVA POR DEFECTO).
function readAutoExplainPreference(): boolean {
  if (typeof window === 'undefined') return true
  try {
    return window.localStorage.getItem(AUTO_EXPLAIN_STORAGE_KEY) !== 'false'
  } catch {
    return true
  }
}

interface LoginPreviewCardProps {
  heading?: ReactNode
}

export function LoginPreviewCard({ heading }: LoginPreviewCardProps) {
  const [sceneIndex, setSceneIndex] = useState(0)
  const [cursorSceneIndex, setCursorSceneIndex] = useState(0)
  const [clicking, setClicking] = useState(false)
  const [themeWave, setThemeWave] = useState<{
    id: number
    x: string
    y: string
    color: string
  } | null>(null)
  const [cursorPos, setCursorPos] = useState<{ left: string; top: string }>({
    left: PREVIEW_SCENES[0].cursorX,
    top: PREVIEW_SCENES[0].cursorY,
  })
  const cursorPosRef = useRef(cursorPos)
  cursorPosRef.current = cursorPos
  const isMobile = useIsMobileViewport()
  const [autoExplain, setAutoExplain] = useState<boolean>(readAutoExplainPreference)
  const [tourRunning, setTourRunning] = useState<boolean>(
    () => typeof document !== 'undefined' && document.documentElement.dataset.tourRunning === 'true',
  )
  const stageRef = useRef<HTMLDivElement | null>(null)
  const screenRef = useRef<HTMLDivElement | null>(null)
  const guideBtnRef = useRef<HTMLSpanElement | null>(null)
  const darkBtnRef = useRef<HTMLSpanElement | null>(null)
  const colorBtnRef = useRef<HTMLSpanElement | null>(null)
  const emeraldDotRef = useRef<HTMLSpanElement | null>(null)
  const violetDotRef = useRef<HTMLSpanElement | null>(null)
  const a11yBtnRef = useRef<HTMLSpanElement | null>(null)
  const a11yRgPillRef = useRef<HTMLSpanElement | null>(null)
  const a11yVoiceTabRef = useRef<HTMLSpanElement | null>(null)

  const handleToggleAutoExplain = () => {
    setAutoExplain((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(AUTO_EXPLAIN_STORAGE_KEY, String(next))
      } catch {
        // Ignorar errores de almacenamiento privado
      }
      if (!next) {
        setSceneIndex(0)
        setCursorSceneIndex(0)
        setClicking(false)
      }
      return next
    })
  }

  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return
    const syncTourFlag = () => {
      const active = document.documentElement.dataset.tourRunning === 'true'
      setTourRunning(active)
      if (active) {
        setSceneIndex(0)
        setCursorSceneIndex(0)
        setClicking(false)
      }
    }
    syncTourFlag()
    const observer = new MutationObserver(syncTourFlag)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tour-running'] })
    return () => observer.disconnect()
  }, [])

  const isAnimating = autoExplain && !tourRunning && !isMobile
  const scene = isAnimating ? (PREVIEW_SCENES[sceneIndex] ?? PREVIEW_SCENES[0]) : PREVIEW_SCENES[0]
  const cursorScene = isAnimating ? (PREVIEW_SCENES[cursorSceneIndex] ?? scene) : PREVIEW_SCENES[0]

  // Mide el centro exacto del botón objetivo dentro de la pantalla para que la punta del cursor haga clic con precisión.
  useEffect(() => {
    const screenEl = screenRef.current
    const toolMap: Record<Exclude<MiniToolTarget, null>, HTMLSpanElement | null> = {
      guide: guideBtnRef.current,
      dark: darkBtnRef.current,
      color: colorBtnRef.current,
      'color-emerald': emeraldDotRef.current,
      'color-violet': violetDotRef.current,
      a11y: a11yBtnRef.current,
      'a11y-rg-pill': a11yRgPillRef.current,
      'a11y-voice-tab': a11yVoiceTabRef.current,
    }
    const targetEl = cursorScene.targetTool ? toolMap[cursorScene.targetTool] : null
    if (screenEl && targetEl) {
      const screenRect = screenEl.getBoundingClientRect()
      const targetRect = targetEl.getBoundingClientRect()
      if (screenRect.width > 0 && screenRect.height > 0 && targetRect.width > 0) {
        const centerX = targetRect.left - screenRect.left + targetRect.width / 2
        const centerY = targetRect.top - screenRect.top + targetRect.height / 2
        // La punta de la flecha del SVG (x=6, y=3 en viewBox 24x24) está a ~4.5px y ~2.25px del origen.
        setCursorPos({
          left: `${Math.round(centerX - 4.5)}px`,
          top: `${Math.round(centerY - 2.25)}px`,
        })
        return
      }
    }
    setCursorPos({ left: cursorScene.cursorX, top: cursorScene.cursorY })
  }, [
    cursorScene.id,
    cursorScene.targetTool,
    cursorScene.cursorX,
    cursorScene.cursorY,
    scene.device,
    scene.showColorPopover,
    scene.a11yTab,
  ])

  useEffect(() => {
    if (!isAnimating) return
    const nextIndex = (sceneIndex + 1) % PREVIEW_SCENES.length
    const nextScene = PREVIEW_SCENES[nextIndex] ?? PREVIEW_SCENES[0]
    let clickTimer: number | null = null
    let glideTimer: number | null = null

    // Si la siguiente escena es en MacBook con un botón objetivo, desliza primero el cursor hasta el botón exacto
    // y dispara el clic + cambio de tema/color justo cuando la punta llega al objetivo.
    if (scene.device === 'mac' && nextScene.device === 'mac' && nextScene.targetTool) {
      const glideDelay = Math.max(200, scene.durationMs - CURSOR_GLIDE_LEAD_MS)
      glideTimer = window.setTimeout(() => {
        setCursorSceneIndex(nextIndex)
      }, glideDelay)
    }

    const id = window.setTimeout(() => {
      setCursorSceneIndex(nextIndex)
      setSceneIndex(nextIndex)
      if (nextScene.device === 'mac' && nextScene.targetTool) {
        setClicking(true)
        clickTimer = window.setTimeout(() => setClicking(false), 320)
        if (
          nextScene.targetTool === 'dark' ||
          nextScene.targetTool === 'color-emerald' ||
          nextScene.targetTool === 'color-violet'
        ) {
          setThemeWave({
            id: Date.now() + nextIndex,
            x: cursorPosRef.current.left,
            y: cursorPosRef.current.top,
            color:
              nextScene.targetTool === 'dark'
                ? nextScene.dark
                  ? '#141416'
                  : '#ffffff'
                : nextScene.accent,
          })
        }
      }
    }, scene.durationMs)

    return () => {
      window.clearTimeout(id)
      if (glideTimer !== null) window.clearTimeout(glideTimer)
      if (clickTimer !== null) window.clearTimeout(clickTimer)
    }
  }, [isAnimating, sceneIndex, scene.durationMs, scene.device])

  useEffect(() => {
    const loginRoot = stageRef.current?.closest<HTMLElement>('.login-screen')
    if (!loginRoot) return
    if (!isAnimating) {
      delete loginRoot.dataset.loginDark
      loginRoot.style.removeProperty('--brand')
      return
    }
    loginRoot.dataset.loginDark = scene.dark ? 'true' : 'false'
    loginRoot.style.setProperty('--brand', scene.accent)
    return () => {
      delete loginRoot.dataset.loginDark
      loginRoot.style.removeProperty('--brand')
    }
  }, [isAnimating, scene.dark, scene.accent])

  const isQrMorph = scene.device !== 'mac'
  const qrMorphMode: 'mobile' | 'tablet' | 'desktop' =
    scene.device === 'iphone-qr' ? 'mobile' : scene.device === 'tablet-qr' ? 'tablet' : 'desktop'
  const qrStepRank = qrMorphMode === 'mobile' ? 0 : qrMorphMode === 'tablet' ? 1 : 2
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
          <div className="mac-stage__frame mac-apple-reveal mac-apple-reveal--2">
            {isQrMorph ? (
              <div className="device-qr-showcase" data-qr-device={qrMorphMode}>
                <div className={`morph-device morph-device--${qrMorphMode}`}>
                  <div className="morph-device__body">
                    <div className="morph-device__notch" />
                    <div className="morph-device__screen">
                      <img src="/assets/app-qr.svg" alt="" className="device-qr-img" width={136} height={136} />
                      <div className="morph-device__home-bar" aria-hidden="true" />
                    </div>
                  </div>
                  <div className="morph-device__mac-base">
                    <div className="morph-device__mac-lip" />
                  </div>
                </div>
                <div className="qr-device-steps" role="tablist" aria-label="Dispositivos disponibles">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={qrMorphMode === 'mobile'}
                    className={`qr-device-step${qrMorphMode === 'mobile' ? ' qr-device-step--active' : ''}`}
                    onClick={() => setSceneIndex(QR_SCENE_INDICES.mobile)}
                  >
                    Móvil
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={qrMorphMode === 'tablet'}
                    className={`qr-device-step${qrMorphMode === 'tablet' ? ' qr-device-step--active' : ''}`}
                    onClick={() => setSceneIndex(QR_SCENE_INDICES.tablet)}
                  >
                    Tablet
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={qrMorphMode === 'desktop'}
                    className={`qr-device-step${qrMorphMode === 'desktop' ? ' qr-device-step--active' : ''}`}
                    onClick={() => setSceneIndex(QR_SCENE_INDICES.desktop)}
                  >
                    Escritorio
                  </button>
                </div>
                <div className="qr-scan-segments" aria-hidden="true">
                  {(['mobile', 'tablet', 'desktop'] as const).map((step, idx) => (
                    <div key={step} className="qr-scan-segment">
                      <div
                        key={idx === qrStepRank ? `${step}-${sceneIndex}` : step}
                        className={`qr-scan-segment__fill${
                          idx < qrStepRank
                            ? ' qr-scan-segment__fill--done'
                            : idx === qrStepRank
                              ? ' qr-scan-segment__fill--active'
                              : ''
                        }`}
                        style={{ animationDuration: `${scene.durationMs}ms` }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mac-mockup" aria-hidden="true">
                <div className="mac-mockup__lid">
                  <div className="mac-mockup__camera" />
                  <div
                    ref={screenRef}
                    className={`mac-screen login-preview${scene.dark ? ' mac-screen--dark' : ''}${
                      scene.a11yTab === 'vision-daltonism' ? ' mac-screen--daltonism' : ''
                    }${scene.guideStep === 'kpis' ? ' mac-screen--guide-kpis' : ''}${
                      scene.guideStep === 'chart' ? ' mac-screen--guide-chart' : ''
                    }`}
                  >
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
                      <div className="mac-erp__topbar">
                        <div className="mac-erp__tabs">
                          <span className="mac-erp__tab mac-erp__tab--active">Analítica</span>
                          <span className="mac-erp__tab">Indicadores</span>
                          <span className="mac-erp__tab">Operaciones</span>
                        </div>
                        <div className="mac-erp__mini-tools">
                          <span className="mac-mini-color-wrap">
                            <span
                              ref={guideBtnRef}
                              className={`mac-mini-pill mac-mini-pill--guide${scene.guideStep !== 'none' ? ' mac-mini-pill--on' : ''}`}
                            />
                          </span>
                          <span
                            ref={darkBtnRef}
                            className={`mac-mini-switch${scene.dark ? ' mac-mini-switch--on' : ''}`}
                          >
                            <i />
                          </span>
                          <span className="mac-mini-color-wrap">
                            <span ref={colorBtnRef} className="mac-mini-swatch" style={{ background: scene.accent }} />
                            <div
                              className={`mac-mini-color-popover${scene.showColorPopover ? ' mac-mini-color-popover--open' : ''}`}
                              aria-hidden="true"
                            >
                              {MINI_PALETTE.map((swatch) => (
                                <span
                                  key={swatch.id}
                                  ref={
                                    swatch.id === 'emerald'
                                      ? emeraldDotRef
                                      : swatch.id === 'violet'
                                        ? violetDotRef
                                        : undefined
                                  }
                                  className={`mac-mini-color-dot${scene.accent.toLowerCase() === swatch.hex.toLowerCase() ? ' mac-mini-color-dot--active' : ''}`}
                                  style={{ background: swatch.hex }}
                                />
                              ))}
                            </div>
                          </span>
                          <span className="mac-mini-color-wrap">
                            <span
                              ref={a11yBtnRef}
                              className={`mac-mini-a11y${scene.a11yTab !== 'none' ? ' mac-mini-a11y--on' : ''}`}
                            />
                            <div
                              className={`mac-mini-a11y-popover${scene.a11yTab !== 'none' ? ' mac-mini-a11y-popover--open' : ''}`}
                              aria-hidden="true"
                            >
                              <div className="mac-mini-a11y-tabs">
                                <span
                                  className={`mac-mini-a11y-tab${scene.a11yTab !== 'voice' ? ' mac-mini-a11y-tab--active' : ''}`}
                                >
                                  Visión
                                </span>
                                <span
                                  ref={a11yVoiceTabRef}
                                  className={`mac-mini-a11y-tab${scene.a11yTab === 'voice' ? ' mac-mini-a11y-tab--active' : ''}`}
                                >
                                  Voz
                                </span>
                              </div>
                              {scene.a11yTab === 'voice' ? (
                                <div className="mac-mini-a11y-voice-box">
                                  <div className="mac-mini-a11y-row">
                                    <span className="mac-mini-voice-eq">
                                      <i />
                                      <i />
                                      <i />
                                    </span>
                                    <strong>Lectura por voz</strong>
                                    <span className="mac-mini-a11y-on">ON</span>
                                  </div>
                                  <p className="mac-mini-a11y-caption">“Ingresos mes: $148,250”</p>
                                </div>
                              ) : (
                                <div className="mac-mini-a11y-vision-box">
                                  <span className="mac-mini-a11y-sub">Daltonismo</span>
                                  <div className="mac-mini-a11y-pills">
                                    <span
                                      className={`mac-mini-a11y-pill${scene.a11yTab === 'vision-open' ? ' mac-mini-a11y-pill--active' : ''}`}
                                    >
                                      Normal
                                    </span>
                                    <span
                                      ref={a11yRgPillRef}
                                      className={`mac-mini-a11y-pill${scene.a11yTab === 'vision-daltonism' ? ' mac-mini-a11y-pill--active' : ''}`}
                                    >
                                      Rojo-Verde
                                    </span>
                                    <span className="mac-mini-a11y-pill">Azul-Am.</span>
                                  </div>
                                  <div className="mac-mini-a11y-row">
                                    <span>Alto contraste</span>
                                    <span
                                      className={`mac-mini-a11y-on${scene.a11yTab === 'vision-daltonism' ? '' : ' mac-mini-a11y-on--off'}`}
                                    >
                                      {scene.a11yTab === 'vision-daltonism' ? 'ON' : 'OFF'}
                                    </span>
                                  </div>
                                </div>
                              )}
                            </div>
                          </span>
                        </div>
                      </div>

                      <div className={`mac-erp__kpis${scene.guideStep === 'kpis' ? ' mac-erp__kpis--spotlight' : ''}`}>
                        <div className={`mac-erp__kpi${scene.a11yTab === 'voice' ? ' mac-erp__kpi--voice-read' : ''}`}>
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

                      <div className="mac-erp__charts">
                        <div
                          className={`mac-erp__chart-box mac-erp__chart-box--wide${
                            scene.guideStep === 'chart' ? ' mac-erp__chart-box--spotlight' : ''
                          }`}
                        >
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
                                      opacity: 0.42 + idx * 0.11,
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
                    </div>

                    {/* Modal miniatura de Guía seccionando KPIs y luego Flujo de ventas */}
                    {scene.guideStep !== 'none' ? (
                      <div
                        key={scene.guideStep}
                        className={`mac-mini-guide-card${
                          scene.guideStep === 'chart' ? ' mac-mini-guide-card--top-right' : ''
                        }`}
                        aria-hidden="true"
                      >
                        <div className="mac-mini-guide-card__head">
                          <span className="mac-mini-guide-card__tag">
                            {scene.guideStep === 'kpis' ? 'Guía 1/2 · Concepto' : 'Guía 2/2 · Cómo usarlo'}
                          </span>
                          <span className="mac-mini-guide-card__voice">
                            <span className="mac-mini-voice-eq">
                              <i />
                              <i />
                              <i />
                            </span>
                            Voz
                          </span>
                        </div>
                        <strong>
                          {scene.guideStep === 'kpis' ? 'Indicadores clave del mes' : 'Flujo de ventas mensual'}
                        </strong>
                        <p>
                          {scene.guideStep === 'kpis'
                            ? 'Resume ingresos, clientes activos y salud de cartera en un vistazo.'
                            : 'Detecta tendencias y compara el crecimiento mes a mes al instante.'}
                        </p>
                        <div className="mac-mini-guide-card__dots">
                          <span className={scene.guideStep === 'kpis' ? 'is-active' : ''} />
                          <span className={scene.guideStep === 'chart' ? 'is-active' : ''} />
                        </div>
                      </div>
                    ) : null}

                    {/* Onda circular al activar dark mode o cambiar color */}
                    {isAnimating && themeWave ? (
                      <span
                        key={themeWave.id}
                        className="mac-theme-wave"
                        style={
                          {
                            left: themeWave.x,
                            top: themeWave.y,
                            '--wave-color': themeWave.color,
                          } as CSSProperties
                        }
                        aria-hidden="true"
                      />
                    ) : null}

                    {/* Puntero clásico estilo Apple macOS (oculto si el Tour tomó el control o la autoexplicación está desactivada) */}
                    {isAnimating ? (
                      <div
                        className={`mac-cursor${clicking ? ' mac-cursor--click' : ''}`}
                        style={{ left: cursorPos.left, top: cursorPos.top }}
                      >
                        <svg viewBox="0 0 24 24" fill="none">
                          <path
                            d="M6 3v15.5l3.6-3.4 2.4 5.2 2.2-1-2.4-5.2 4.7-.1L6 3Z"
                            fill="#000000"
                            stroke="#ffffff"
                            strokeWidth="1.5"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span className="mac-cursor__pulse" />
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="mac-mockup__base">
                  <div className="mac-mockup__lip" />
                </div>
              </div>
            )}
          </div>

          <p className="mac-stage__caption mac-apple-reveal mac-apple-reveal--3" aria-hidden="true">
            Controla ventas, inventario, clientes y contabilidad desde una sola plataforma empresarial.
          </p>
        </div>

        <div className="mac-stage__side mac-apple-reveal mac-apple-reveal--3">
          <div className="mac-thought" aria-hidden="true">
            <span className="mac-thought__bubble" key={isQrMorph ? 'qr-unified' : scene.id}>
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
            aria-hidden="true"
            className="mac-exec-3d"
            loading="eager"
            decoding="async"
          />

          <button
            type="button"
            role="switch"
            aria-checked={autoExplain}
            aria-label="Autoayuda"
            className={`login-autoexplain-toggle${autoExplain ? ' login-autoexplain-toggle--on' : ''}`}
            onClick={handleToggleAutoExplain}
          >
            <span className="login-autoexplain-toggle__track" aria-hidden="true">
              <span className="login-autoexplain-toggle__thumb" />
            </span>
            <span className="login-autoexplain-toggle__label">Autoayuda</span>
          </button>
        </div>
      </div>
    </div>
  )
}
