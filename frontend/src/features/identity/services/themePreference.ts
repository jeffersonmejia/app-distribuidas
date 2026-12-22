// SOLID: SRP — GESTIONA TEMA GLOBAL MATE, PALETA DE 10 ACENTOS APPLE Y ACCESIBILIDAD TIPO GITHUB.

import { apiFetch } from '../../../lib/http'
import { getAuthSession } from '../../../lib/sessionStore'
import { configureTalkback } from './talkbackService'

export type AppTheme = 'light' | 'dark'
export type AppAccent =
  | 'blue'
  | 'indigo'
  | 'violet'
  | 'pink'
  | 'rose'
  | 'orange'
  | 'amber'
  | 'emerald'
  | 'teal'
  | 'graphite'

export type ColorVisionMode = 'none' | 'protanopia' | 'tritanopia' | 'high-contrast'

export interface ThemeState {
  theme: AppTheme
  accent: AppAccent
}

export interface AccessibilityState {
  colorVision: ColorVisionMode
  underlineLinks: boolean
  reduceMotion: boolean
  largeText: boolean
  talkback: boolean
  speechRate: number
}

export interface AccentOption {
  id: AppAccent
  label: string
  swatch: string
}

export const THEME_ACCENTS: AccentOption[] = [
  { id: 'blue', label: 'Azul Apple', swatch: '#007AFF' },
  { id: 'indigo', label: 'Índigo', swatch: '#5856D6' },
  { id: 'violet', label: 'Violeta', swatch: '#AF52DE' },
  { id: 'pink', label: 'Rosa', swatch: '#FF2D55' },
  { id: 'rose', label: 'Coral', swatch: '#E11D48' },
  { id: 'orange', label: 'Naranja', swatch: '#FF6B00' },
  { id: 'amber', label: 'Ámbar', swatch: '#F59E0B' },
  { id: 'emerald', label: 'Esmeralda', swatch: '#30D158' },
  { id: 'teal', label: 'Turquesa', swatch: '#00C7BE' },
  { id: 'graphite', label: 'Grafito', swatch: '#6E6E73' },
]

export const COLOR_VISION_OPTIONS: Array<{ id: ColorVisionMode; label: string; description: string }> = [
  { id: 'none', label: 'Estándar', description: 'Paleta normal del sistema' },
  { id: 'protanopia', label: 'Daltonismo Rojo-Verde', description: 'Protanopía / Deuteranopía (azul y ámbar)' },
  { id: 'tritanopia', label: 'Daltonismo Azul-Amarillo', description: 'Tritanopía (cian y magenta)' },
  { id: 'high-contrast', label: 'Alto contraste', description: 'Bordes y textos reforzados AAA' },
]

const VALID_ACCENTS = new Set<string>(THEME_ACCENTS.map((a) => a.id))
const VALID_VISION = new Set<string>(COLOR_VISION_OPTIONS.map((v) => v.id))
const THEME_STORAGE_KEY = 'erp.ui.theme'
const ACCENT_STORAGE_KEY = 'erp.ui.accent'
const A11Y_STORAGE_KEY = 'erp.ui.a11y'

const listeners = new Set<(state: ThemeState) => void>()
const a11yListeners = new Set<(state: AccessibilityState) => void>()

function normalizeAccent(value: string | null | undefined): AppAccent {
  return value && VALID_ACCENTS.has(value) ? (value as AppAccent) : 'blue'
}

function readCachedState(): ThemeState {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY)
      const storedAccent = window.localStorage.getItem(ACCENT_STORAGE_KEY)
      return {
        theme: storedTheme === 'dark' ? 'dark' : 'light',
        accent: normalizeAccent(storedAccent),
      }
    }
  } catch {
    // Ignore storage errors
  }
  return { theme: 'light', accent: 'blue' }
}

function readCachedA11y(): AccessibilityState {
  const defaults: AccessibilityState = {
    colorVision: 'none',
    underlineLinks: false,
    reduceMotion: false,
    largeText: false,
    talkback: false,
    speechRate: 1,
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(A11Y_STORAGE_KEY)
      if (!raw) return defaults
      const parsed = JSON.parse(raw) as Partial<AccessibilityState>
      return {
        colorVision:
          parsed.colorVision && VALID_VISION.has(parsed.colorVision)
            ? parsed.colorVision
            : 'none',
        underlineLinks: Boolean(parsed.underlineLinks),
        reduceMotion: Boolean(parsed.reduceMotion),
        largeText: Boolean(parsed.largeText),
        talkback: Boolean(parsed.talkback),
        speechRate: typeof parsed.speechRate === 'number' ? parsed.speechRate : 1,
      }
    }
  } catch {
    // Ignore storage errors
  }
  return defaults
}

