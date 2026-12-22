import { describe, it, expect, afterEach, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { isMobileViewport, MOBILE_VIEWPORT_MAX_WIDTH, useIsMobileViewport } from './useIsMobileViewport'

describe('useIsMobileViewport', () => {
  const originalInnerWidth = window.innerWidth
  const originalMatchMedia = window.matchMedia

  afterEach(() => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: originalInnerWidth })
    Object.defineProperty(window, 'matchMedia', { writable: true, configurable: true, value: originalMatchMedia })
    vi.restoreAllMocks()
  })

  it('detecta móvil usando innerWidth cuando matchMedia no está disponible', () => {
    Object.defineProperty(window, 'matchMedia', { writable: true, configurable: true, value: undefined })
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: MOBILE_VIEWPORT_MAX_WIDTH })
    expect(isMobileViewport()).toBe(true)

    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: MOBILE_VIEWPORT_MAX_WIDTH + 1 })
    expect(isMobileViewport()).toBe(false)
  })

  it('responde de forma reactiva a cambios de matchMedia y resize', () => {
    let matches = false
    const listeners = new Set<() => void>()
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation(() => ({
        get matches() {
          return matches
        },
        addEventListener: (_event: string, cb: () => void) => listeners.add(cb),
        removeEventListener: (_event: string, cb: () => void) => listeners.delete(cb),
      })),
    })

    const { result, unmount } = renderHook(() => useIsMobileViewport())
    expect(result.current).toBe(false)

    act(() => {
      matches = true
      listeners.forEach((cb) => cb())
    })
    expect(result.current).toBe(true)

    unmount()
    expect(listeners.size).toBe(0)
  })
})
