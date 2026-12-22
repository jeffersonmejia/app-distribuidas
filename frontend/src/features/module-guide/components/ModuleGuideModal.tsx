// SOLID: SRP — REPRODUCE AUTOMÁTICAMENTE LA GUÍA DEL MÓDULO ACTUAL EN ESTILO LIQUID GLASS IGUAL AL TOUR.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { getGuideForPath } from '../data/moduleGuides'
import { startGuideCommandListener } from '../services/guideVoiceTrigger'
import { speakText, stopSpeaking } from '../../identity/services/talkbackService'
import './ModuleGuideModal.css'

export interface ModuleGuideModalProps {
  pathname: string
  onClose: () => void
  voiceNarrated?: boolean
}

interface RectBox {
  top: number
  left: number
  width: number
  height: number
}

const STEP_DURATION_MS = 6500
const POPOVER_WIDTH = 390
const POPOVER_HEIGHT = 240
const VIEWPORT_MARGIN = 16

function clampPopoverToViewport(
  top: number,
  left: number,
  width: number,
  height: number,
): { top: number; left: number } {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const safeWidth = Math.min(width, Math.max(220, vw - VIEWPORT_MARGIN * 2))
  const safeHeight = Math.min(height, Math.max(160, vh - VIEWPORT_MARGIN * 2))
  return {
    left: Math.max(VIEWPORT_MARGIN, Math.min(left, vw - safeWidth - VIEWPORT_MARGIN)),
    top: Math.max(VIEWPORT_MARGIN, Math.min(top, vh - safeHeight - VIEWPORT_MARGIN)),
  }
}

function findTarget(selectorList: string): HTMLElement | null {
  const parts = selectorList.split(',').map((s) => s.trim()).filter(Boolean)
  for (const sel of parts) {
    const el = document.querySelector<HTMLElement>(sel)
    if (el) {
      const rect = el.getBoundingClientRect()
      if (rect.width > 12 && rect.height > 12) return el
    }
  }
  return null
}

function clampRect(raw: DOMRect): RectBox {
  const top = Math.max(8, raw.top - 6)
  const left = Math.max(8, raw.left - 6)
  return {
    top,
    left,
    width: Math.min(raw.width + 12, Math.max(120, window.innerWidth - left - 16)),
    height: Math.min(raw.height + 12, Math.max(64, window.innerHeight - top - 20)),
  }
}

function computePopoverPos(
  spot: RectBox | null,
  width: number,
  height: number,
): { top: number; left: number } {
  const vw = window.innerWidth
  const vh = window.innerHeight
  if (!spot) {
    return clampPopoverToViewport((vh - height) / 2, (vw - width) / 2, width, height)
  }
  const bottomSpace = vh - (spot.top + spot.height) - VIEWPORT_MARGIN
  if (bottomSpace >= height) {
    return clampPopoverToViewport(spot.top + spot.height + 14, spot.left, width, height)
  }
  const topSpace = spot.top - VIEWPORT_MARGIN
  if (topSpace >= height) {
    return clampPopoverToViewport(spot.top - height - 14, spot.left, width, height)
  }
  const rightSpace = vw - (spot.left + spot.width) - VIEWPORT_MARGIN
  if (rightSpace >= width) {
    return clampPopoverToViewport(spot.top, spot.left + spot.width + 14, width, height)
  }
  return clampPopoverToViewport(vh - height - VIEWPORT_MARGIN, vw - width - VIEWPORT_MARGIN, width, height)
}

