// SOLID: SRP — UNIFICA PESTAÑAS, BUSCADOR GLOBAL OPCIONAL Y CONTEXTO DE ORGANIZACIÓN EN UNA SOLA FILA.

import { useContext, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { RouterContext } from '../../../app/router/router'
import { useSession } from '../../../features/identity/hooks/useSession'
import { useOrganizationSettings } from '../../../features/settings/hooks/useOrganizationSettings'
import { readOrgLogo, subscribeOrgLogo } from '../../../features/settings/services/orgLogoStore'
import { ModuleGuideModal } from '../../../features/module-guide/components/ModuleGuideModal'
import { startGuideVoiceListener } from '../../../features/module-guide/services/guideVoiceTrigger'
import { readCurrentScreen, speakText, stopSpeaking } from '../../../features/identity/services/talkbackService'
import { playColorBubbleSound, playThemeToggleSound } from '../../../features/identity/services/uiSoundService'
import { searchGlobalEntries } from './globalSearchIndex'
import { useIsMobileViewport } from '../../../utils/useIsMobileViewport'
import {
  applyAccessibility,
  COLOR_VISION_OPTIONS,
  getAccessibilityState,
  getCurrentThemeState,
  saveThemePreference,
  subscribeAccessibility,
  subscribeTheme,
  THEME_ACCENTS,
  type AccessibilityState,
  type AppAccent,
  type ThemeState,
} from '../../../features/identity/services/themePreference'
import './ModuleBar.css'

function getOnlineStatus(): boolean {
  if (typeof navigator === 'undefined') {
    return true
  }
  return navigator.onLine
}

export interface ModuleBarProps {
  tabs?: ReactNode
  showGlobalSearch?: boolean
  organizationRuc?: string | null
}

export function ModuleBar({ tabs, showGlobalSearch = false, organizationRuc }: ModuleBarProps) {
  const router = useContext(RouterContext)
  const { tenant, user } = useSession()
  const { settings } = useOrganizationSettings()
  const isMobile = useIsMobileViewport()
  const [isOnline, setIsOnline] = useState<boolean>(getOnlineStatus)
  const [guideOpen, setGuideOpen] = useState(false)
  const [guideVoiceMode, setGuideVoiceMode] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem('erp.guide.voice') === 'true'
    } catch {
      return false
    }
  })
  const [themeState, setThemeState] = useState<ThemeState>(getCurrentThemeState)
  const [a11yState, setA11yState] = useState<AccessibilityState>(getAccessibilityState)
  const [orgLogo, setOrgLogo] = useState<string | null>(() => readOrgLogo())
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [a11yOpen, setA11yOpen] = useState(false)
  const [a11yTab, setA11yTab] = useState<'vision' | 'voice'>('vision')
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [popoverCoords, setPopoverCoords] = useState<{ top: number; right: number }>({ top: 68, right: 16 })
  const [bubblingId, setBubblingId] = useState<string | null>(null)
  const [ripple, setRipple] = useState<{ x: number; y: number; color: string; key: number } | null>(null)
  const paletteTriggerRef = useRef<HTMLButtonElement | null>(null)
  const a11yTriggerRef = useRef<HTMLButtonElement | null>(null)
  const paletteMenuRef = useRef<HTMLDivElement | null>(null)
  const a11yMenuRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const searchPanelRef = useRef<HTMLDivElement | null>(null)
  const headerRef = useRef<HTMLElement | null>(null)
  const currentPath = router?.pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/')

  useEffect(() => subscribeTheme(setThemeState), [])
  useEffect(() => subscribeAccessibility(setA11yState), [])
  useEffect(() => subscribeOrgLogo(setOrgLogo), [])

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem('erp.guide.voice', String(guideVoiceMode))
      }
    } catch {
      // Ignorar errores de storage
    }
    if (!guideVoiceMode || isMobile) return
    return startGuideVoiceListener(() => {
      setGuideOpen(true)
    })
  }, [guideVoiceMode, isMobile])

  useEffect(() => {
    if (!paletteOpen && !a11yOpen) return
    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (
        paletteOpen &&
        !paletteTriggerRef.current?.contains(target) &&
        !paletteMenuRef.current?.contains(target)
      ) {
        setPaletteOpen(false)
      }
      if (
        a11yOpen &&
        !a11yTriggerRef.current?.contains(target) &&
        !a11yMenuRef.current?.contains(target)
      ) {
        setA11yOpen(false)
      }
    }
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPaletteOpen(false)
        setA11yOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [paletteOpen, a11yOpen])

  const triggerBubble = (id: string, x: number, y: number, color: string) => {
    setBubblingId(id)
    const stamp = Date.now()
    setRipple({ x, y, color, key: stamp })
    window.setTimeout(() => setBubblingId((curr) => (curr === id ? null : curr)), 450)
    window.setTimeout(() => setRipple((curr) => (curr && curr.key === stamp ? null : curr)), 700)
  }

  const measureAnchor = (el: HTMLElement | null) => {
    if (!el || typeof window === 'undefined') return
    const rect = el.getBoundingClientRect()
    setPopoverCoords({
      top: Math.min(window.innerHeight - 120, rect.bottom + 10),
      right: Math.max(12, window.innerWidth - rect.right),
    })
  }

  const handleToggleDark = (event: ReactMouseEvent<HTMLButtonElement>) => {
    const nextTheme = themeState.theme === 'dark' ? 'light' : 'dark'
    const rect = event.currentTarget.getBoundingClientRect()
    playThemeToggleSound(nextTheme === 'dark')
    triggerBubble(
      'dark-toggle',
      event.clientX || rect.left + rect.width / 2,
      event.clientY || rect.top + rect.height / 2,
      nextTheme === 'dark' ? '#141416' : '#ffffff',
    )
    void saveThemePreference(nextTheme, themeState.accent)
  }

  const handleSelectAccent = (accent: AppAccent, swatch: string, event: ReactMouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    playColorBubbleSound()
    triggerBubble(
      `accent-${accent}`,
      event.clientX || rect.left + rect.width / 2,
      event.clientY || rect.top + rect.height / 2,
      swatch,
    )
    void saveThemePreference(themeState.theme, accent)
    setPaletteOpen(false)
  }

  const handleOpenPalette = () => {
    setA11yOpen(false)
    measureAnchor(paletteTriggerRef.current)
    setPaletteOpen((open) => !open)
  }

  const handleOpenA11y = () => {
    setPaletteOpen(false)
    measureAnchor(a11yTriggerRef.current)
    setA11yOpen((open) => !open)
  }

  const activeAccentOption =
    THEME_ACCENTS.find((option) => option.id === themeState.accent) ?? THEME_ACCENTS[0]
  const hasA11yActive =
    a11yState.colorVision !== 'none' ||
    a11yState.underlineLinks ||
    a11yState.reduceMotion ||
    a11yState.largeText ||
    a11yState.talkback

  useEffect(() => {
    function handleOnline() {
      setIsOnline(true)
    }

    function handleOffline() {
      setIsOnline(false)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const organizationName = tenant?.name ?? user?.tenantName ?? 'Organización'
  const resolvedRuc = organizationRuc !== undefined ? organizationRuc : (settings?.ruc ?? null)
  const statusLabel = isOnline ? 'Online' : 'Sin conexión'

  useEffect(() => {
    if (!searchOpen) return
    searchInputRef.current?.focus()
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSearchOpen(false)
        setSearchQuery('')
      }
    }
    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (!headerRef.current?.contains(target) && !searchPanelRef.current?.contains(target)) {
        setSearchOpen(false)
      }
    }
    document.addEventListener('keydown', handleEsc)
    document.addEventListener('mousedown', handleOutside)
    return () => {
      document.removeEventListener('keydown', handleEsc)
      document.removeEventListener('mousedown', handleOutside)
    }
  }, [searchOpen])

  const searchResults = searchOpen ? searchGlobalEntries(searchQuery) : []

  const handleSelectSearchResult = (path: string) => {
    setSearchOpen(false)
    setSearchQuery('')
    if (router?.navigate) {
      router.navigate(path)
    } else if (typeof window !== 'undefined') {
      window.location.assign(path)
    }
  }

  return (
    <header ref={headerRef} className={`module-bar${searchOpen ? ' module-bar--searching' : ''}`} aria-label="Barra del módulo">
      {searchOpen ? (
        <div className="module-bar__ig-search" role="search" aria-label="Búsqueda global">
          <svg className="module-bar__ig-search-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M11 19a8 8 0 1 1 5.29-14l.01.01A8 8 0 0 1 11 19Zm10 2-4.35-4.35"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>
          <input
            ref={searchInputRef}
            type="search"
            className="module-bar__ig-search-input"
            placeholder="Buscar módulos, submódulos o configuraciones..."
            aria-label="Buscar módulos, submódulos o configuraciones"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && searchResults[0]) {
                handleSelectSearchResult(searchResults[0].path)
              }
            }}
          />
          <button
            type="button"
            className="module-bar__ig-cancel"
            onClick={() => {
              setSearchOpen(false)
              setSearchQuery('')
            }}
          >
            Cancelar
          </button>
          {typeof document !== 'undefined'
            ? createPortal(
                <div
                  ref={searchPanelRef}
                  className="module-bar__ig-results"
                  role="listbox"
                  aria-label="Resultados de búsqueda"
                >
                  {searchResults.length > 0 ? (
                    searchResults.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        role="option"
                        aria-selected={false}
                        className="module-bar__ig-result-item"
                        onClick={() => handleSelectSearchResult(entry.path)}
                      >
                        <div className="module-bar__ig-result-head">
                          <span className="module-bar__ig-result-title">{entry.title}</span>
                          <span className="module-bar__ig-result-badge">{entry.category}</span>
                        </div>
                        <span className="module-bar__ig-result-desc">{entry.description}</span>
                      </button>
                    ))
                  ) : (
                    <div className="module-bar__ig-empty">
                      No encontramos coincidencias para “{searchQuery}”.
                    </div>
                  )}
                </div>,
                document.body,
              )
            : null}
        </div>
      ) : (
        <>
          <div className="module-bar__tabs">{tabs}</div>

          <div className="module-bar__meta">
          {!isMobile ? (
          <div
            className={`ios-guide-switch${guideVoiceMode ? ' ios-guide-switch--voice' : ''}`}
            role="group"
            aria-label="Guía del módulo"
          >
            <span className="ios-guide-switch__track">
              <span className="ios-guide-switch__thumb" aria-hidden="true" />
              <button
                type="button"
                className="ios-guide-switch__half"
                onClick={() => setGuideOpen(true)}
                title="Abrir guía rápida de este módulo"
                aria-label="Guía del módulo"
              >
                <svg className="ios-guide-switch__sf ios-guide-switch__sf--touch" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M12 6.25c-1.8-1.35-4.4-1.85-7.25-1.5v13.1c2.85-.35 5.45.15 7.25 1.5m0-13.1c1.8-1.35 4.4-1.85 7.25-1.5v13.1c-2.85-.35-5.45.15-7.25 1.5m0-13.1v13.1"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <button
                type="button"
                role="switch"
                aria-checked={guideVoiceMode}
                className="ios-guide-switch__half"
                onClick={() => {
                  const next = !guideVoiceMode
                  playThemeToggleSound(next)
                  setGuideVoiceMode(next)
                  if (next) {
                    speakText('Guía por voz activada. Di guía cuando quieras ayuda.')
                  } else {
                    stopSpeaking()
                  }
                }}
                title={
                  guideVoiceMode
                    ? 'Guía por voz activa: di "guía", "repetir" o "cerrar"'
                    : 'Activar guía por voz (di "guía" para abrir)'
                }
                aria-label={guideVoiceMode ? 'Modo guía por voz activado' : 'Activar guía por voz'}
              >
                <svg className="ios-guide-switch__sf ios-guide-switch__sf--mic" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect x="9" y="3.5" width="6" height="10.5" rx="3" stroke="currentColor" strokeWidth="1.7" />
                  <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3m-3 0h6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
              </button>
            </span>
          </div>
          ) : null}

        <div className="module-bar__theme-group">
          <button
            type="button"
            role="switch"
            aria-checked={themeState.theme === 'dark'}
            className={`ios-theme-switch${themeState.theme === 'dark' ? ' ios-theme-switch--dark' : ''}${bubblingId === 'dark-toggle' ? ' ios-bubble-pop' : ''}`}
            onClick={handleToggleDark}
            title={themeState.theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro mate'}
            aria-label={themeState.theme === 'dark' ? 'Modo oscuro activado' : 'Activar modo oscuro'}
          >
            <span className="ios-theme-switch__track" aria-hidden="true">
              <svg className="ios-theme-switch__sf ios-theme-switch__sf--sun" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7" />
                <path d="M12 2.75v2.1M12 19.15v2.1M4.75 12h-2M21.25 12h-2M5.8 5.8l1.45 1.45M16.75 16.75l1.45 1.45M18.2 5.8l-1.45 1.45M7.25 16.75L5.8 18.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
              <svg className="ios-theme-switch__sf ios-theme-switch__sf--moon" viewBox="0 0 24 24" fill="none">
                <path d="M20.2 14.3A7.8 7.8 0 0 1 9.7 3.8a8.2 8.2 0 1 0 10.5 10.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="ios-theme-switch__thumb" />
            </span>
          </button>

          <div className="module-bar__palette">
            <button
              ref={paletteTriggerRef}
              type="button"
              className={`ios-accent-trigger${paletteOpen ? ' ios-accent-trigger--open' : ''}`}
              onClick={handleOpenPalette}
              title={`Color del tema: ${activeAccentOption.label}`}
              aria-label="Cambiar color de tema"
              aria-expanded={paletteOpen}
              aria-haspopup="menu"
            >
              <span
                className="ios-accent-trigger__dot"
                style={{ backgroundColor: activeAccentOption.swatch }}
                aria-hidden="true"
              />
            </button>
          </div>

          <div className="module-bar__a11y">
            <button
              ref={a11yTriggerRef}
              type="button"
              className={`ios-a11y-trigger${hasA11yActive ? ' ios-a11y-trigger--active' : ''}`}
              onClick={handleOpenA11y}
              title="Accesibilidad (daltonismo, alto contraste y lectura)"
              aria-label="Opciones de accesibilidad"
              aria-expanded={a11yOpen}
              aria-haspopup="menu"
            >
              <svg className="module-bar__guide-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="5.5" r="2" stroke="currentColor" strokeWidth="1.7" />
                <path
                  d="M5 9.5h14M12 9.5v4.5m0 0-2.5 5.5m2.5-5.5 2.5 5.5"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>

        {paletteOpen && typeof document !== 'undefined'
          ? createPortal(
              <div
                ref={paletteMenuRef}
                className="ios-accent-popover ios-accent-popover--portal"
                style={{ top: `${popoverCoords.top}px`, right: `${popoverCoords.right}px` }}
                role="menu"
                aria-label="Colores del tema"
              >
                {THEME_ACCENTS.map((option) => {
                  const isActive = option.id === themeState.accent
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isActive}
                      aria-label={option.label}
                      title={option.label}
                      className={`ios-accent-bubble${isActive ? ' ios-accent-bubble--active' : ''}${bubblingId === `accent-${option.id}` ? ' ios-bubble-pop' : ''}`}
                      style={{ backgroundColor: option.swatch }}
                      onClick={(event) => handleSelectAccent(option.id, option.swatch, event)}
                    />
                  )
                })}
              </div>,
              document.body,
            )
          : null}

        {a11yOpen && typeof document !== 'undefined'
          ? createPortal(
              <div
                ref={a11yMenuRef}
                className="ios-a11y-popover"
                style={{ top: `${popoverCoords.top}px`, right: `${popoverCoords.right}px` }}
                role="menu"
                aria-label="Opciones de accesibilidad"
              >
                <div className="ios-a11y-popover__header">
                  <span className="ios-a11y-popover__title">Accesibilidad</span>
                  <div className="ios-a11y-segments" role="tablist" aria-label="Categorías de accesibilidad">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={a11yTab === 'vision'}
                      className={`ios-a11y-segment${a11yTab === 'vision' ? ' ios-a11y-segment--active' : ''}`}
                      onClick={() => setA11yTab('vision')}
                    >
                      Visión
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={a11yTab === 'voice'}
                      className={`ios-a11y-segment${a11yTab === 'voice' ? ' ios-a11y-segment--active' : ''}`}
                      onClick={() => setA11yTab('voice')}
                    >
                      Voz
                    </button>
                  </div>
                </div>

                {a11yTab === 'vision' ? (
                  <>
                    <div className="ios-a11y-popover__section">
                      <span className="ios-a11y-popover__label">Daltonismo y contraste</span>
                      {COLOR_VISION_OPTIONS.map((option) => {
                        const checked = a11yState.colorVision === option.id
                        return (
                          <button
                            key={option.id}
                            type="button"
                            role="menuitemradio"
                            aria-checked={checked}
                            className={`ios-a11y-option${checked ? ' ios-a11y-option--active' : ''}`}
                            onClick={() => applyAccessibility({ colorVision: option.id })}
                          >
                            <span className="ios-a11y-option__name">{option.label}</span>
                            <span className="ios-a11y-option__desc">{option.description}</span>
                          </button>
                        )
                      })}
                    </div>
                    <div className="ios-a11y-popover__section">
                      <span className="ios-a11y-popover__label">Lectura y movimiento</span>
                      <button
                        type="button"
                        role="menuitemcheckbox"
                        aria-checked={a11yState.underlineLinks}
                        className={`ios-a11y-toggle${a11yState.underlineLinks ? ' ios-a11y-toggle--on' : ''}`}
                        onClick={() => applyAccessibility({ underlineLinks: !a11yState.underlineLinks })}
                      >
                        <span>Subrayar enlaces</span>
                        <span className="ios-a11y-pill" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        role="menuitemcheckbox"
                        aria-checked={a11yState.largeText}
                        className={`ios-a11y-toggle${a11yState.largeText ? ' ios-a11y-toggle--on' : ''}`}
                        onClick={() => applyAccessibility({ largeText: !a11yState.largeText })}
                      >
                        <span>Texto más grande</span>
                        <span className="ios-a11y-pill" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        role="menuitemcheckbox"
                        aria-checked={a11yState.reduceMotion}
                        className={`ios-a11y-toggle${a11yState.reduceMotion ? ' ios-a11y-toggle--on' : ''}`}
                        onClick={() => applyAccessibility({ reduceMotion: !a11yState.reduceMotion })}
                      >
                        <span>Reducir animaciones</span>
                        <span className="ios-a11y-pill" aria-hidden="true" />
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="ios-a11y-popover__section">
                    <span className="ios-a11y-popover__label">Lector por voz (TalkBack)</span>
                    <button
                      type="button"
                      role="menuitemcheckbox"
                      aria-checked={a11yState.talkback}
                      className={`ios-a11y-toggle${a11yState.talkback ? ' ios-a11y-toggle--on' : ''}`}
                      onClick={() => applyAccessibility({ talkback: !a11yState.talkback })}
                    >
                      <span>Activar voz al tocar o enfocar</span>
                      <span className="ios-a11y-pill" aria-hidden="true" />
                    </button>

                    <span className="ios-a11y-popover__label">Velocidad de voz</span>
                    <div className="ios-a11y-rates" role="group" aria-label="Velocidad de voz">
                      {[
                        { label: 'Lenta', value: 0.85 },
                        { label: 'Normal', value: 1 },
                        { label: 'Rápida', value: 1.25 },
                      ].map((speed) => (
                        <button
                          key={speed.label}
                          type="button"
                          className={`ios-a11y-rate-btn${a11yState.speechRate === speed.value ? ' ios-a11y-rate-btn--active' : ''}`}
                          onClick={() => applyAccessibility({ speechRate: speed.value })}
                        >
                          {speed.label}
                        </button>
                      ))}
                    </div>

                    <div className="ios-a11y-voice-actions">
                      <button
                        type="button"
                        className="ios-a11y-voice-btn ios-a11y-voice-btn--primary"
                        onClick={readCurrentScreen}
                      >
                        Leer pantalla
                      </button>
                      <button
                        type="button"
                        className="ios-a11y-voice-btn"
                        onClick={stopSpeaking}
                      >
                        Detener
                      </button>
                    </div>
                  </div>
                )}
              </div>,
              document.body,
            )
          : null}

        {ripple && typeof document !== 'undefined'
          ? createPortal(
              <span
                key={ripple.key}
                className="ios-theme-ripple"
                style={{ left: `${ripple.x}px`, top: `${ripple.y}px`, backgroundColor: ripple.color }}
                aria-hidden="true"
              />,
              document.body,
            )
          : null}

        {showGlobalSearch ? (
          <button
            type="button"
            className="module-bar__search-btn"
            onClick={() => {
              setPaletteOpen(false)
              setA11yOpen(false)
              setSearchOpen(true)
            }}
            title="Buscar módulos, submódulos o configuraciones"
            aria-label="Buscar en el sistema"
          >
            <svg className="module-bar__search-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M11 19a8 8 0 1 1 5.29-14l.01.01A8 8 0 0 1 11 19Zm10 2-4.35-4.35"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
          </button>
        ) : null}

        <div
          className="module-bar__org module-bar__org--compact"
          aria-label={`Organización actual: ${organizationName}`}
          title={`${organizationName}${resolvedRuc ? ` · RUC ${resolvedRuc}` : ''} · ${statusLabel}`}
        >
          {orgLogo ? (
            <img src={orgLogo} alt="" className="module-bar__org-logo" aria-hidden="true" />
          ) : null}
          <span className="module-bar__org-name">{organizationName}</span>
          {resolvedRuc ? <span className="module-bar__sr-only">RUC {resolvedRuc}</span> : null}
          <span
            className="module-bar__status"
            role="status"
            aria-live="polite"
            aria-label={`Estado de conexión: ${statusLabel}`}
          >
            <span
              className={`module-bar__status-dot ${isOnline ? 'module-bar__status-dot--online' : 'module-bar__status-dot--offline'}`}
              aria-hidden="true"
            />
            <span className="module-bar__sr-only">{statusLabel}</span>
          </span>
        </div>
          </div>
        </>
      )}
      {!isMobile && guideOpen ? (
        <ModuleGuideModal
          pathname={currentPath}
          voiceNarrated={guideVoiceMode}
          onClose={() => setGuideOpen(false)}
        />
      ) : null}
    </header>
  )
}
