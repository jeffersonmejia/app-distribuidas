// SOLID: SRP — ORQUESTA EL TOUR AUTOMÁTICO EN ESTILO APPLE LIQUID GLASS CON ANILLO DE FOCO SUAVE.

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { useRouter } from '../../../app/router'
import { clearAuthSession, notifySessionChanged } from '../../../lib/sessionStore'
import { applyTheme } from '../../identity/services/themePreference'
import { getTourStepsForRole, TOUR_ROLE_OPTIONS } from '../data/tourSteps'
import {
  isTourFeatureAvailable,
  performLocalTourLogin,
  readTourTogglePreference,
  saveTourTogglePreference,
} from '../services/tourAuth'
import { isTourCrudAction, runTourCrudAction } from '../services/tourCrudRunner'
import { TechMiniIcon, TourStepIcon } from './TourIcons'
import type { TourDurationMinutes, TourRoleFilter, TourStep } from '../types/tour'
import './DemoTourOverlay.css'

interface RectBox {
  top: number
  left: number
  width: number
  height: number
}

const POPOVER_WIDTH = 448
const POPOVER_HEIGHT = 330
const VIEWPORT_MARGIN = 16

function clampPopoverToViewport(
  top: number,
  left: number,
  width: number,
  height: number,
): { top: number; left: number } {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const safeWidth = Math.min(width, Math.max(240, vw - VIEWPORT_MARGIN * 2))
  const safeHeight = Math.min(height, Math.max(180, vh - VIEWPORT_MARGIN * 2))
  return {
    left: Math.max(VIEWPORT_MARGIN, Math.min(left, vw - safeWidth - VIEWPORT_MARGIN)),
    top: Math.max(VIEWPORT_MARGIN, Math.min(top, vh - safeHeight - VIEWPORT_MARGIN)),
  }
}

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

