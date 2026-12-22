// SOLID: SRP — REPRODUCE AUTOMÁTICAMENTE LA GUÍA DEL MÓDULO ACTUAL EN ESTILO LIQUID GLASS IGUAL AL TOUR.

import { useCallback, useEffect, useState } from 'react'
import { getGuideForPath } from '../data/moduleGuides'
import './ModuleGuideModal.css'

export interface ModuleGuideModalProps {
  pathname: string
  onClose: () => void
}

interface RectBox {
  top: number
  left: number
  width: number
  height: number
}

const STEP_DURATION_MS = 6500
const POPOVER_WIDTH = 390
const POPOVER_HEIGHT = 210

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

function computePopoverPos(spot: RectBox | null): { top: number; left: number } {
  const vw = window.innerWidth
  const vh = window.innerHeight
  if (!spot) {
    return {
      top: Math.max(76, vh - POPOVER_HEIGHT - 28),
      left: Math.max(16, (vw - POPOVER_WIDTH) / 2),
    }
  }
  const bottomSpace = vh - (spot.top + spot.height) - 18
  if (bottomSpace >= POPOVER_HEIGHT) {
    return {
      top: spot.top + spot.height + 14,
      left: Math.max(16, Math.min(spot.left, vw - POPOVER_WIDTH - 16)),
    }
  }
  return {
    top: Math.max(76, vh - POPOVER_HEIGHT - 24),
    left: Math.max(16, vw - POPOVER_WIDTH - 24),
  }
}

export function ModuleGuideModal({ pathname, onClose }: ModuleGuideModalProps) {
  const guide = getGuideForPath(pathname)
  const [stepIndex, setStepIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [spotlight, setSpotlight] = useState<RectBox | null>(null)

  const step = guide.steps[stepIndex] ?? guide.steps[0]
  const totalSteps = guide.steps.length
  const progressPct = Math.round(((stepIndex + 1) / totalSteps) * 100)

  const measure = useCallback(() => {
    const el = findTarget(step.targetSelector)
    setSpotlight(el ? clampRect(el.getBoundingClientRect()) : null)
  }, [step.targetSelector])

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
    if (isPaused) return
    const timer = window.setTimeout(() => {
      setStepIndex((current) => {
        if (current < totalSteps - 1) return current + 1
        setIsPaused(true)
        return current
      })
    }, STEP_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [isPaused, stepIndex, totalSteps])

  const pos = computePopoverPos(spotlight)

  return (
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
      ) : null}

      <aside
        className="module-guide-popover"
        style={{ top: `${pos.top}px`, left: `${pos.left}px` }}
        role="dialog"
        aria-label={`Guía de ${guide.moduleName}: ${step.title}`}
      >
        <header className="module-guide-popover__head">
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
}
