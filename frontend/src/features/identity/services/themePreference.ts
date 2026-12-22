// SOLID: SRP — GESTIONA TEMA GLOBAL (CLARO/OSCURO MATE) Y COLOR DE ACENTO, PERSISTIÉNDOLOS EN BD POR ACTOR.

import { apiFetch } from '../../../lib/http'
import { getAuthSession } from '../../../lib/sessionStore'

export type AppTheme = 'light' | 'dark'
export type AppAccent = 'blue' | 'indigo' | 'emerald' | 'rose' | 'amber' | 'violet'

export interface ThemeState {
  theme: AppTheme
  accent: AppAccent
}

export interface AccentOption {
  id: AppAccent
  label: string
  swatch: string
}

export const THEME_ACCENTS: AccentOption[] = [
  { id: 'blue', label: 'Azul Apple', swatch: '#007AFF' },
  { id: 'indigo', label: 'Índigo', swatch: '#5856D6' },
  { id: 'emerald', label: 'Esmeralda', swatch: '#30D158' },
  { id: 'rose', label: 'Coral', swatch: '#FF375F' },
  { id: 'amber', label: 'Ámbar', swatch: '#FF9F0A' },
  { id: 'violet', label: 'Violeta', swatch: '#AF52DE' },
]

const VALID_ACCENTS = new Set<string>(THEME_ACCENTS.map((a) => a.id))
const THEME_STORAGE_KEY = 'erp.ui.theme'
const ACCENT_STORAGE_KEY = 'erp.ui.accent'
const listeners = new Set<(state: ThemeState) => void>()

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

let currentState: ThemeState = readCachedState()

export function getCurrentThemeState(): ThemeState {
  return currentState
}

export function getCurrentTheme(): AppTheme {
  return currentState.theme
}

export function getCurrentAccent(): AppAccent {
  return currentState.accent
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

export function subscribeTheme(listener: (state: ThemeState) => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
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