function computePopoverPosition(
  spot: RectBox | null,
  width = POPOVER_WIDTH,
  height = POPOVER_HEIGHT,
): { top: number; left: number } {
  const vw = window.innerWidth
  const vh = window.innerHeight
  if (!spot) {
    return clampPopoverToViewport(Math.min(120, (vh - height) / 2), (vw - width) / 2, width, height)
  }

  const rightSpace = vw - (spot.left + spot.width) - VIEWPORT_MARGIN
  if (rightSpace >= width) {
    return clampPopoverToViewport(spot.top + 12, spot.left + spot.width + 16, width, height)
  }

  if (spot.left - VIEWPORT_MARGIN >= width) {
    return clampPopoverToViewport(spot.top + 24, spot.left - width - 16, width, height)
  }

  const bottomSpace = vh - (spot.top + spot.height) - VIEWPORT_MARGIN
  if (bottomSpace >= height) {
    return clampPopoverToViewport(spot.top + spot.height + 14, spot.left, width, height)
  }

  return clampPopoverToViewport(spot.top + 16, spot.left + spot.width - width, width, height)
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
  const [selectedRole, setSelectedRole] = useState<TourRoleFilter>('todos')
  const [durationMinutes, setDurationMinutes] = useState<TourDurationMinutes>(10)
  const [remainingSeconds, setRemainingSeconds] = useState<number>(10 * 60)
  const [spotlight, setSpotlight] = useState<RectBox | null>(null)
  const [restartNonce, setRestartNonce] = useState<number>(0)
  const [crudStatus, setCrudStatus] = useState<string | null>(null)
  const [manualPos, setManualPos] = useState<{ top: number; left: number } | null>(null)
  const [isDragging, setIsDragging] = useState<boolean>(false)

  const runTokenRef = useRef<number>(0)
  const zoomedElRef = useRef<HTMLElement | null>(null)
  const popoverRef = useRef<HTMLElement | null>(null)
  const dragOriginRef = useRef<{ startX: number; startY: number; baseLeft: number; baseTop: number } | null>(null)
  const navigateRef = useRef(navigate)
  const pathnameRef = useRef(pathname)
  const stepDurationMsRef = useRef<number>(8000)
  const isPausedRef = useRef<boolean>(false)
  const stepActionDoneRef = useRef<boolean>(true)
  const stepTimerDoneRef = useRef<boolean>(false)
  useEffect(() => {
    navigateRef.current = navigate
    pathnameRef.current = pathname
  }, [navigate, pathname])

  useEffect(() => {
    isPausedRef.current = isPaused
  }, [isPaused])

  const activeSteps = useMemo(() => getTourStepsForRole(selectedRole), [selectedRole])
  const totalWeight = useMemo(
    () => activeSteps.reduce((sum, step) => sum + step.weight, 0),
    [activeSteps],
  )
  const currentStep: TourStep = activeSteps[stepIndex] ?? activeSteps[0]
  const totalDurationSeconds = durationMinutes * 60
  const stepDurationMs = useMemo(() => {
    const share = currentStep.weight / totalWeight
    return Math.max(4500, Math.round(totalDurationSeconds * share * 1000))
  }, [currentStep.weight, totalDurationSeconds, totalWeight])

  useEffect(() => {
    stepDurationMsRef.current = stepDurationMs
  }, [stepDurationMs])

  const tryAdvanceStep = useCallback((expectedToken: number) => {
    if (runTokenRef.current !== expectedToken) return
    if (isPausedRef.current || !stepActionDoneRef.current || !stepTimerDoneRef.current) return
    setStepIndex((current) => {
      if (current < activeSteps.length - 1) {
        return current + 1
      }
      setIsPaused(true)
      return current
    })
  }, [activeSteps.length])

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
    if (tag === 'main' || tag === 'header' || tag === 'aside' || el.classList.contains('module-tabs__list')) {
      return
    }
    el.classList.add('demo-tour-zoomed')
    zoomedElRef.current = el
  }, [clearZoom])

  const measureTargets = useCallback(() => {
    if (!isRunning) {
      clearZoom()
      setSpotlight(null)
      return
    }
    const focusEl =
      findElementBySelectors(currentStep.innerSelector) ??
      findElementBySelectors(currentStep.targetSelector)
    setSpotlight(focusEl ? clampHighlightRect(focusEl.getBoundingClientRect()) : null)
    applyZoomTo(focusEl)
  }, [applyZoomTo, clearZoom, currentStep.innerSelector, currentStep.targetSelector, isRunning])

  const restartFromCleanLogout = useCallback((nextMinutes: TourDurationMinutes = durationMinutes) => {
    runTokenRef.current += 1
    applyTheme('light', 'blue')
    clearAuthSession()
    notifySessionChanged()
    navigateRef.current('/login', { replace: true })
    setStepIndex(0)
    setRemainingSeconds(nextMinutes * 60)
    setIsPaused(false)
    setSpotlight(null)
    setCrudStatus(null)
    setManualPos(null)
    stepActionDoneRef.current = true
    stepTimerDoneRef.current = false
    setRestartNonce((n) => n + 1)
  }, [durationMinutes])

  const handleToggleMode = () => {
    const next = !tourEnabled
    setTourEnabled(next)
    saveTourTogglePreference(next)
    if (!next) {
      runTokenRef.current += 1
      setIsRunning(false)
      setIsPaused(false)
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
    const nextTotal = nextMinutes * 60
    if (isRunning) {
      const remainingWeight = activeSteps
        .slice(stepIndex)
        .reduce((sum, step) => sum + step.weight, 0)
      const ratio = totalWeight > 0 ? remainingWeight / totalWeight : 1
      setRemainingSeconds(Math.max(5, Math.round(nextTotal * ratio)))
    } else {
      setRemainingSeconds(nextTotal)
    }
  }

  const handleRoleChange = (nextRole: TourRoleFilter) => {
    setSelectedRole(nextRole)
    setStepIndex(0)
    setRemainingSeconds(durationMinutes * 60)
    if (isRunning) {
      restartFromCleanLogout(durationMinutes)
    }
  }

  const handleStopTour = () => {
    runTokenRef.current += 1
    clearZoom()
    setIsRunning(false)
    setIsPaused(false)
    setSpotlight(null)
    setCrudStatus(null)
    setManualPos(null)
    stepActionDoneRef.current = true
    stepTimerDoneRef.current = false
  }

  useEffect(() => () => clearZoom(), [clearZoom])

  // Cuenta regresiva global en segundos (ajustada dinámicamente a la duración y etapas)
  useEffect(() => {
    if (!isRunning || isPaused) return
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [isRunning, isPaused])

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
    const step = activeSteps[stepIndex] ?? activeSteps[0]
    const token = ++runTokenRef.current
    const isActive = () => runTokenRef.current === token

    const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))

    const focusElement = async (el: HTMLElement | null) => {
      if (!el || !isActive()) return
      setSpotlight(clampHighlightRect(el.getBoundingClientRect()))
      await sleep(340)
    }

    const syncBoxes = () => {
      const focusEl =
        findElementBySelectors(step.innerSelector) ??
        findElementBySelectors(step.targetSelector)
      setSpotlight(focusEl ? clampHighlightRect(focusEl.getBoundingClientRect()) : null)
    }

    async function executeStep() {
      stepActionDoneRef.current = false
      setCrudStatus(null)
      try {
        if (step.navSelector) {
          const navEl = document.querySelector<HTMLElement>(step.navSelector)
          if (navEl) {
            await focusElement(navEl)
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
            await focusElement(emailInput)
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
            await focusElement(passInput)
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
            await focusElement(submitBtn)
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
            await focusElement(innerEl)
            if (!isActive()) return
            innerEl.click()
          }
        }

        await sleep(360)
        if (!isActive()) return
        syncBoxes()

        if (step.action && isTourCrudAction(step.action)) {
          await runTourCrudAction(step.action, {
            isActive,
            focusElement,
            onStatus: (status) => {
              if (isActive()) setCrudStatus(status)
            },
            syncBoxes,
            stepDurationMs: stepDurationMsRef.current,
          })
        } else if (isActive()) {
          setCrudStatus(null)
        }
      } finally {
        if (isActive()) {
          stepActionDoneRef.current = true
          tryAdvanceStep(token)
        }
      }
    }

    void executeStep()
  }, [isRunning, stepIndex, restartNonce, activeSteps, tryAdvanceStep])

  // Temporizador mínimo por etapa: avanza cuando terminan el tiempo y el flujo CRUD en vivo
  useEffect(() => {
    if (!isRunning || isPaused) return
    const token = runTokenRef.current
    stepTimerDoneRef.current = false
    const timer = window.setTimeout(() => {
      stepTimerDoneRef.current = true
      tryAdvanceStep(token)
    }, stepDurationMs)
    return () => window.clearTimeout(timer)
  }, [isRunning, isPaused, stepIndex, stepDurationMs, restartNonce, tryAdvanceStep])

  if (!available) {
    return null
  }

  const autoPopoverPos = computePopoverPosition(spotlight)
  const popoverPos = manualPos
    ? clampPopoverToViewport(manualPos.top, manualPos.left, POPOVER_WIDTH, POPOVER_HEIGHT)
    : autoPopoverPos
  const progressPct = Math.round(((stepIndex + 1) / activeSteps.length) * 100)
  const countdownRatio = totalDurationSeconds > 0 ? Math.max(0, Math.min(1, remainingSeconds / totalDurationSeconds)) : 0
  const ringRadius = 18
  const ringCircumference = 2 * Math.PI * ringRadius
  const ringOffset = ringCircumference * (1 - countdownRatio)

  const handlePopoverPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0) return
    const target = event.target as HTMLElement | null
    if (target?.closest('button, select, input, a')) return

    dragOriginRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      baseLeft: popoverPos.left,
      baseTop: popoverPos.top,
    }
    setIsDragging(true)

    const onMove = (moveEvent: PointerEvent) => {
      const origin = dragOriginRef.current
      if (!origin) return
      const width = popoverRef.current?.offsetWidth || POPOVER_WIDTH
      const height = popoverRef.current?.offsetHeight || POPOVER_HEIGHT
      const nextLeft = Math.max(12, Math.min(window.innerWidth - width - 12, origin.baseLeft + (moveEvent.clientX - origin.startX)))
      const nextTop = Math.max(12, Math.min(window.innerHeight - height - 12, origin.baseTop + (moveEvent.clientY - origin.startY)))
      setManualPos({ left: nextLeft, top: nextTop })
    }

    const onUp = () => {
      dragOriginRef.current = null
      setIsDragging(false)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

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
                aria-label="Rol del tour"
                className="demo-tour-launcher__select"
                value={selectedRole}
                onChange={(e) => handleRoleChange(e.target.value as TourRoleFilter)}
              >
                {TOUR_ROLE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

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

      {/* Anillo de foco suave estilo macOS/iOS */}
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

      {/* Tarjeta flotante Liquid Glass (iOS 26/27) */}
      {isRunning ? (
        <aside
          ref={popoverRef}
          className={`demo-tour-popover${isDragging ? ' demo-tour-popover--dragging' : ''}`}
          style={{ top: `${popoverPos.top}px`, left: `${popoverPos.left}px` }}
          role="dialog"
          aria-label={currentStep.title}
        >
          <header
            className="demo-tour-popover__head"
            onPointerDown={handlePopoverPointerDown}
            title="Arrastra para mover este panel"
          >
            <div className="demo-tour-popover__grabber" aria-hidden="true" />
            <div className="demo-tour-popover__title-row">
              <span className="demo-tour-popover__step-icon" aria-hidden="true">
                <TourStepIcon name={currentStep.icon} />
              </span>
              <h3 className="demo-tour-popover__title">{currentStep.title}</h3>
            </div>
            {crudStatus ? (
              <p className="demo-tour-popover__crud-status" role="status" aria-live="polite">
                <span className="demo-tour-popover__crud-dot" aria-hidden="true" />
                <span>{crudStatus}</span>
              </p>
            ) : null}
          </header>

          {showExecutive ? <p className="demo-tour-popover__summary">{currentStep.summary}</p> : null}

          {showTechnical ? (
            <div className="demo-tour-tech">
              <div className="demo-tour-tech__chips" aria-label="Tecnologías de esta etapa">
                {currentStep.techStack.map((tech) => (
                  <span
                    key={`${tech.name}-${tech.version}`}
                    className={`demo-tour-tech__chip demo-tour-tech__chip--${tech.icon}`}
                  >
                    <span className="demo-tour-tech__chip-icon" aria-hidden="true">
                      <TechMiniIcon icon={tech.icon} />
                    </span>
                    <span className="demo-tour-tech__chip-name">{tech.name}</span>
                    <span className="demo-tour-tech__chip-ver">{tech.version}</span>
                  </span>
                ))}
              </div>
              <p className="demo-tour-tech__justification">{currentStep.techJustification}</p>
            </div>
          ) : null}

          <footer className="demo-tour-popover__footer">
            <div className="demo-tour-popover__footer-top">
              <div className="demo-tour-popover__meta-ring">
                <div className="demo-tour-ring" aria-label={`Tiempo restante ${formatTime(remainingSeconds)}`}>
                  <svg className="demo-tour-ring__svg" viewBox="0 0 44 44" aria-hidden="true">
                    <circle className="demo-tour-ring__bg" cx="22" cy="22" r={ringRadius} />
                    <circle
                      className="demo-tour-ring__fg"
                      cx="22"
                      cy="22"
                      r={ringRadius}
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                    />
                  </svg>
                  <span className="demo-tour-ring__time">{formatTime(remainingSeconds)}</span>
                </div>
                <div className="demo-tour-popover__meta">
                  <span className="demo-tour-popover__stage">
                    Etapa {stepIndex + 1}/{activeSteps.length}
                  </span>
                  <span className="demo-tour-popover__pct">{progressPct}% completado</span>
                </div>
              </div>

              <div className="demo-tour-popover__selects">
                <select
                  aria-label="Rol activo del tour"
                  className="demo-tour-popover__select demo-tour-popover__select--role"
                  value={selectedRole}
                  onChange={(e) => handleRoleChange(e.target.value as TourRoleFilter)}
                >
                  {TOUR_ROLE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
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
              </div>
            </div>

            <div className="demo-tour-popover__controls">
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
                disabled={stepIndex >= activeSteps.length - 1}
                onClick={() => setStepIndex((i) => Math.min(activeSteps.length - 1, i + 1))}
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
    </>
  )
}
