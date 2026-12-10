// SOLID: SRP — ADMINISTRA LA CARGA, ACTUALIZACIÓN Y SINCRONIZACIÓN DE DATOS ORGANIZACIONALES.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSession } from '../../identity/hooks/useSession'
import { getSettingsRepository, SettingsApiError, type SettingsRepository } from '../services'
import type { OrganizationSettings, OrganizationSettingsInput } from '../types'

type Listener = (settings: OrganizationSettings) => void
const listeners = new Set<Listener>()

function broadcastSettingsUpdate(settings: OrganizationSettings): void {
  for (const listener of listeners) {
    listener(settings)
  }
}

export interface UseOrganizationSettingsResult {
  settings: OrganizationSettings | null
  isLoading: boolean
  error: string | null
  reload: () => void
  save: (input: OrganizationSettingsInput) => Promise<OrganizationSettings>
}

export function useOrganizationSettings(repository?: SettingsRepository): UseOrganizationSettingsResult {
  const { tenant } = useSession()
  const tenantId = tenant?.id
  const repo = useMemo(() => {
    void tenantId
    return repository ?? getSettingsRepository()
  }, [repository, tenantId])

  const [settings, setSettings] = useState<OrganizationSettings | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    let ignore = false

    repo
      .getOrganizationSettings()
      .then((data) => {
        if (!ignore) {
          setSettings(data)
          setError(null)
          setIsLoading(false)
        }
      })
      .catch((err) => {
        if (!ignore) {
          const msg =
            err instanceof SettingsApiError && err.kind === 'service_unavailable'
              ? err.message
              : err instanceof Error
                ? err.message
                : 'No se pudo cargar la configuración de la organización.'
          setError(msg)
          setIsLoading(false)
        }
      })

    return () => {
      ignore = true
    }
  }, [repo, reloadTick])

  useEffect(() => {
    if (repository) return undefined
    const handleExternalUpdate: Listener = (updated) => {
      setSettings(updated)
    }
    listeners.add(handleExternalUpdate)
    return () => {
      listeners.delete(handleExternalUpdate)
    }
  }, [repository])

  const reload = useCallback(() => {
    setIsLoading(true)
    setError(null)
    setReloadTick((t) => t + 1)
  }, [])

  const save = useCallback(
    async (input: OrganizationSettingsInput): Promise<OrganizationSettings> => {
      const updated = await repo.updateOrganizationSettings(input)
      setSettings(updated)
      setError(null)
      if (!repository) {
        broadcastSettingsUpdate(updated)
      }
      return updated
    },
    [repo, repository],
  )

  return { settings, isLoading, error, reload, save }
}
