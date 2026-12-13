// SOLID: SRP — ESTADO LIGERO PARA SINCRONIZAR LA SUBSECCIÓN ACTIVA DEL RESUMEN ENTRE NAVBAR Y DASHBOARD.

import { useSyncExternalStore } from 'react'

export type DashboardSectionId = 'kpis' | 'operations' | 'management' | 'all'

export const DASHBOARD_SECTIONS: { id: DashboardSectionId; label: string }[] = [
  { id: 'kpis', label: 'Indicadores' },
  { id: 'operations', label: 'Operaciones' },
  { id: 'management', label: 'Gestión y Finanzas' },
  { id: 'all', label: 'Vista completa' },
]

let activeSection: DashboardSectionId = 'kpis'
const listeners = new Set<() => void>()

export function getDashboardSection(): DashboardSectionId {
  return activeSection
}

export function setDashboardSection(next: DashboardSectionId): void {
  if (activeSection === next) return
  activeSection = next
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useDashboardSection(): [DashboardSectionId, (next: DashboardSectionId) => void] {
  const current = useSyncExternalStore(subscribe, getDashboardSection, getDashboardSection)
  return [current, setDashboardSection]
}
