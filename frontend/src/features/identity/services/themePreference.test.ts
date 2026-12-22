import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  applyTheme,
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
    applyTheme('light')
    clearAuthSession()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    clearAuthSession()
  })

  it('aplica tema en documentElement, persiste en localStorage y notifica suscriptores', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeTheme(listener)

    applyTheme('dark')

    expect(getCurrentTheme()).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(window.localStorage.getItem('erp.ui.theme')).toBe('dark')
    expect(listener).toHaveBeenCalledWith('dark')

    unsubscribe()
    applyTheme('light')
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('sin token de sesión no llama al backend y retorna tema actual', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const loaded = await loadThemePreference()
    const saved = await saveThemePreference('dark')

    expect(loaded).toBe('light')
    expect(saved).toBe('dark')
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('con sesión activa carga y guarda la preferencia en /api/v1/identity/preferences', async () => {
    setAuthSession({ accessToken: 'test-token', tenantId: 'tenant-1' })
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ theme: 'dark' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ theme: 'light' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )

    const loaded = await loadThemePreference()
    expect(loaded).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')

    const saved = await saveThemePreference('light')
    expect(saved).toBe('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })
})