let currentState: ThemeState = readCachedState()
let currentA11y: AccessibilityState = readCachedA11y()

export function getCurrentThemeState(): ThemeState {
  return currentState
}

export function getCurrentTheme(): AppTheme {
  return currentState.theme
}

export function getCurrentAccent(): AppAccent {
  return currentState.accent
}

export function getAccessibilityState(): AccessibilityState {
  return currentA11y
}

export function applyTheme(theme: AppTheme, accent: AppAccent = currentState.accent): void {
  const safeAccent = normalizeAccent(accent)
  currentState = { theme, accent: safeAccent }
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.accent = safeAccent
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
      window.localStorage.setItem(ACCENT_STORAGE_KEY, safeAccent)
    }
  } catch {
    // Ignore storage errors
  }
  listeners.forEach((listener) => listener(currentState))
}

export function applyAccessibility(next: Partial<AccessibilityState>): AccessibilityState {
  currentA11y = {
    ...currentA11y,
    ...next,
    colorVision:
      next.colorVision && VALID_VISION.has(next.colorVision)
        ? next.colorVision
        : currentA11y.colorVision,
  }
  if (typeof document !== 'undefined') {
    const ds = document.documentElement.dataset
    if (currentA11y.colorVision === 'none') {
      delete ds.colorVision
    } else {
      ds.colorVision = currentA11y.colorVision
    }
    if (currentA11y.underlineLinks) ds.a11yUnderline = 'true'
    else delete ds.a11yUnderline
    if (currentA11y.reduceMotion) ds.a11yMotion = 'reduce'
    else delete ds.a11yMotion
    if (currentA11y.largeText) ds.a11yText = 'large'
    else delete ds.a11yText
  }
  configureTalkback(currentA11y.talkback, currentA11y.speechRate)
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(currentA11y))
    }
  } catch {
    // Ignore storage errors
  }
  a11yListeners.forEach((listener) => listener(currentA11y))
  return currentA11y
}

export function subscribeTheme(listener: (state: ThemeState) => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function subscribeAccessibility(listener: (state: AccessibilityState) => void): () => void {
  a11yListeners.add(listener)
  return () => {
    a11yListeners.delete(listener)
  }
}

export async function loadThemePreference(): Promise<ThemeState> {
  applyTheme(currentState.theme, currentState.accent)
  if (!getAuthSession().accessToken) {
    return currentState
  }
  try {
    const response = await apiFetch('/api/v1/identity/preferences', {
      method: 'GET',
      includeTenant: false,
    })
    if (!response.ok) return currentState
    const data = (await response.json()) as { theme?: string; accent?: string }
    const resolvedTheme: AppTheme = data.theme === 'dark' ? 'dark' : 'light'
    const resolvedAccent = normalizeAccent(data.accent)
    applyTheme(resolvedTheme, resolvedAccent)
    return currentState
  } catch {
    return currentState
  }
}

export async function saveThemePreference(
  theme: AppTheme,
  accent: AppAccent = currentState.accent,
): Promise<ThemeState> {
  const safeAccent = normalizeAccent(accent)
  applyTheme(theme, safeAccent)
  if (!getAuthSession().accessToken) {
    return currentState
  }
  try {
    const response = await apiFetch('/api/v1/identity/preferences', {
      method: 'PUT',
      includeTenant: false,
      body: JSON.stringify({ theme, accent: safeAccent }),
    })
    if (response.ok) {
      const data = (await response.json()) as { theme?: string; accent?: string }
      const resolvedTheme: AppTheme = data.theme === 'dark' ? 'dark' : 'light'
      const resolvedAccent = normalizeAccent(data.accent)
      applyTheme(resolvedTheme, resolvedAccent)
      return currentState
    }
  } catch {
    // Mantener tema aplicado localmente si falla la red
  }
  return currentState
}

applyTheme(currentState.theme, currentState.accent)
applyAccessibility(currentA11y)
