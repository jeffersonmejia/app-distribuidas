// SOLID: SRP — SINCRONIZA EL LOGOTIPO DE LA ORGANIZACIÓN CON EL FAVICON Y EL SIDEBAR/NAVBAR.

const LOGO_STORAGE_PREFIX = 'erp.org.logo.'
const ACTIVE_LOGO_KEY = 'erp.org.logo.active'
const listeners = new Set<(logoUrl: string | null) => void>()

export function applyFavicon(dataUrl: string | null): void {
  if (typeof document === 'undefined' || !dataUrl || !dataUrl.startsWith('data:image/')) return
  let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']")
  if (!link) {
    link = document.createElement('link')
    link.rel = 'icon'
    document.head.appendChild(link)
  }
  link.href = dataUrl
}

export function readOrgLogo(orgCode?: string): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    const raw =
      (orgCode ? window.localStorage.getItem(`${LOGO_STORAGE_PREFIX}${orgCode}`) : null) ??
      window.localStorage.getItem(ACTIVE_LOGO_KEY)
    return raw && raw.startsWith('data:image/') ? raw : null
  } catch {
    return null
  }
}

export function saveOrgLogo(orgCode: string, dataUrl: string | null): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const key = `${LOGO_STORAGE_PREFIX}${orgCode}`
      if (!dataUrl) {
        window.localStorage.removeItem(key)
        window.localStorage.removeItem(ACTIVE_LOGO_KEY)
      } else {
        window.localStorage.setItem(key, dataUrl)
        window.localStorage.setItem(ACTIVE_LOGO_KEY, dataUrl)
      }
    }
  } catch {
    // Ignorar límites de almacenamiento
  }
  if (dataUrl) {
    applyFavicon(dataUrl)
  }
  listeners.forEach((listener) => listener(dataUrl))
}

export function subscribeOrgLogo(listener: (logoUrl: string | null) => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const initialLogo = readOrgLogo()
if (initialLogo) {
  applyFavicon(initialLogo)
}
