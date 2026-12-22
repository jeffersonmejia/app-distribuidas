import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DashboardPage } from './DashboardPage'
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

function makeSale(index: number, overrides?: Partial<Sale>): Sale {
  return {
    id: `s-${index}`,
    receiptNumber: `001-001-00000010${index}`,
    type: 'Factura Electrónica',
    customerName: `Cliente ${index}`,
    customerIdentification: '0190876543001',
    issuedAt: '2026-11-18',
    paymentMethod: 'Transferencia bancaria',
    status: index % 4 === 0 ? 'overdue' : index % 3 === 0 ? 'confirmed' : index % 2 === 0 ? 'pending' : 'paid',
    lines: [],
    subtotal0Cents: 0,
    subtotalGravadoCents: 10000,
    discountCents: 0,
    ivaCents: 1500,
    totalCents: 11500,
    ...overrides,
  }
}

function makeProduct(index: number): Product {
  return {
    id: `p-${index}`,
    name: index === 1 ? 'Cemento Portland' : `Producto crítico ${index}`,
    sku: `MAT-00${index}`,
    unit: 'saco',
    category: 'Materiales',
    purchasePriceCents: 700,
    sellingPriceCents: 950,
    stock: index,
    minStock: 10,
    status: 'low',
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
  }
}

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
    list: vi.fn(async () => ({
      items: [makeProduct(1), makeProduct(2)],
      page: 0,
      size: 5,
      hasNext: false,
    })),
    create: vi.fn(),
    getMetrics: vi.fn(async () => ({
      totalProducts: 14,
      lowStockCount: 3,
      totalInventoryValueCents: 1250000,
    })),
  }

  const pos: PosRepository = {
    list: vi.fn(async () => ({
      items: [makeSale(1, { customerName: 'Constructora del Austro Cía.' })],
      page: 0,
      size: 5,
      hasNext: false,
    })),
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
  })

  afterEach(() => {
    cleanupSessionTestState()
  })

  it('muestra por defecto la pestaña Analítica con encabezado compacto y permite cambiar a Indicadores con 4 KPIs y accesos rápidos', async () => {
    const user = userEvent.setup()
    renderWithProviders(<DashboardPage repositories={createMockRepos()} />, { initialPath: '/' })

    const tablist = screen.getByRole('tablist', { name: 'Vistas del panel general' })
    expect(tablist).toBeInTheDocument()

    expect(screen.getByRole('tab', { name: 'Analítica' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Indicadores' })).toHaveAttribute('aria-selected', 'false')
    expect(screen.getByRole('tab', { name: 'Operaciones' })).toHaveAttribute('aria-selected', 'false')
    expect(screen.getByRole('tab', { name: 'Gestión y Finanzas' })).toHaveAttribute('aria-selected', 'false')

    expect(screen.getByRole('heading', { level: 1, name: 'Panel general' })).toBeInTheDocument()
    expect(screen.getByText('Panel Ejecutivo · Resumen General')).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getAllByText(/Andina Importaciones S\.A\./i).length).toBeGreaterThan(0)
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

    const shortcuts = screen.getByRole('region', { name: 'Accesos rápidos' })
    expect(within(shortcuts).getByRole('link', { name: /Nueva venta/i })).toHaveAttribute('href', '/pos/new')
    expect(within(shortcuts).getByRole('link', { name: /Clientes/i })).toHaveAttribute('href', '/crm')
    expect(within(shortcuts).getByRole('link', { name: /Inventario/i })).toHaveAttribute('href', '/inventory')
    expect(within(shortcuts).getByRole('link', { name: /Configuración/i })).toHaveAttribute('href', '/settings')

    expect(screen.queryByRole('heading', { name: 'Últimas operaciones' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Proyectos en curso' })).not.toBeInTheDocument()
  })

  it('cambia a la pestaña Operaciones y muestra Últimas operaciones y Stock crítico con máximo 5 filas', async () => {
    const user = userEvent.setup()
    const repos = createMockRepos()
    repos.pos = {
      ...repos.pos!,
      list: vi.fn(async () => ({
        items: [makeSale(1), makeSale(2), makeSale(3), makeSale(4), makeSale(5), makeSale(6)],
        page: 0,
        size: 6,
        hasNext: false,
      })),
    }

    renderWithProviders(<DashboardPage repositories={repos} />, { initialPath: '/' })

    await user.click(screen.getByRole('tab', { name: 'Operaciones' }))

    expect(screen.getByRole('tab', { name: 'Operaciones' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('heading', { name: 'Últimas operaciones' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Stock crítico' })).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText('001-001-000000101')).toBeInTheDocument()
      expect(screen.getByText('Cemento Portland')).toBeInTheDocument()
    })

    expect(screen.getByText('001-001-000000105')).toBeInTheDocument()
    expect(screen.queryByText('001-001-000000106')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver todas' })).toHaveAttribute('href', '/pos')
    expect(screen.getByRole('link', { name: 'Ver inventario' })).toHaveAttribute('href', '/inventory')
  })

  it('cambia a la pestaña Gestión y Finanzas y muestra Proyectos, Marketing y Contabilidad', async () => {
    const user = userEvent.setup()
    renderWithProviders(<DashboardPage repositories={createMockRepos()} />, { initialPath: '/' })

    await user.click(screen.getByRole('tab', { name: 'Gestión y Finanzas' }))

    expect(screen.getByRole('tab', { name: 'Gestión y Finanzas' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('heading', { name: 'Proyectos en curso' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Marketing' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Contabilidad' })).toBeInTheDocument()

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

  it('permite navegar entre pestañas con teclado (flechas, Home y End)', async () => {
    const user = userEvent.setup()
    renderWithProviders(<DashboardPage repositories={createMockRepos()} />, { initialPath: '/' })

    const tabAnalitica = screen.getByRole('tab', { name: 'Analítica' })
    const tabIndicadores = screen.getByRole('tab', { name: 'Indicadores' })
    const tabOperaciones = screen.getByRole('tab', { name: 'Operaciones' })
    const tabGestion = screen.getByRole('tab', { name: 'Gestión y Finanzas' })

    tabAnalitica.focus()
    await user.keyboard('{ArrowRight}')
    expect(tabIndicadores).toHaveFocus()
    expect(tabIndicadores).toHaveAttribute('aria-selected', 'true')

    await user.keyboard('{ArrowRight}')
    expect(tabOperaciones).toHaveFocus()
    expect(tabOperaciones).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('heading', { name: 'Últimas operaciones' })).toBeInTheDocument()

    await user.keyboard('{End}')
    expect(tabGestion).toHaveFocus()
    expect(tabGestion).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('heading', { name: 'Contabilidad' })).toBeInTheDocument()

    await user.keyboard('{Home}')
    expect(tabAnalitica).toHaveFocus()
    expect(tabAnalitica).toHaveAttribute('aria-selected', 'true')
  })

  it('muestra estados de carga y vacío por tarjeta', async () => {
    const user = userEvent.setup()
    let resolvePosList!: () => void
    const pendingPosList = new Promise<{ items: Sale[]; page: number; size: number; hasNext: boolean }>((resolve) => {
      resolvePosList = () => resolve({ items: [], page: 0, size: 5, hasNext: false })
    })

    const emptyRepos: DashboardRepositories = {
      crm: {
        list: vi.fn(),
        create: vi.fn(),
        setStatus: vi.fn(),
        getMetrics: vi.fn(async () => ({
          totalClientes: 0,
          activos: 0,
          inactivos: 0,
          nuevosEsteMes: 0,
        })),
      },
      inventory: {
        list: vi.fn(async () => ({ items: [], page: 0, size: 5, hasNext: false })),
        create: vi.fn(),
        getMetrics: vi.fn(async () => ({
          totalProducts: 0,
          lowStockCount: 0,
          totalInventoryValueCents: 0,
        })),
      },
      pos: {
        list: vi.fn(() => pendingPosList),
        getById: vi.fn(),
        createSale: vi.fn(),
        getMetrics: vi.fn(async () => ({
          totalSalesThisMonthCents: 0,
          pendingCents: 0,
          overdueCents: 0,
          countByStatus: { paid: 0, pending: 0, overdue: 0, confirmed: 0 },
        })),
      },
      projects: {
        list: vi.fn(async () => ({ items: [], page: 0, size: 5, hasNext: false })),
        getById: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        listTasks: vi.fn(),
        createTask: vi.fn(),
        updateTaskStatus: vi.fn(),
      },
      marketing: {
        listCampaigns: vi.fn(),
        getCampaign: vi.fn(),
        createCampaign: vi.fn(),
        updateStatus: vi.fn(),
        listContacts: vi.fn(),
        setConsent: vi.fn(),
        registerUnsubscribe: vi.fn(),
        sendManual: vi.fn(),
        getMetrics: vi.fn(async () => ({
          total: 0,
          active: 0,
          contacts: 0,
          sentToday: 0,
        })),
      },
      accounting: {
        listEntries: vi.fn(),
        getEntry: vi.fn(),
        getSummary: vi.fn(async () => ({
          totalEntries: 0,
          totalDebitCents: 0,
          totalCreditCents: 0,
          pendingEntries: 0,
        })),
      },
    }

    renderWithProviders(<DashboardPage repositories={emptyRepos} initialTab="indicadores" />, { initialPath: '/' })

    expect(screen.getAllByText('...')).toHaveLength(4)

    await waitFor(() => {
      expect(screen.getByText('Sin clientes registrados')).toBeInTheDocument()
      expect(screen.getByText('Sin productos registrados')).toBeInTheDocument()
    })

    await user.click(screen.getByRole('tab', { name: 'Operaciones' }))
    expect(screen.getByRole('status', { name: 'Cargando últimas operaciones...' })).toBeInTheDocument()

    resolvePosList()
    await waitFor(() => {
      expect(screen.getByText('Sin ventas recientes')).toBeInTheDocument()
      expect(screen.getByText('Stock saludable')).toBeInTheDocument()
    })

    await user.click(screen.getByRole('tab', { name: 'Gestión y Finanzas' }))
    await waitFor(() => {
      expect(screen.getByText('Sin proyectos activos')).toBeInTheDocument()
      expect(screen.getByText('Sin campañas registradas')).toBeInTheDocument()
      expect(screen.getByText('Sin asientos contables')).toBeInTheDocument()
    })
  })

  it('aísla fallos por tarjeta mostrando No disponible, mensaje y botón Reintentar', async () => {
    const user = userEvent.setup()
    const repos = createMockRepos()
    let failPos = true

    repos.pos = {
      list: vi.fn(async () => {
        if (failPos) {
          throw new PosApiError('Servicio de ventas en backend no disponible todavía.', 'service_unavailable')
        }
        return { items: [makeSale(1)], page: 0, size: 5, hasNext: false }
      }),
      getById: vi.fn(),
      createSale: vi.fn(),
      getMetrics: vi.fn(async () => {
        if (failPos) {
          throw new PosApiError('Servicio de ventas en backend no disponible todavía.', 'service_unavailable')
        }
        return {
          totalSalesThisMonthCents: 452000,
          pendingCents: 84500,
          overdueCents: 12000,
          countByStatus: { paid: 5, pending: 2, overdue: 1, confirmed: 0 },
        }
      }),
    }

    repos.projects = {
      ...repos.projects!,
      list: vi.fn().mockRejectedValue(new Error('Error interno')),
    }

    renderWithProviders(<DashboardPage repositories={repos} />, { initialPath: '/' })
    await user.click(screen.getByRole('tab', { name: 'Indicadores' }))
    await waitFor(() => {
      expect(screen.getAllByText('No disponible')).toHaveLength(2)
      expect(screen.getAllByText('Servicio de ventas en backend no disponible todavía.')).toHaveLength(2)
      expect(screen.getAllByRole('button', { name: 'Reintentar' })).toHaveLength(2)
    })

    await user.click(screen.getByRole('tab', { name: 'Operaciones' }))
    await waitFor(() => {
      expect(screen.getByText('Ventas no disponible')).toBeInTheDocument()
      expect(screen.getByText('Cemento Portland')).toBeInTheDocument()
    })

    failPos = false
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    await waitFor(() => {
      expect(screen.getByText('001-001-000000101')).toBeInTheDocument()
      expect(screen.queryByText('Ventas no disponible')).not.toBeInTheDocument()
    })

    await user.click(screen.getByRole('tab', { name: 'Gestión y Finanzas' }))
    await waitFor(() => {
      expect(screen.getByText('Proyectos no disponible')).toBeInTheDocument()
      expect(screen.getByText('No se pudo cargar proyectos. Intenta nuevamente.')).toBeInTheDocument()
      expect(screen.getByText('4/20')).toBeInTheDocument()
      expect(screen.getByText(formatMoney(643800))).toBeInTheDocument()
    })
  })

  it('muestra "No disponible" en Ventas del mes cuando el repositorio POS no provee getMetrics', async () => {
    const user = userEvent.setup()
    const repos = createMockRepos()
    repos.pos = {
      list: vi.fn(async () => ({ items: [makeSale(1), makeSale(2)], page: 0, size: 5, hasNext: true })),
      getById: vi.fn(),
      createSale: vi.fn(),
    }

    renderWithProviders(<DashboardPage repositories={repos} />, { initialPath: '/' })
    await user.click(screen.getByRole('tab', { name: 'Indicadores' }))

    await waitFor(() => {
      expect(screen.getByText('Ventas del mes')).toBeInTheDocument()
      expect(screen.getByText('No disponible')).toBeInTheDocument()
    })
  })
})
