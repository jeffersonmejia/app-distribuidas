// SOLID: SRP — GESTIONA EL TEMA GLOBAL (CLARO/OSCURO) Y LO PERSISTE EN LA BASE DE DATOS POR ACTOR.

import { apiFetch } from '../../../lib/http'
import { getAuthSession } from '../../../lib/sessionStore'

export type AppTheme = 'light' | 'dark'

const THEME_STORAGE_KEY = 'erp.ui.theme'
const listeners = new Set<(theme: AppTheme) => void>()

function readCachedTheme(): AppTheme {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
      if (stored === 'dark' || stored === 'light') return stored
    }
  } catch {
    // Ignore storage errors
  }
  return 'light'
}

let currentTheme: AppTheme = readCachedTheme()

export function getCurrentTheme(): AppTheme {
  return currentTheme
}

export function applyTheme(theme: AppTheme): void {
  currentTheme = theme
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    }
  } catch {
    // Ignore storage errors
  }
  listeners.forEach((listener) => listener(theme))
}

export function subscribeTheme(listener: (theme: AppTheme) => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export async function loadThemePreference(): Promise<AppTheme> {
  applyTheme(currentTheme)
  if (!getAuthSession().accessToken) {
    return currentTheme
  }
  try {
    const response = await apiFetch('/api/v1/identity/preferences', {
      method: 'GET',
      includeTenant: false,
    })
    if (!response.ok) return currentTheme
    const data = (await response.json()) as { theme?: string }
    const resolved: AppTheme = data.theme === 'dark' ? 'dark' : 'light'
    applyTheme(resolved)
    return resolved
  } catch {
    return currentTheme
  }
}

export async function saveThemePreference(theme: AppTheme): Promise<AppTheme> {
  applyTheme(theme)
  if (!getAuthSession().accessToken) {
    return theme
  }
  try {
    const response = await apiFetch('/api/v1/identity/preferences', {
      method: 'PUT',
      includeTenant: false,
      body: JSON.stringify({ theme }),
    })
    if (response.ok) {
      const data = (await response.json()) as { theme?: string }
      const resolved: AppTheme = data.theme === 'dark' ? 'dark' : 'light'
      applyTheme(resolved)
      return resolved
    }
  } catch {
    // Mantener tema aplicado localmente si falla la red
  }
  return theme
}

applyTheme(currentTheme)
