// SOLID: SRP — DETECTA DE FORMA REACTIVA SI EL VIEWPORT CORRESPONDE A VERSIÓN MÓVIL.
import { useEffect, useState } from 'react'

export const MOBILE_VIEWPORT_MAX_WIDTH = 899
const MOBILE_MEDIA_QUERY = `(max-width: ${MOBILE_VIEWPORT_MAX_WIDTH}px)`

export function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false
  if (typeof window.matchMedia === 'function') {
    const mql = window.matchMedia(MOBILE_MEDIA_QUERY)
    if (mql && typeof mql.matches === 'boolean') {
      return mql.matches
    }
  }
  return window.innerWidth <= MOBILE_VIEWPORT_MAX_WIDTH
}

export function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(isMobileViewport)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const sync = () => setIsMobile(isMobileViewport())
    sync()

    const mql = typeof window.matchMedia === 'function' ? window.matchMedia(MOBILE_MEDIA_QUERY) : null
    if (mql && typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', sync)
      window.addEventListener('resize', sync)
      return () => {
        mql.removeEventListener('change', sync)
        window.removeEventListener('resize', sync)
      }
    }

    window.addEventListener('resize', sync)
    return () => {
      window.removeEventListener('resize', sync)
    }
  }, [])

  return isMobile
}
