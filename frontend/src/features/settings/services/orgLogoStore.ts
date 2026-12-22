// SOLID: SRP — SINCRONIZA EL LOGOTIPO DE LA ORGANIZACIÓN CON EL FAVICON, SIDEBAR Y NAVBAR.

const LOGO_STORAGE_PREFIX = 'erp.org.logo.'
const ACTIVE_LOGO_KEY = 'erp.org.logo.active'
const listeners = new Set<(logoUrl: string | null) => void>()
let memoryLogo: string | null = null

function extractMimeType(dataUrl: string): string {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);/.exec(dataUrl)
  return match?.[1] ?? 'image/png'
}

export function applyFavicon(dataUrl: string | null): void {
  if (typeof document === 'undefined' || !dataUrl || !dataUrl.startsWith('data:image/')) return
  const mimeType = extractMimeType(dataUrl)
  document.head.querySelectorAll("link[rel~='icon']").forEach((el) => el.remove())

  const icon = document.createElement('link')
  icon.rel = 'icon'
  icon.type = mimeType
  icon.href = dataUrl
  document.head.appendChild(icon)

  const shortcut = document.createElement('link')
  shortcut.rel = 'shortcut icon'
  shortcut.type = mimeType
  shortcut.href = dataUrl
  document.head.appendChild(shortcut)
}

export function readOrgLogo(orgCode?: string): string | null {
  if (memoryLogo) return memoryLogo
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    let raw =
      (orgCode ? window.localStorage.getItem(`${LOGO_STORAGE_PREFIX}${orgCode}`) : null) ??
      window.localStorage.getItem(ACTIVE_LOGO_KEY)

    if (!raw) {
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i)
        if (key && key.startsWith(LOGO_STORAGE_PREFIX)) {
          const candidate = window.localStorage.getItem(key)
          if (candidate && candidate.startsWith('data:image/')) {
            raw = candidate
            break
          }
        }
      }
    }

    if (raw && raw.startsWith('data:image/')) {
      memoryLogo = raw
      return raw
    }
    return null
  } catch {
    return memoryLogo
  }
}

export function saveOrgLogo(orgCode: string, dataUrl: string | null): void {
  memoryLogo = dataUrl && dataUrl.startsWith('data:image/') ? dataUrl : null
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const key = `${LOGO_STORAGE_PREFIX}${orgCode}`
      if (!memoryLogo) {
        window.localStorage.removeItem(key)
        window.localStorage.removeItem(ACTIVE_LOGO_KEY)
      } else {
        window.localStorage.setItem(ACTIVE_LOGO_KEY, memoryLogo)
        window.localStorage.setItem(key, memoryLogo)
      }
    }
  } catch {
    // Si localStorage excede cuota, se mantiene activo en memoria para la sesión actual
  }
  if (memoryLogo) {
    applyFavicon(memoryLogo)
  }
  listeners.forEach((listener) => listener(memoryLogo))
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
