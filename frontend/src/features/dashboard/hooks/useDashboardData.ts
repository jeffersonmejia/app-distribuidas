// SOLID: SRP — HOOK DE CARGA INDEPENDIENTE POR MÓDULO PARA EL PANEL GENERAL.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSession } from '../../identity/hooks/useSession'
import { getCustomerRepository, type CustomerRepository } from '../../crm/services'
import { getInventoryRepository, type InventoryRepository } from '../../inventory/services'
import { getPosRepository, type PosRepository } from '../../pos/services'
import { getAuthSession } from '../../../lib/sessionStore'
import { isPathIncludedInPlan } from '../../billing/utils/planAccess'
import { getProjectRepository, type ProjectRepository } from '../../projects/services'
import { getMarketingRepository, type MarketingRepository } from '../../marketing/services'
import { getAccountingRepository, type AccountingRepository } from '../../accounting/services'
import { getProjectProgress } from '../../projects/utils/projectFormat'
import type { Product } from '../../inventory/types/product'
import type { Sale } from '../../pos/types/sale'
import type { Project, ProjectProgress } from '../../projects/types/project'
import type { MarketingMetrics } from '../../marketing/types/marketing'
import type { AccountingSummary } from '../../accounting/types/accounting'

export type SliceStatus = 'loading' | 'success' | 'error'

export interface DashboardSlice<T> {
  status: SliceStatus
  data: T | null
  error: string | null
}

export interface CrmDashboardData {
  activeCustomers: number
  totalCustomers: number
}

export interface InventoryDashboardData {
  lowStockCount: number
  totalProducts: number
  criticalProducts: Product[]
}

export interface PosDashboardData {
  totalSalesThisMonthCents: number
  pendingCents: number
  pendingCount: number
  recentSales: Sale[]
}

export interface ProjectProgressItem {
  project: Project
  progress: ProjectProgress
}

export interface ProjectsDashboardData {
  items: ProjectProgressItem[]
}

export interface DashboardDataState {
  crm: DashboardSlice<CrmDashboardData>
  inventory: DashboardSlice<InventoryDashboardData>
  pos: DashboardSlice<PosDashboardData>
  projects: DashboardSlice<ProjectsDashboardData>
  marketing: DashboardSlice<MarketingMetrics>
  accounting: DashboardSlice<AccountingSummary>
}

export interface DashboardRepositories {
  crm?: CustomerRepository
  inventory?: InventoryRepository
  pos?: PosRepository
  projects?: ProjectRepository
  marketing?: MarketingRepository
  accounting?: AccountingRepository
}

function loadingSlice<T>(): DashboardSlice<T> {
  return { status: 'loading', data: null, error: null }
}

function initialState(): DashboardDataState {
  return {
    crm: loadingSlice(),
    inventory: loadingSlice(),
    pos: loadingSlice(),
    projects: loadingSlice(),
    marketing: loadingSlice(),
    accounting: loadingSlice(),
  }
}

function toSafeModuleError(err: unknown, moduleLabel: string): string {
  if (err instanceof Error) {
    const lower = err.message.toLowerCase()
    if (lower.includes('no disponible')) {
      return err.message
    }
  }
  return `No se pudo cargar ${moduleLabel}. Intenta nuevamente.`
}

async function fetchCrmData(repo: CustomerRepository): Promise<CrmDashboardData> {
  if (repo.getMetrics) {
    const metrics = await repo.getMetrics()
    return {
      activeCustomers: metrics.activos,
      totalCustomers: metrics.totalClientes,
    }
  }
  const page = await repo.list({ status: 'ACTIVE' }, 0)
  return {
    activeCustomers: page.items.length,
    totalCustomers: page.items.length,
  }
}

async function fetchInventoryData(repo: InventoryRepository): Promise<InventoryDashboardData> {
  const metricsPromise = repo.getMetrics ? repo.getMetrics() : Promise.resolve(null)
  const collected: Product[] = []
  let page = 0
  let hasNext = true

  while (hasNext && page < 4) {
    const res = await repo.list({}, page)
    collected.push(...res.items)
    hasNext = res.hasNext
    page += 1
  }

  const metrics = await metricsPromise
  const lowItems = collected
    .filter((p) => p.status === 'low' || p.stock <= p.minStock)
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 4)

  return {
    lowStockCount: metrics ? metrics.lowStockCount : lowItems.length,
    totalProducts: metrics ? metrics.totalProducts : collected.length,
    criticalProducts: lowItems,
  }
}

