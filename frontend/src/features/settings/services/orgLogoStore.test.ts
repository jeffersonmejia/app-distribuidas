import { beforeEach, describe, expect, it, vi } from 'vitest'
import { readOrgLogo, saveOrgLogo, subscribeOrgLogo } from './orgLogoStore'

describe('orgLogoStore', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.head.querySelectorAll("link[rel~='icon']").forEach((el) => el.remove())
  })

  it('persiste logo, actualiza favicon automáticamente y notifica al sidebar/navbar', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeOrgLogo(listener)
    const dataUrl = 'data:image/png;base64,iVBORw0KGgo='

    saveOrgLogo('ORG-001', dataUrl)

    expect(readOrgLogo('ORG-001')).toBe(dataUrl)
    expect(readOrgLogo()).toBe(dataUrl)
    expect(listener).toHaveBeenCalledWith(dataUrl)

    const favicon = document.querySelector<HTMLLinkElement>("link[rel~='icon']")
    expect(favicon?.href).toBe(dataUrl)

    unsubscribe()
  })
})
