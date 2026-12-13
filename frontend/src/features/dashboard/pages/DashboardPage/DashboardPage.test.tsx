import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DashboardPage } from './DashboardPage'
import { setDashboardSection } from '../../state/dashboardSectionStore'
import { TopBar } from '../../../../components/navigation/TopBar/TopBar'
import type { DashboardRepositories } from '../../hooks'
import type { CustomerRepository } from '../../../crm/services'
import type { InventoryRepository } from '../../../inventory/services'
import type { Product } from '../../../inventory/types/product'
import { PosApiError, type PosRepository } from '../../../pos/services'
import type { ProjectRepository } from '../../../projects/services'
import type { Task } from '../../../projects/types/project'
import type { Sale, SaleMetrics } from '../../../pos/types/sale'
import type { MarketingRepository } from '../../../marketing/services'
import type { AccountingRepository } from '../../../accounting/services'
import { formatMoney } from '../../../../utils/formatMoney'
import { cleanupSessionTestState, renderWithProviders } from '../../../../test/renderWithProviders'

function createMockRepos(): DashboardRepositories {
  const crm: CustomerRepository = {
    list: vi.fn(),
    create: vi.fn(),
    setStatus: vi.fn(),
    getMetrics: vi.fn(async () => ({
      totalClientes: 12,
      activos: 9,
      inactivos: 3,
      nuevosEsteMes: 2,
    })),
  }

  const inventory: InventoryRepository = {
    list: vi.fn(async () => {
      const items: Product[] = [
        {
          id: 'p1',
          name: 'Cemento Portland',
          sku: 'MAT-001',
          unit: 'saco',
          category: 'Materiales',
          purchasePriceCents: 700,
          sellingPriceCents: 950,
          stock: 4,
          minStock: 10,
          status: 'low',
          createdAt: '2026-11-01T00:00:00Z',
          updatedAt: '2026-11-01T00:00:00Z',
        },
        {
          id: 'p2',
          name: 'Taladro Percutor',
          sku: 'HER-002',
          unit: 'und',
          category: 'Herramientas',
          purchasePriceCents: 8000,
          sellingPriceCents: 11000,
          stock: 2,
          minStock: 5,
          status: 'low',
          createdAt: '2026-11-01T00:00:00Z',
          updatedAt: '2026-11-01T00:00:00Z',
        },
      ]
      return { items, page: 0, size: 5, hasNext: false }
    }),
    create: vi.fn(),
    getMetrics: vi.fn(async () => ({
      totalProducts: 14,
      lowStockCount: 3,
      totalInventoryValueCents: 1250000,
    })),
  }

  const pos: PosRepository = {
    list: vi.fn(async () => {
      const sale: Sale = {
        id: 's1',
        receiptNumber: '001-001-000000101',
        type: 'Factura Electrónica',
        customerName: 'Constructora del Austro Cía.',
        customerIdentification: '0190876543001',
        issuedAt: '2026-11-18',
        paymentMethod: 'Transferencia bancaria',
        status: 'paid',
        lines: [],
        subtotal0Cents: 0,
        subtotalGravadoCents: 10000,
        discountCents: 0,
        ivaCents: 1500,
        totalCents: 11500,
      }
      return { items: [sale], page: 0, size: 5, hasNext: false }
    }),
    getById: vi.fn(),
    createSale: vi.fn(),
    getMetrics: vi.fn(async (): Promise<SaleMetrics> => ({
      totalSalesThisMonthCents: 452000,
      pendingCents: 84500,
      overdueCents: 12000,
      countByStatus: { paid: 5, pending: 2, overdue: 1, confirmed: 0 },
    })),
  }

  const projects: ProjectRepository = {
    list: vi.fn(async () => ({
      items: [
        {
          id: 'prj-1',
          name: 'Implementación ERP Norte',
          description: null,
          startDate: '2026-11-01',
          endDate: '2026-12-15',
          createdAt: '2026-11-01T00:00:00Z',
          updatedAt: '2026-11-01T00:00:00Z',
        },
      ],
      page: 0,
      size: 5,
      hasNext: false,
    })),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    listTasks: vi.fn(async () => {
      const items: Task[] = [
        {
          id: 'tsk-1',
          projectId: 'prj-1',
          title: 'Configurar catálogo',
          description: null,
          assigneeId: null,
          priority: 'HIGH',
          dueDate: null,
          status: 'COMPLETED',
          createdAt: '2026-11-01T00:00:00Z',
          updatedAt: '2026-11-01T00:00:00Z',
        },
        {
          id: 'tsk-2',
          projectId: 'prj-1',
          title: 'Migrar saldos',
          description: null,
          assigneeId: null,
          priority: 'MEDIUM',
          dueDate: null,
          status: 'IN_PROGRESS',
          createdAt: '2026-11-01T00:00:00Z',
          updatedAt: '2026-11-01T00:00:00Z',
        },
      ]
      return { items, page: 0, size: 5, hasNext: false }
    }),
    createTask: vi.fn(),
    updateTaskStatus: vi.fn(),
  }

  const marketing: MarketingRepository = {
    listCampaigns: vi.fn(),
    getCampaign: vi.fn(),
    createCampaign: vi.fn(),
    updateStatus: vi.fn(),
    listContacts: vi.fn(),
    setConsent: vi.fn(),
    registerUnsubscribe: vi.fn(),
    sendManual: vi.fn(),
    getMetrics: vi.fn(async () => ({
      total: 6,
      active: 1,
      contacts: 5,
      sentToday: 4,
    })),
  }

  const accounting: AccountingRepository = {
    listEntries: vi.fn(),
    getEntry: vi.fn(),
    getSummary: vi.fn(async () => ({
      totalEntries: 8,
      totalDebitCents: 643800,
      totalCreditCents: 643800,
      pendingEntries: 2,
    })),
  }

  return { crm, inventory, pos, projects, marketing, accounting }
}

