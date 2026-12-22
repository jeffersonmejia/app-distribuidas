// SOLID: SRP — PERMITE ELEGIR MODO CLARO/OSCURO MATE Y COLOR DE ACENTO CON PERSISTENCIA EN BD.

import { useEffect, useState } from 'react'
import {
  getCurrentThemeState,
  saveThemePreference,
  subscribeTheme,
  THEME_ACCENTS,
  type AppAccent,
  type AppTheme,
  type ThemeState,
} from '../../../identity/services/themePreference'
import { playColorBubbleSound, playThemeToggleSound } from '../../../identity/services/uiSoundService'
import './AppearanceTab.css'

export function AppearanceTab() {
  const [themeState, setThemeState] = useState<ThemeState>(getCurrentThemeState)

  useEffect(() => subscribeTheme(setThemeState), [])

  const handleSelectTheme = (nextTheme: AppTheme) => {
    playThemeToggleSound(nextTheme === 'dark')
    void saveThemePreference(nextTheme, themeState.accent)
  }

  const handleSelectAccent = (nextAccent: AppAccent) => {
    playColorBubbleSound()
    void saveThemePreference(themeState.theme, nextAccent)
  }

  const activeAccent = THEME_ACCENTS.find((item) => item.id === themeState.accent) ?? THEME_ACCENTS[0]

  return (
    <section className="appearance-tab" aria-label="Apariencia de la interfaz">
      <div className="appearance-tab__header">
        <div className="appearance-tab__header-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.75" />
            <path
              d="M12 3v2M12 19v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M3 12h2M19 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <div>
          <h2 className="appearance-tab__title">Apariencia de la interfaz</h2>
          <p className="appearance-tab__subtitle">
            Personaliza el modo visual y el color principal; tus preferencias se guardan en tu cuenta.
          </p>
        </div>
      </div>

      <div className="appearance-tab__card-grid">
        <button
          type="button"
          className={`appearance-tab__theme-card${themeState.theme === 'light' ? ' appearance-tab__theme-card--active' : ''}`}
          aria-pressed={themeState.theme === 'light'}
          onClick={() => handleSelectTheme('light')}
        >
          <div className="appearance-tab__theme-top">
            <div className="appearance-tab__theme-meta">
              <div className="appearance-tab__theme-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.75" />
                  <path
                    d="M12 4v1.5M12 18.5V20M6.34 6.34l1.06 1.06M16.6 16.6l1.06 1.06M4 12h1.5M18.5 12H20M6.34 17.66l1.06-1.06M16.6 7.4l1.06-1.06"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <div className="appearance-tab__theme-text">
                <h3 className="appearance-tab__theme-name">Claro</h3>
                <span className="appearance-tab__theme-caption">Luminoso y limpio para oficina</span>
              </div>
            </div>

            {themeState.theme === 'light' ? (
              <span className="appearance-tab__check" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="m5 12 4.5 4.5L19 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            ) : null}
          </div>

          <div className="appearance-tab__preview appearance-tab__preview--light" aria-hidden="true">
            <div className="appearance-tab__preview-bar">
              <div className="appearance-tab__preview-brand">
                <span className="appearance-tab__preview-dot" />
                <span className="appearance-tab__preview-line appearance-tab__preview-line--sm" />
              </div>
              <span className="appearance-tab__preview-avatar" />
            </div>
            <div className="appearance-tab__preview-kpis">
              <div className="appearance-tab__preview-kpi">
                <span className="appearance-tab__preview-line appearance-tab__preview-line--xs" />
                <span className="appearance-tab__preview-pill appearance-tab__preview-pill--brand" />
              </div>
              <div className="appearance-tab__preview-kpi">
                <span className="appearance-tab__preview-line appearance-tab__preview-line--xs" />
                <span className="appearance-tab__preview-pill appearance-tab__preview-pill--success" />
              </div>
              <div className="appearance-tab__preview-kpi">
                <span className="appearance-tab__preview-line appearance-tab__preview-line--xs" />
                <span className="appearance-tab__preview-pill appearance-tab__preview-pill--neutral" />
              </div>
            </div>
          </div>
        </button>

        <button
          type="button"
          className={`appearance-tab__theme-card${themeState.theme === 'dark' ? ' appearance-tab__theme-card--active' : ''}`}
          aria-pressed={themeState.theme === 'dark'}
          onClick={() => handleSelectTheme('dark')}
        >
          <div className="appearance-tab__theme-top">
            <div className="appearance-tab__theme-meta">
              <div className="appearance-tab__theme-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="M20.2 14.3A7.8 7.8 0 0 1 9.7 3.8a8.2 8.2 0 1 0 10.5 10.5Z"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div className="appearance-tab__theme-text">
                <h3 className="appearance-tab__theme-name">Oscuro mate</h3>
                <span className="appearance-tab__theme-caption">Descanso visual estilo Apple</span>
              </div>
            </div>

            {themeState.theme === 'dark' ? (
              <span className="appearance-tab__check" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="m5 12 4.5 4.5L19 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            ) : null}
          </div>

          <div className="appearance-tab__preview appearance-tab__preview--dark" aria-hidden="true">
            <div className="appearance-tab__preview-bar">
              <div className="appearance-tab__preview-brand">
                <span className="appearance-tab__preview-dot" />
                <span className="appearance-tab__preview-line appearance-tab__preview-line--sm" />
              </div>
              <span className="appearance-tab__preview-avatar" />
            </div>
            <div className="appearance-tab__preview-kpis">
              <div className="appearance-tab__preview-kpi">
                <span className="appearance-tab__preview-line appearance-tab__preview-line--xs" />
                <span className="appearance-tab__preview-pill appearance-tab__preview-pill--brand" />
              </div>
              <div className="appearance-tab__preview-kpi">
                <span className="appearance-tab__preview-line appearance-tab__preview-line--xs" />
                <span className="appearance-tab__preview-pill appearance-tab__preview-pill--success" />
              </div>
              <div className="appearance-tab__preview-kpi">
                <span className="appearance-tab__preview-line appearance-tab__preview-line--xs" />
                <span className="appearance-tab__preview-pill appearance-tab__preview-pill--neutral" />
              </div>
            </div>
          </div>
        </button>
      </div>

      {/* Paleta de 10 colores Apple */}
      <div className="appearance-tab__accent-box">
        <div className="appearance-tab__accent-head">
          <h3 className="appearance-tab__theme-name">Color de acento</h3>
          <span className="appearance-tab__theme-caption">{activeAccent.label}</span>
        </div>
        <div className="appearance-tab__swatches">
          {THEME_ACCENTS.map((option) => {
            const isActive = option.id === themeState.accent
            return (
              <button
                key={option.id}
                type="button"
                aria-label={`Color ${option.label}`}
                aria-pressed={isActive}
                title={option.label}
                className={`appearance-tab__swatch${isActive ? ' appearance-tab__swatch--active' : ''}`}
                style={{ backgroundColor: option.swatch }}
                onClick={() => handleSelectAccent(option.id)}
              />
            )
          })}
        </div>
      </div>

      {/* Bloque informativo WCAG AA */}
      <div className="appearance-tab__info-box">
        <div className="appearance-tab__info-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
            <path d="M12 10v6M12 7.5h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
        <div className="appearance-tab__info-body">
          <h3 className="appearance-tab__info-title">Accesibilidad y ergonomía visual</h3>
          <p className="appearance-tab__info-text">
            Tanto el modo claro como el modo oscuro mate cumplen contraste WCAG AA y se complementan con las opciones de Visión y Voz (TalkBack) en la barra superior.
          </p>
        </div>
      </div>
    </section>
  )
}
