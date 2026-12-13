// SOLID: SRP — ORQUESTA EL TOUR AUTOMÁTICO CON TIPEO EN EL FORMULARIO REAL DE LOGIN, CURSOR Y MODAL COMPACTO.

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
import { TourStepIcon } from './TourIcons'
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
const POPOVER_WIDTH = 360
const POPOVER_HEIGHT = 205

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

function findElementBySelectors(selectorList: string): HTMLElement | null {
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
  const maxHeight = Math.max(80, Math.min(raw.height + 12, window.innerHeight - top - 20))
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

  // Si hay espacio a la derecha (ej. sidebar), colocar justo a la derecha
  const rightSpace = vw - (spot.left + spot.width) - 20
  if (rightSpace >= POPOVER_WIDTH) {
    return {
      left: spot.left + spot.width + 16,
      top: Math.max(20, Math.min(spot.top + 12, vh - POPOVER_HEIGHT - 20)),
    }
  }

  // Si hay espacio a la izquierda (ej. .login-form-card a la derecha), colocar justo a la izquierda
  if (spot.left - 20 >= POPOVER_WIDTH) {
    return {
      left: spot.left - POPOVER_WIDTH - 16,
      top: Math.max(20, Math.min(spot.top + 28, vh - POPOVER_HEIGHT - 20)),
    }
  }

  // Si hay espacio debajo, colocar justo debajo
  const bottomSpace = vh - (spot.top + spot.height) - 20
  if (bottomSpace >= POPOVER_HEIGHT) {
    return {
      left: Math.max(16, Math.min(spot.left, vw - POPOVER_WIDTH - 16)),
      top: spot.top + spot.height + 14,
    }
  }

  // Esquina superior derecha del área resaltada
  return {
    left: Math.max(16, Math.min(vw - POPOVER_WIDTH - 20, spot.left + spot.width - POPOVER_WIDTH)),
    top: Math.max(20, Math.min(spot.top + 16, vh - POPOVER_HEIGHT - 20)),
  }
}

