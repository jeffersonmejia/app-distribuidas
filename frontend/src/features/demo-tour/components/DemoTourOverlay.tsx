// SOLID: SRP — ORQUESTA EL TOUR AUTOMÁTICO CON ENFOQUE EJECUTIVO/TÉCNICO, FOCO INTERNO Y PUNTERO ROJO.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from '../../../app/router'
import { clearAuthSession, notifySessionChanged } from '../../../lib/sessionStore'
import { DEMO_TOUR_STEPS } from '../data/tourSteps'
import {
  isTourFeatureAvailable,
  performLocalTourLogin,
  readTourTogglePreference,
  saveTourTogglePreference,
} from '../services/tourAuth'
import type { TourDurationMinutes, TourStep } from '../types/tour'
import { TechMiniIcon, TourStepIcon } from './TourIcons'
import './DemoTourOverlay.css'

interface RectBox {
  top: number
  left: number
  width: number
  height: number
}

interface CursorPos {
  x: number
  y: number
  clicking: boolean
  visible: boolean
}

const TOTAL_WEIGHT = DEMO_TOUR_STEPS.reduce((sum, s) => sum + s.weight, 0)
const POPOVER_WIDTH = 390
const POPOVER_HEIGHT = 275

function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const m = Math.floor(safe / 60)
  const s = safe % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function setNativeInputValue(input: HTMLInputElement, value: string): void {
  const descriptor = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')
  descriptor?.set?.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

function findElementBySelectors(selectorList?: string): HTMLElement | null {
  if (!selectorList) return null
  const parts = selectorList.split(',').map((s) => s.trim()).filter(Boolean)
  for (const sel of parts) {
    const el = document.querySelector<HTMLElement>(sel)
    if (el) {
      const rect = el.getBoundingClientRect()
      if (rect.width > 12 && rect.height > 12) {
        return el
      }
    }
  }
  return null
}

function clampHighlightRect(raw: DOMRect): RectBox {
  const top = Math.max(8, raw.top - 6)
  const left = Math.max(8, raw.left - 6)
  const maxWidth = Math.max(120, window.innerWidth - left - 16)
  const maxHeight = Math.max(70, Math.min(raw.height + 12, window.innerHeight - top - 20))
  return {
    top,
    left,
    width: Math.min(raw.width + 12, maxWidth),
    height: maxHeight,
  }
}

function computePopoverPosition(spot: RectBox | null): { top: number; left: number } {
  const vw = window.innerWidth
  const vh = window.innerHeight
  if (!spot) {
    return {
      top: Math.max(24, Math.min(120, vh - POPOVER_HEIGHT - 24)),
      left: Math.max(16, (vw - POPOVER_WIDTH) / 2),
    }
  }

  const rightSpace = vw - (spot.left + spot.width) - 20
  if (rightSpace >= POPOVER_WIDTH) {
    return {
      left: spot.left + spot.width + 16,
      top: Math.max(20, Math.min(spot.top + 12, vh - POPOVER_HEIGHT - 20)),
    }
  }

  if (spot.left - 20 >= POPOVER_WIDTH) {
    return {
      left: spot.left - POPOVER_WIDTH - 16,
      top: Math.max(20, Math.min(spot.top + 24, vh - POPOVER_HEIGHT - 20)),
    }
  }

  const bottomSpace = vh - (spot.top + spot.height) - 20
  if (bottomSpace >= POPOVER_HEIGHT) {
    return {
      left: Math.max(16, Math.min(spot.left, vw - POPOVER_WIDTH - 16)),
      top: spot.top + spot.height + 14,
    }
  }

  return {
    left: Math.max(16, Math.min(vw - POPOVER_WIDTH - 20, spot.left + spot.width - POPOVER_WIDTH)),
    top: Math.max(20, Math.min(spot.top + 16, vh - POPOVER_HEIGHT - 20)),
  }
}

export function DemoTourOverlay() {
  const available = isTourFeatureAvailable()
  const { navigate, pathname } = useRouter()

  const [tourEnabled, setTourEnabled] = useState<boolean>(() => readTourTogglePreference())
  const [showExecutive, setShowExecutive] = useState<boolean>(true)
  const [showTechnical, setShowTechnical] = useState<boolean>(true)
  const [isRunning, setIsRunning] = useState<boolean>(false)
  const [isPaused, setIsPaused] = useState<boolean>(false)
  const [stepIndex, setStepIndex] = useState<number>(0)
  const [durationMinutes, setDurationMinutes] = useState<TourDurationMinutes>(10)
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0)
  const [spotlight, setSpotlight] = useState<RectBox | null>(null)
  const [innerSpot, setInnerSpot] = useState<RectBox | null>(null)
  const [cursor, setCursor] = useState<CursorPos>({ x: 180, y: 180, clicking: false, visible: false })
  const [restartNonce, setRestartNonce] = useState<number>(0)

  const runTokenRef = useRef<number>(0)
  const zoomedElRef = useRef<HTMLElement | null>(null)
  const navigateRef = useRef(navigate)
  const pathnameRef = useRef(pathname)
  useEffect(() => {
    navigateRef.current = navigate
    pathnameRef.current = pathname
  }, [navigate, pathname])

  const currentStep: TourStep = DEMO_TOUR_STEPS[stepIndex] ?? DEMO_TOUR_STEPS[0]
  const totalDurationSeconds = durationMinutes * 60
  const stepDurationMs = useMemo(() => {
    const share = currentStep.weight / TOTAL_WEIGHT
    return Math.max(4500, Math.round(totalDurationSeconds * share * 1000))
  }, [currentStep.weight, totalDurationSeconds])

  const clearZoom = useCallback(() => {
    if (zoomedElRef.current) {
      zoomedElRef.current.classList.remove('demo-tour-zoomed')
      zoomedElRef.current = null
    }
  }, [])

  const applyZoomTo = useCallback((el: HTMLElement | null) => {
    clearZoom()
    if (!el) return
    const tag = el.tagName.toLowerCase()
    if (tag === 'main' || tag === 'header' || tag === 'aside' || el.classList.contains('app-topbar__subnav')) {
      return
    }
    el.classList.add('demo-tour-zoomed')
    zoomedElRef.current = el
  }, [clearZoom])

  const measureTargets = useCallback(() => {
    if (!isRunning) {
      clearZoom()
      setSpotlight(null)
      setInnerSpot(null)
      return
    }
    const outer = findElementBySelectors(currentStep.targetSelector)
    const outerBox = outer ? clampHighlightRect(outer.getBoundingClientRect()) : null
    setSpotlight(outerBox)

    const inner = findElementBySelectors(currentStep.innerSelector)
    if (inner && outer && inner !== outer) {
      setInnerSpot(clampHighlightRect(inner.getBoundingClientRect()))
      applyZoomTo(inner)
    } else {
      setInnerSpot(null)
      applyZoomTo(outer)
    }
  }, [applyZoomTo, clearZoom, currentStep.innerSelector, currentStep.targetSelector, isRunning])

  const restartFromCleanLogout = useCallback(() => {
    runTokenRef.current += 1
    clearAuthSession()
    notifySessionChanged()
    navigateRef.current('/login', { replace: true })
    setStepIndex(0)
    setElapsedSeconds(0)
    setIsPaused(false)
    setSpotlight(null)
    setInnerSpot(null)
    setRestartNonce((n) => n + 1)
  }, [])

  const handleToggleMode = () => {
    const next = !tourEnabled
    setTourEnabled(next)
    saveTourTogglePreference(next)
    if (!next) {
      runTokenRef.current += 1
      setIsRunning(false)
      setIsPaused(false)
      setCursor((c) => ({ ...c, visible: false }))
    }
  }

  const handleToggleExecutive = () => {
    setShowExecutive((prev) => (prev && !showTechnical ? prev : !prev))
  }

  const handleToggleTechnical = () => {
    setShowTechnical((prev) => (prev && !showExecutive ? prev : !prev))
  }

  const handleStartTour = () => {
    setTourEnabled(true)
    saveTourTogglePreference(true)
    restartFromCleanLogout()
    setIsRunning(true)
  }

  const handleDurationChange = (nextMinutes: TourDurationMinutes) => {
    setDurationMinutes(nextMinutes)
    if (isRunning) {
      restartFromCleanLogout()
    }
  }

  const handleStopTour = () => {
    runTokenRef.current += 1
    clearZoom()
    setIsRunning(false)
    setIsPaused(false)
    setSpotlight(null)
    setInnerSpot(null)
    setCursor((c) => ({ ...c, visible: false }))
  }

  useEffect(() => () => clearZoom(), [clearZoom])

  // Temporizador global en segundos
  useEffect(() => {
    if (!isRunning || isPaused) return
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => Math.min(totalDurationSeconds, prev + 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [isRunning, isPaused, totalDurationSeconds])

  // Recalcular spotlight en resize/scroll/ruta
  useEffect(() => {
    if (!isRunning) return
    const id = window.setTimeout(measureTargets, 260)
    window.addEventListener('resize', measureTargets)
    window.addEventListener('scroll', measureTargets, true)
    return () => {
      window.clearTimeout(id)
      window.removeEventListener('resize', measureTargets)
      window.removeEventListener('scroll', measureTargets, true)
    }
  }, [isRunning, pathname, stepIndex, measureTargets])

  // Ejecución animada de cada etapa (se dispara EXACTAMENTE UNA VEZ por paso/reinicio)
  useEffect(() => {
    if (!isRunning) return
    const step = DEMO_TOUR_STEPS[stepIndex] ?? DEMO_TOUR_STEPS[0]
    const token = ++runTokenRef.current
    const isActive = () => runTokenRef.current === token

    const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))

    const moveAndClick = async (el: HTMLElement | null) => {
      if (!el || !isActive()) return
      const rect = el.getBoundingClientRect()
      setCursor({
        x: Math.round(rect.left + rect.width / 2),
        y: Math.round(rect.top + rect.height / 2),
        clicking: false,
        visible: true,
      })
      await sleep(620)
      if (!isActive()) return
      setCursor((prev) => ({ ...prev, clicking: true }))
      await sleep(220)
      if (!isActive()) return
      setCursor((prev) => ({ ...prev, clicking: false }))
    }

    const syncBoxes = () => {
      const outer = findElementBySelectors(step.targetSelector)
      setSpotlight(outer ? clampHighlightRect(outer.getBoundingClientRect()) : null)
      const inner = findElementBySelectors(step.innerSelector)
      setInnerSpot(inner && outer && inner !== outer ? clampHighlightRect(inner.getBoundingClientRect()) : null)
    }

    async function executeStep() {
      if (step.navSelector) {
        const navEl = document.querySelector<HTMLElement>(step.navSelector)
        if (navEl) {
          await moveAndClick(navEl)
          if (!isActive()) return
        }
      }

      if (
        step.action === 'login-admin' ||
        step.action === 'login-vendedor' ||
        step.action === 'login-contador'
      ) {
        const email = step.demoEmail ?? 'jefferson@admin.com'
        const kind = step.action === 'login-admin' ? 'admin' : 'role'

        if (pathnameRef.current !== '/login') {
          clearAuthSession()
          notifySessionChanged()
          navigateRef.current('/login', { replace: true })
          await sleep(450)
          if (!isActive()) return
        }
        syncBoxes()
        await sleep(1400)
        if (!isActive()) return

        const emailInput = document.querySelector<HTMLInputElement>('#email')
        const passInput = document.querySelector<HTMLInputElement>('#password')
        const submitBtn = document.querySelector<HTMLElement>('.login-form button[type="submit"]')

        if (emailInput) {
          await moveAndClick(emailInput)
          if (!isActive()) return
          emailInput.focus()
          setNativeInputValue(emailInput, '')
          for (let i = 1; i <= email.length; i += 1) {
            if (!isActive()) return
            setNativeInputValue(emailInput, email.slice(0, i))
            await sleep(70)
          }
        }

        if (passInput) {
          await moveAndClick(passInput)
          if (!isActive()) return
          passInput.focus()
          setNativeInputValue(passInput, '')
          for (let i = 1; i <= 14; i += 1) {
            if (!isActive()) return
            setNativeInputValue(passInput, '*'.repeat(i))
            await sleep(55)
          }
        }

        await sleep(900)
        if (!isActive()) return

        if (submitBtn) {
          await moveAndClick(submitBtn)
          if (!isActive()) return
        }

        const ok = await performLocalTourLogin(email, kind)
        if (!isActive()) return
        if (ok) {
          await sleep(800)
          if (!isActive()) return
          navigateRef.current(step.route === '/login' ? '/' : step.route, { replace: true })
        }
      } else if (pathnameRef.current !== step.route) {
        navigateRef.current(step.route)
      }

      if (step.clickSelector) {
        await sleep(340)
        if (!isActive()) return
        const innerEl = document.querySelector<HTMLElement>(step.clickSelector)
        if (innerEl) {
          await moveAndClick(innerEl)
          if (!isActive()) return
          innerEl.click()
        }
      }

      await sleep(360)
      if (!isActive()) return
      syncBoxes()

      const focusEl = findElementBySelectors(step.innerSelector) ?? findElementBySelectors(step.targetSelector)
      if (focusEl) {
        const r = focusEl.getBoundingClientRect()
        setCursor({
          x: Math.round(Math.min(window.innerWidth - 40, r.left + Math.min(r.width * 0.45, 160))),
          y: Math.round(Math.min(window.innerHeight - 60, r.top + Math.min(r.height * 0.35, 70))),
          clicking: false,
          visible: true,
        })
      }
    }

    void executeStep()
  }, [isRunning, stepIndex, restartNonce])

  // Avance automático según duración configurada
  useEffect(() => {
    if (!isRunning || isPaused) return
    const timer = window.setTimeout(() => {
      if (stepIndex < DEMO_TOUR_STEPS.length - 1) {
        setStepIndex((i) => i + 1)
      } else {
        setIsPaused(true)
      }
    }, stepDurationMs)
    return () => window.clearTimeout(timer)
  }, [isRunning, isPaused, stepIndex, stepDurationMs])

  if (!available) {
    return null
  }

  const popoverPos = computePopoverPosition(innerSpot ?? spotlight)
  const progressPct = Math.round(((stepIndex + 1) / DEMO_TOUR_STEPS.length) * 100)

  return (
    <>
      {/* Isla Dinámica (Dynamic Island): cápsula compacta que se expande suavemente al hacer hover */}
      {!isRunning ? (
        <div className="demo-tour-island" role="region" aria-label="Control de modo tour">
          <button
            type="button"
            className={`demo-tour-toggle${tourEnabled ? ' demo-tour-toggle--on' : ''}`}
            onClick={handleToggleMode}
            title="Activar o desactivar modo presentación"
          >
            <span className="demo-tour-toggle__dot" aria-hidden="true" />
            <span>Tour {tourEnabled ? 'ON' : 'OFF'}</span>
          </button>

          {tourEnabled ? (
            <div className="demo-tour-island__drawer">
              <div className="demo-tour-switches" role="group" aria-label="Temas del tour">
                <button
                  type="button"
                  role="switch"
                  aria-checked={showExecutive}
                  className={`demo-tour-ios${showExecutive ? ' demo-tour-ios--on' : ''}`}
                  onClick={handleToggleExecutive}
                >
                  <span className="demo-tour-ios__label">Ejecutivo</span>
                  <span className="demo-tour-ios__track" aria-hidden="true">
                    <span className="demo-tour-ios__thumb" />
                  </span>
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showTechnical}
                  className={`demo-tour-ios${showTechnical ? ' demo-tour-ios--on' : ''}`}
                  onClick={handleToggleTechnical}
                >
                  <span className="demo-tour-ios__label">Técnico</span>
                  <span className="demo-tour-ios__track" aria-hidden="true">
                    <span className="demo-tour-ios__thumb" />
                  </span>
                </button>
              </div>

              <select
                aria-label="Duración inicial del tour"
                className="demo-tour-launcher__select"
                value={durationMinutes}
                onChange={(e) => handleDurationChange(Number(e.target.value) as TourDurationMinutes)}
              >
                <option value={3}>3 min</option>
                <option value={5}>5 min</option>
                <option value={10}>10 min</option>
                <option value={15}>15 min</option>
              </select>

              <button type="button" className="demo-tour-start-btn" onClick={handleStartTour}>
                <span className="demo-tour-start-btn__icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M8 5.5v13l11-6.5-11-6.5Z" />
                  </svg>
                </span>
                <span>Iniciar tour</span>
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Spotlight exterior */}
      {isRunning && spotlight ? (
        <div
          className="demo-tour-spotlight"
          style={{
            top: `${spotlight.top}px`,
            left: `${spotlight.left}px`,
            width: `${spotlight.width}px`,
            height: `${spotlight.height}px`,
          }}
          aria-hidden="true"
        />
      ) : null}

      {/* Cuadro interno secundario para señalar la parte específica dentro de áreas grandes */}
      {isRunning && innerSpot ? (
        <div
          className="demo-tour-inner-spot"
          style={{
            top: `${innerSpot.top}px`,
            left: `${innerSpot.left}px`,
            width: `${innerSpot.width}px`,
            height: `${innerSpot.height}px`,
          }}
          aria-hidden="true"
        >
          {currentStep.innerLabel ? (
            <span className="demo-tour-inner-spot__tag">{currentStep.innerLabel}</span>
          ) : null}
        </div>
      ) : null}

      {/* Modal explicativo compacto con contenido Ejecutivo y Técnico */}
      {isRunning ? (
        <aside
          className="demo-tour-popover"
          style={{ top: `${popoverPos.top}px`, left: `${popoverPos.left}px` }}
          role="dialog"
          aria-label={currentStep.title}
        >
          <div className="demo-tour-popover__head">
            <span className="demo-tour-popover__icon">
              <TourStepIcon name={currentStep.icon} />
            </span>
            <h3 className="demo-tour-popover__title">{currentStep.title}</h3>
          </div>

          {showExecutive ? <p className="demo-tour-popover__summary">{currentStep.summary}</p> : null}

          {showTechnical ? (
            <div className="demo-tour-tech">
              <div className="demo-tour-tech__chips">
                {currentStep.techStack.map((tech) => (
                  <span key={`${tech.name}-${tech.version}`} className="demo-tour-tech__chip">
                    <span className="demo-tour-tech__icon">
                      <TechMiniIcon icon={tech.icon} />
                    </span>
                    <span>
                      {tech.name} <strong>{tech.version}</strong>
                    </span>
                  </span>
                ))}
              </div>
              <p className="demo-tour-tech__justification">{currentStep.techJustification}</p>
            </div>
          ) : null}

          <div className="demo-tour-popover__progress">
            <div className="demo-tour-popover__progress-bar" style={{ width: `${progressPct}%` }} />
          </div>

          <footer className="demo-tour-popover__footer">
            <div className="demo-tour-popover__meta">
              <span className="demo-tour-popover__stage">
                Etapa {stepIndex + 1}/{DEMO_TOUR_STEPS.length}
              </span>
              <span className="demo-tour-popover__timer">
                {formatTime(elapsedSeconds)} / {formatTime(totalDurationSeconds)}
              </span>
            </div>

            <div className="demo-tour-popover__controls">
              <select
                aria-label="Duración del tour"
                className="demo-tour-popover__select"
                value={durationMinutes}
                onChange={(e) => handleDurationChange(Number(e.target.value) as TourDurationMinutes)}
              >
                <option value={3}>3m</option>
                <option value={5}>5m</option>
                <option value={10}>10m</option>
                <option value={15}>15m</option>
              </select>
              <button
                type="button"
                className="demo-tour-ctrl"
                aria-label="Anterior"
                title="Anterior"
                disabled={stepIndex === 0}
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              >
                ‹
              </button>
              <button
                type="button"
                className="demo-tour-ctrl demo-tour-ctrl--primary"
                aria-label={isPaused ? 'Reanudar' : 'Pausar'}
                title={isPaused ? 'Reanudar' : 'Pausar'}
                onClick={() => setIsPaused((p) => !p)}
              >
                {isPaused ? '▶' : '❚❚'}
              </button>
              <button
                type="button"
                className="demo-tour-ctrl"
                aria-label="Siguiente"
                title="Siguiente"
                disabled={stepIndex >= DEMO_TOUR_STEPS.length - 1}
                onClick={() => setStepIndex((i) => Math.min(DEMO_TOUR_STEPS.length - 1, i + 1))}
              >
                ›
              </button>
              <button
                type="button"
                className="demo-tour-ctrl demo-tour-ctrl--close"
                aria-label="Salir"
                title="Salir"
                onClick={handleStopTour}
              >
                ✕
              </button>
            </div>
          </footer>
        </aside>
      ) : null}

      {/* Puntero láser rojo animado */}
      {isRunning && cursor.visible ? (
        <div
          className={`demo-tour-cursor${cursor.clicking ? ' demo-tour-cursor--clicking' : ''}`}
          style={{ transform: `translate3d(${cursor.x}px, ${cursor.y}px, 0)` }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none">
            <path
              d="M4 3l7.4 17.8 2.6-6.3 6.3-2.6L4 3Z"
              fill="#ef4444"
              stroke="#ffffff"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
          </svg>
          <span className="demo-tour-cursor__ripple" />
        </div>
      ) : null}
    </>
  )
}