export function ModuleGuideModal({ pathname, onClose, voiceNarrated = false }: ModuleGuideModalProps) {
  const guide = getGuideForPath(pathname)
  const [stepIndex, setStepIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [spotlight, setSpotlight] = useState<RectBox | null>(null)
  const [popoverSize, setPopoverSize] = useState<{ width: number; height: number }>({
    width: POPOVER_WIDTH,
    height: POPOVER_HEIGHT,
  })
  const [manualPos, setManualPos] = useState<{ top: number; left: number } | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const popoverRef = useRef<HTMLElement | null>(null)
  const dragOriginRef = useRef<{ startX: number; startY: number; baseLeft: number; baseTop: number } | null>(null)

  const step = guide.steps[stepIndex] ?? guide.steps[0]
  const totalSteps = guide.steps.length
  const progressPct = Math.round(((stepIndex + 1) / totalSteps) * 100)

  const measure = useCallback(() => {
    const el = findTarget(step.targetSelector)
    setSpotlight(el ? clampRect(el.getBoundingClientRect()) : null)
    if (popoverRef.current) {
      const nextW = popoverRef.current.offsetWidth || POPOVER_WIDTH
      const nextH = popoverRef.current.offsetHeight || POPOVER_HEIGHT
      setPopoverSize((prev) => (prev.width === nextW && prev.height === nextH ? prev : { width: nextW, height: nextH }))
      setManualPos((prev) => (prev ? clampPopoverToViewport(prev.top, prev.left, nextW, nextH) : null))
    }
  }, [step.targetSelector])

  useLayoutEffect(() => {
    if (!popoverRef.current) return
    const nextW = popoverRef.current.offsetWidth || POPOVER_WIDTH
    const nextH = popoverRef.current.offsetHeight || POPOVER_HEIGHT
    setPopoverSize((prev) => (prev.width === nextW && prev.height === nextH ? prev : { width: nextW, height: nextH }))
  }, [stepIndex])

  useEffect(() => {
    measure()
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [measure])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  useEffect(() => {
    if (!voiceNarrated || isPaused) {
      if (voiceNarrated && isPaused) stopSpeaking()
      return
    }
    let cancelled = false
    let nextTimer: number | null = null
    const isLast = stepIndex >= totalSteps - 1
    speakText(`${guide.moduleName}. ${step.title}. ${step.summary}`, () => {
      if (cancelled) return
      if (isLast) {
        setIsPaused(true)
        speakText('Terminamos la guía. Di repetir para escucharla de nuevo o cerrar para salir.')
      } else {
        nextTimer = window.setTimeout(() => {
          if (!cancelled) {
            setStepIndex((current) => Math.min(totalSteps - 1, current + 1))
          }
        }, 550)
      }
    })
    return () => {
      cancelled = true
      if (nextTimer !== null) window.clearTimeout(nextTimer)
      stopSpeaking()
    }
  }, [voiceNarrated, isPaused, guide.moduleName, step.title, step.summary, stepIndex, totalSteps])

  useEffect(() => {
    if (!voiceNarrated) return
    return startGuideCommandListener((cmd) => {
      if (cmd === 'close') {
        stopSpeaking()
        onClose()
      } else if (cmd === 'repeat') {
        setStepIndex(0)
        setIsPaused(false)
      }
    })
  }, [voiceNarrated, onClose])

  useEffect(() => {
    if (isPaused || voiceNarrated) return
    const timer = window.setTimeout(() => {
      setStepIndex((current) => {
        if (current < totalSteps - 1) return current + 1
        setIsPaused(true)
        return current
      })
    }, STEP_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [isPaused, voiceNarrated, stepIndex, totalSteps])

  const autoPos = computePopoverPos(spotlight, popoverSize.width, popoverSize.height)
  const pos = manualPos
    ? clampPopoverToViewport(manualPos.top, manualPos.left, popoverSize.width, popoverSize.height)
    : autoPos

  const handleHeaderPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0) return
    dragOriginRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      baseLeft: pos.left,
      baseTop: pos.top,
    }
    setIsDragging(true)

    const onMove = (moveEvent: PointerEvent) => {
      const origin = dragOriginRef.current
      if (!origin) return
      const width = popoverRef.current?.offsetWidth || popoverSize.width
      const height = popoverRef.current?.offsetHeight || popoverSize.height
      setManualPos(
        clampPopoverToViewport(
          origin.baseTop + (moveEvent.clientY - origin.startY),
          origin.baseLeft + (moveEvent.clientX - origin.startX),
          width,
          height,
        ),
      )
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

  const content = (
    <>
      {spotlight ? (
        <div
          className="module-guide-spotlight"
          style={{
            top: `${spotlight.top}px`,
            left: `${spotlight.left}px`,
            width: `${spotlight.width}px`,
            height: `${spotlight.height}px`,
          }}
          aria-hidden="true"
        />
      ) : (
        <div className="module-guide-backdrop" aria-hidden="true" />
      )}

      <aside
        ref={popoverRef}
        className={`module-guide-popover${isDragging ? ' module-guide-popover--dragging' : ''}`}
        style={{ top: `${pos.top}px`, left: `${pos.left}px` }}
        role="dialog"
        aria-label={`Guía de ${guide.moduleName}: ${step.title}`}
      >
        <header
          className="module-guide-popover__head"
          onPointerDown={handleHeaderPointerDown}
          title="Arrastra para mover este panel"
        >
          <div className="module-guide-popover__grabber" aria-hidden="true" />
          <span className="module-guide-popover__phase">
            {guide.moduleName} · {step.phase}
          </span>
          <h3 className="module-guide-popover__title">{step.title}</h3>
        </header>

        <p className="module-guide-popover__summary">{step.summary}</p>

        <div className="module-guide-popover__progress" aria-hidden="true">
          <div className="module-guide-popover__progress-bar" style={{ width: `${progressPct}%` }} />
        </div>

        <footer className="module-guide-popover__footer">
          <span className="module-guide-popover__stage">
            Paso {stepIndex + 1}/{totalSteps}
          </span>

          <div className="module-guide-popover__controls">
            <button
              type="button"
              className="module-guide-ctrl"
              aria-label="Anterior"
              title="Anterior"
              disabled={stepIndex === 0}
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            >
              ‹
            </button>
            <button
              type="button"
              className="module-guide-ctrl module-guide-ctrl--primary"
              aria-label={isPaused ? 'Reanudar' : 'Pausar'}
              title={isPaused ? 'Reanudar' : 'Pausar'}
              onClick={() => setIsPaused((p) => !p)}
            >
              {isPaused ? '▶' : '❚❚'}
            </button>
            <button
              type="button"
              className="module-guide-ctrl"
              aria-label="Siguiente"
              title="Siguiente"
              disabled={stepIndex >= totalSteps - 1}
              onClick={() => setStepIndex((i) => Math.min(totalSteps - 1, i + 1))}
            >
              ›
            </button>
            <button
              type="button"
              className="module-guide-ctrl"
              aria-label="Repetir guía"
              title="Repetir guía"
              onClick={() => {
                setStepIndex(0)
                setIsPaused(false)
              }}
            >
              ↻
            </button>
            <button
              type="button"
              className="module-guide-ctrl module-guide-ctrl--close"
              aria-label="Cerrar guía"
              title="Cerrar guía"
              onClick={onClose}
            >
              ✕
            </button>
          </div>
        </footer>
      </aside>
    </>
  )

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content
}