export function DemoTourOverlay() {
  const available = isTourFeatureAvailable()
  const { navigate, pathname } = useRouter()

  const [tourEnabled, setTourEnabled] = useState<boolean>(() => readTourTogglePreference())
  const [isRunning, setIsRunning] = useState<boolean>(false)
  const [isPaused, setIsPaused] = useState<boolean>(false)
  const [stepIndex, setStepIndex] = useState<number>(0)
  const [durationMinutes, setDurationMinutes] = useState<TourDurationMinutes>(10)
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0)
  const [spotlight, setSpotlight] = useState<RectBox | null>(null)
  const [cursor, setCursor] = useState<CursorPos>({ x: 180, y: 180, clicking: false, visible: false })

  const [restartNonce, setRestartNonce] = useState<number>(0)
  const runTokenRef = useRef<number>(0)
  const currentStep: TourStep = DEMO_TOUR_STEPS[stepIndex] ?? DEMO_TOUR_STEPS[0]

  const totalDurationSeconds = durationMinutes * 60
  const stepDurationMs = useMemo(() => {
    const share = currentStep.weight / TOTAL_WEIGHT
    return Math.max(4500, Math.round(totalDurationSeconds * share * 1000))
  }, [currentStep.weight, totalDurationSeconds])

  const measureTarget = useCallback(() => {
    if (!isRunning) {
      setSpotlight(null)
      return
    }
    const target = findElementBySelectors(currentStep.targetSelector)
    if (!target) {
      setSpotlight(null)
      return
    }
    setSpotlight(clampHighlightRect(target.getBoundingClientRect()))
  }, [currentStep.targetSelector, isRunning])

  const handleToggleMode = () => {
    const next = !tourEnabled
    setTourEnabled(next)
    saveTourTogglePreference(next)
    if (!next) {
      setIsRunning(false)
      setIsPaused(false)
      setCursor((c) => ({ ...c, visible: false }))
    }
  }

  const restartFromCleanLogout = useCallback(() => {
    runTokenRef.current += 1
    clearAuthSession()
    notifySessionChanged()
    navigate('/login', { replace: true })
    setStepIndex(0)
    setElapsedSeconds(0)
    setIsPaused(false)
    setSpotlight(null)
    setRestartNonce((n) => n + 1)
  }, [navigate])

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
    setIsRunning(false)
    setIsPaused(false)
    setSpotlight(null)
    setCursor((c) => ({ ...c, visible: false }))
  }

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
    const id = window.setTimeout(measureTarget, 220)
    window.addEventListener('resize', measureTarget)
    window.addEventListener('scroll', measureTarget, true)
    return () => {
      window.clearTimeout(id)
      window.removeEventListener('resize', measureTarget)
      window.removeEventListener('scroll', measureTarget, true)
    }
  }, [isRunning, pathname, stepIndex, measureTarget])

  // Ejecución animada de cada etapa (cursor + clic + tipeo en formulario real + login local)
  useEffect(() => {
    if (!isRunning) return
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
      await sleep(650)
      if (!isActive()) return
      setCursor((prev) => ({ ...prev, clicking: true }))
      await sleep(220)
      if (!isActive()) return
      setCursor((prev) => ({ ...prev, clicking: false }))
    }

    async function executeStep() {
      // 1. Si hay ícono de navegación en el aside, mover el cursor hasta el ícono y hacer clic
      if (currentStep.navSelector) {
        const navEl = document.querySelector<HTMLElement>(currentStep.navSelector)
        if (navEl) {
          await moveAndClick(navEl)
          if (!isActive()) return
        }
      }

      // 2. Si es un paso de login automático, ir a /login y escribir directo en los inputs reales
      if (
        currentStep.action === 'login-admin' ||
        currentStep.action === 'login-vendedor' ||
        currentStep.action === 'login-contador'
      ) {
        const email = currentStep.demoEmail ?? 'jefferson@admin.com'
        const kind = currentStep.action === 'login-admin' ? 'admin' : 'role'

        if (pathname !== '/login') {
          navigate('/login')
          await sleep(420)
          if (!isActive()) return
        }
        measureTarget()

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
            await sleep(50)
          }
        }

        if (passInput) {
          await moveAndClick(passInput)
          if (!isActive()) return
          passInput.focus()
          setNativeInputValue(passInput, '')
          const maskedLen = 14
          for (let i = 1; i <= maskedLen; i += 1) {
            if (!isActive()) return
            setNativeInputValue(passInput, '*'.repeat(i))
            await sleep(40)
          }
        }

        if (submitBtn) {
          await moveAndClick(submitBtn)
          if (!isActive()) return
        }

        const ok = await performLocalTourLogin(email, kind)
        if (!isActive()) return
        if (ok) {
          await sleep(350)
          if (!isActive()) return
          navigate(currentStep.route === '/login' ? '/' : currentStep.route, { replace: true })
        }
      } else if (pathname !== currentStep.route) {
        navigate(currentStep.route)
      }

      // 3. Si la etapa interactúa con una subsección interna (ej. tabs de Resumen), mover cursor y hacer clic
      if (currentStep.clickSelector) {
        await sleep(320)
        if (!isActive()) return
        const innerEl = document.querySelector<HTMLElement>(currentStep.clickSelector)
        if (innerEl) {
          await moveAndClick(innerEl)
          if (!isActive()) return
          innerEl.click()
        }
      }

      await sleep(340)
      if (!isActive()) return
      measureTarget()

      const targetEl = findElementBySelectors(currentStep.targetSelector)
      if (targetEl) {
        const r = targetEl.getBoundingClientRect()
        setCursor({
          x: Math.round(Math.min(window.innerWidth - 40, r.left + Math.min(r.width * 0.5, 160))),
          y: Math.round(Math.min(window.innerHeight - 60, r.top + Math.min(r.height * 0.35, 80))),
          clicking: false,
          visible: true,
        })
      }
    }

    void executeStep()
  }, [isRunning, stepIndex, restartNonce, currentStep, navigate, pathname, measureTarget])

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

  const popoverPos = computePopoverPosition(spotlight)
  const progressPct = Math.round(((stepIndex + 1) / DEMO_TOUR_STEPS.length) * 100)

  return (
    <>
      {/* Toggle global visible apenas abres la app */}
      {!isRunning ? (
        <div className="demo-tour-launcher" role="region" aria-label="Control de modo tour">
          <button
            type="button"
            className={`demo-tour-toggle${tourEnabled ? ' demo-tour-toggle--on' : ''}`}
            onClick={handleToggleMode}
            title="Activar o desactivar modo presentación"
          >
            <span className="demo-tour-toggle__dot" aria-hidden="true" />
            <span>Tour: {tourEnabled ? 'ON' : 'OFF'}</span>
          </button>
          {tourEnabled ? (
            <button type="button" className="demo-tour-start-btn" onClick={handleStartTour}>
              <span className="demo-tour-start-btn__icon">
                <TourStepIcon name="sparkles" />
              </span>
              <span>Iniciar tour {durationMinutes}m</span>
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Spotlight sobre el área explicada */}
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

      {/* Modal explicativo compacto: 1 solo párrafo + etapa y controles integrados abajo */}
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

          <p className="demo-tour-popover__summary">{currentStep.summary}</p>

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

      {/* Cursor simulado animado */}
      {isRunning && cursor.visible ? (
        <div
          className={`demo-tour-cursor${cursor.clicking ? ' demo-tour-cursor--clicking' : ''}`}
          style={{ transform: `translate3d(${cursor.x}px, ${cursor.y}px, 0)` }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none">
            <path
              d="M4 3l7.2 17.5 2.6-6.2 6.2-2.6L4 3Z"
              fill="#0f62fe"
              stroke="#ffffff"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
          <span className="demo-tour-cursor__ripple" />
        </div>
      ) : null}
    </>
  )
}
