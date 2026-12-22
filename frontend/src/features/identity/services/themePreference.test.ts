import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  applyTheme,
  getCurrentAccent,
  getCurrentTheme,
  loadThemePreference,
  saveThemePreference,
  subscribeTheme,
} from './themePreference'
import { clearAuthSession, setAuthSession } from '../../../lib/sessionStore'

describe('themePreference', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.dataset.theme = 'light'
    document.documentElement.dataset.accent = 'blue'
    applyTheme('light', 'blue')
    clearAuthSession()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    clearAuthSession()
  })

  it('aplica tema mate y color de acento en documentElement, persiste en localStorage y notifica suscriptores', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeTheme(listener)

    applyTheme('dark', 'emerald')

    expect(getCurrentTheme()).toBe('dark')
    expect(getCurrentAccent()).toBe('emerald')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.dataset.accent).toBe('emerald')
    expect(window.localStorage.getItem('erp.ui.theme')).toBe('dark')
    expect(window.localStorage.getItem('erp.ui.accent')).toBe('emerald')
    expect(listener).toHaveBeenCalledWith({ theme: 'dark', accent: 'emerald' })

    unsubscribe()
    applyTheme('light', 'blue')
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('sin token de sesión no llama al backend y retorna el estado actual', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const loaded = await loadThemePreference()
    const saved = await saveThemePreference('dark', 'violet')

    expect(loaded).toEqual({ theme: 'light', accent: 'blue' })
    expect(saved).toEqual({ theme: 'dark', accent: 'violet' })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('con sesión activa carga y guarda tema y acento en /api/v1/identity/preferences', async () => {
    setAuthSession({ accessToken: 'test-token', tenantId: 'tenant-1' })
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ theme: 'dark', accent: 'rose' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ theme: 'light', accent: 'indigo' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )

    const loaded = await loadThemePreference()
    expect(loaded).toEqual({ theme: 'dark', accent: 'rose' })
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.dataset.accent).toBe('rose')

    const saved = await saveThemePreference('light', 'indigo')
    expect(saved).toEqual({ theme: 'light', accent: 'indigo' })
    expect(document.documentElement.dataset.accent).toBe('indigo')
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })
})