async function fetchPosData(repo: PosRepository): Promise<PosDashboardData> {
  const [salesPage, metrics] = await Promise.all([
    repo.list({}, 0),
    repo.getMetrics ? repo.getMetrics() : Promise.resolve(null),
  ])

  const recentSales = salesPage.items.slice(0, 5)
  const fallbackMonthCents = recentSales.reduce((sum, s) => sum + s.totalCents, 0)
  const fallbackPending = recentSales.filter((s) => s.status === 'pending')

  return {
    totalSalesThisMonthCents: metrics ? metrics.totalSalesThisMonthCents : fallbackMonthCents,
    pendingCents: metrics
      ? metrics.pendingCents
      : fallbackPending.reduce((sum, s) => sum + s.totalCents, 0),
    pendingCount: metrics ? metrics.countByStatus.pending : fallbackPending.length,
    recentSales,
  }
}

async function fetchProjectsData(repo: ProjectRepository): Promise<ProjectsDashboardData> {
  const page = await repo.list({}, 0)
  const topThree = page.items.slice(0, 3)

  const items = await Promise.all(
    topThree.map(async (project) => {
      const tasksPage = await repo.listTasks(project.id, '', 0)
      return {
        project,
        progress: getProjectProgress(tasksPage.items),
      }
    }),
  )

  return { items }
}

async function fetchMarketingData(repo: MarketingRepository): Promise<MarketingMetrics> {
  if (repo.getMetrics) {
    return repo.getMetrics()
  }
  const page = await repo.listCampaigns({}, 0)
  return {
    total: page.items.length,
    active: page.items.filter((c) => c.status === 'ACTIVE').length,
    contacts: 0,
    sentToday: 0,
  }
}

async function fetchAccountingData(repo: AccountingRepository): Promise<AccountingSummary> {
  return repo.getSummary()
}

export function useDashboardData(repositories?: DashboardRepositories) {
  const { tenant } = useSession()
  const tenantId = tenant?.id

  const repos = useMemo(() => {
    void tenantId
    return {
      crm: repositories?.crm ?? getCustomerRepository(),
      inventory: repositories?.inventory ?? getInventoryRepository(),
      pos: repositories?.pos ?? getPosRepository(),
      projects: repositories?.projects ?? getProjectRepository(),
      marketing: repositories?.marketing ?? getMarketingRepository(),
      accounting: repositories?.accounting ?? getAccountingRepository(),
    }
  }, [repositories, tenantId])

  const [state, setState] = useState<DashboardDataState>(initialState)
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    let ignore = false

    function runSlice<K extends keyof DashboardDataState>(
      key: K,
      loader: () => Promise<NonNullable<DashboardDataState[K]['data']>>,
      label: string,
    ) {
      if (!isPathIncludedInPlan(`/${key}`, getAuthSession().permissions)) {
        setState((prev) => ({
          ...prev,
          [key]: { status: 'error', data: null, error: `El módulo de ${label} no está incluido en tu plan.` },
        }))
        return
      }
      loader()
        .then((data) => {
          if (ignore) return
          setState((prev) => ({
            ...prev,
            [key]: { status: 'success', data, error: null },
          }))
        })
        .catch((err) => {
          if (ignore) return
          setState((prev) => ({
            ...prev,
            [key]: { status: 'error', data: null, error: toSafeModuleError(err, label) },
          }))
        })
    }

    runSlice('crm', () => fetchCrmData(repos.crm), 'clientes')
    runSlice('inventory', () => fetchInventoryData(repos.inventory), 'inventario')
    runSlice('pos', () => fetchPosData(repos.pos), 'ventas')
    runSlice('projects', () => fetchProjectsData(repos.projects), 'proyectos')
    runSlice('marketing', () => fetchMarketingData(repos.marketing), 'marketing')
    runSlice('accounting', () => fetchAccountingData(repos.accounting), 'contabilidad')

    return () => {
      ignore = true
    }
  }, [repos, reloadTick])

  const reload = useCallback(() => {
    setState(initialState())
    setReloadTick((t) => t + 1)
  }, [])

  return { data: state, reload }
}
