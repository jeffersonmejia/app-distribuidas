// SOLID: SRP — RENDERIZA LA GUÍA INTERACTIVA Y REPETIBLE DEL MÓDULO ACTUAL (CONCEPTO → USO → EJEMPLO).

import { useEffect, useState } from 'react'
import { Button } from '../../../components/ui'
import { getGuideForPath } from '../data/moduleGuides'
import './ModuleGuideModal.css'

export interface ModuleGuideModalProps {
  pathname: string
  onClose: () => void
}

export function ModuleGuideModal({ pathname, onClose }: ModuleGuideModalProps) {
  const guide = getGuideForPath(pathname)
  const [stepIndex, setStepIndex] = useState(0)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const step = guide.steps[stepIndex] ?? guide.steps[0]
  const isFirst = stepIndex === 0
  const isLast = stepIndex >= guide.steps.length - 1

  return (
    <div className="module-guide-backdrop" role="presentation" onClick={onClose}>
      <section
        className="module-guide-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="module-guide-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="module-guide-modal__header">
          <div>
            <span className="module-guide-modal__eyebrow">
              Guía interactiva · {guide.moduleName}
            </span>
            <h2 id="module-guide-title" className="module-guide-modal__title">
              {step.title}
            </h2>
            <p className="module-guide-modal__tagline">{guide.tagline}</p>
          </div>
          <button
            type="button"
            className="module-guide-modal__close"
            aria-label="Cerrar guía"
            onClick={onClose}
          >
            ✕
          </button>
        </header>

        <nav className="module-guide-steps" aria-label="Pasos de la guía">
          {guide.steps.map((candidate, index) => (
            <button
              key={candidate.badge}
              type="button"
              className={`module-guide-steps__pill${index === stepIndex ? ' is-active' : ''}${index < stepIndex ? ' is-done' : ''}`}
              aria-current={index === stepIndex ? 'step' : undefined}
              onClick={() => setStepIndex(index)}
            >
              {candidate.badge}
            </button>
          ))}
        </nav>

        <div className="module-guide-modal__body">
          <p className="module-guide-modal__text">{step.body}</p>
          <ul className="module-guide-modal__bullets">
            {step.bullets.map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>
          {step.exampleBox ? (
            <div className="module-guide-modal__example">
              <span className="module-guide-modal__example-label">{step.exampleBox.label}</span>
              <p className="module-guide-modal__example-text">{step.exampleBox.content}</p>
            </div>
          ) : null}
        </div>

        <footer className="module-guide-modal__footer">
          <span className="module-guide-modal__counter">
            Paso {stepIndex + 1} de {guide.steps.length}
          </span>
          <div className="module-guide-modal__actions">
            {stepIndex > 0 ? (
              <Button variant="ghost" size="sm" onClick={() => setStepIndex(0)}>
                Repetir guía
              </Button>
            ) : null}
            <Button
              variant="secondary"
              size="sm"
              disabled={isFirst}
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            >
              Anterior
            </Button>
            {isLast ? (
              <Button variant="primary" size="sm" onClick={onClose}>
                Entendido
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setStepIndex((i) => Math.min(guide.steps.length - 1, i + 1))}
              >
                Siguiente
              </Button>
            )}
          </div>
        </footer>
      </section>
    </div>
  )
}