describe('DashboardPage', () => {
  beforeEach(() => {
    cleanupSessionTestState()
    setDashboardSection('analytics')
  })

  afterEach(() => {
    cleanupSessionTestState()
  })

  it('muestra el encabezado con el nombre de la organización y subsecciones navegables tipo tabs', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <>
        <TopBar currentPath="/" />
        <DashboardPage repositories={createMockRepos()} />
      </>,
      { initialPath: '/' },
    )

    expect(screen.getByRole('heading', { level: 1, name: 'Panel general' })).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.getAllByText(/Andina Importaciones S\.A\./i).length).toBeGreaterThanOrEqual(1)
    })

    expect(screen.getByRole('region', { name: 'Analítica para toma de decisiones' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Diagrama de línea/i })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Diagrama de barras verticales/i })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Gráfico circular/i })).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Indicadores' }))
    const kpis = screen.getByRole('region', { name: 'Indicadores clave del negocio' })
    await waitFor(() => {
      expect(within(kpis).getByText(formatMoney(452000))).toBeInTheDocument()
      expect(within(kpis).getByText(formatMoney(84500))).toBeInTheDocument()
      expect(within(kpis).getByText('9')).toBeInTheDocument()
      expect(within(kpis).getByText('3')).toBeInTheDocument()
    })

    await user.click(screen.getByRole('tab', { name: 'Operaciones' }))
    await waitFor(() => {
      expect(screen.getByText('001-001-000000101')).toBeInTheDocument()
      expect(screen.getByText('Cemento Portland')).toBeInTheDocument()
    })
    expect(screen.getByRole('link', { name: 'Ver todas' })).toHaveAttribute('href', '/pos')
    expect(screen.getByRole('link', { name: 'Ver inventario' })).toHaveAttribute('href', '/inventory')

    await user.click(screen.getByRole('tab', { name: 'Gestión y Finanzas' }))
    await waitFor(() => {
      expect(screen.getByText('Implementación ERP Norte')).toBeInTheDocument()
      expect(screen.getByText('50%')).toBeInTheDocument()
      expect(screen.getByText('4/20')).toBeInTheDocument()
      expect(screen.getByText(formatMoney(643800))).toBeInTheDocument()
    })
    expect(screen.getByRole('link', { name: 'Ver proyectos' })).toHaveAttribute('href', '/projects')
    expect(screen.getByRole('link', { name: 'Ver campañas' })).toHaveAttribute('href', '/marketing')
    expect(screen.getByRole('link', { name: 'Ver libro diario' })).toHaveAttribute('href', '/accounting')
  })

  it('aísla fallos por módulo: un error en ventas muestra error seguro sin tumbar los demás bloques', async () => {
    const user = userEvent.setup()
    const repos = createMockRepos()
    repos.pos = {
      list: vi.fn().mockRejectedValue(new PosApiError('Servicio de ventas en backend no disponible todavía.', 'service_unavailable')),
      getById: vi.fn(),
      createSale: vi.fn(),
      getMetrics: vi.fn().mockRejectedValue(new PosApiError('Servicio de ventas en backend no disponible todavía.', 'service_unavailable')),
    }

    renderWithProviders(
      <>
        <TopBar currentPath="/" />
        <DashboardPage repositories={repos} />
      </>,
      { initialPath: '/' },
    )
    await user.click(screen.getByRole('tab', { name: 'Operaciones' }))
    await waitFor(() => {
      expect(screen.getByText('Ventas no disponible')).toBeInTheDocument()
      expect(screen.getByText('Cemento Portland')).toBeInTheDocument()
    })

    await user.click(screen.getByRole('tab', { name: 'Gestión y Finanzas' }))
    await waitFor(() => {
      expect(screen.getByText('Implementación ERP Norte')).toBeInTheDocument()
      expect(screen.getByText('4/20')).toBeInTheDocument()
      expect(screen.getByText(formatMoney(643800))).toBeInTheDocument()
    })
  })
})
