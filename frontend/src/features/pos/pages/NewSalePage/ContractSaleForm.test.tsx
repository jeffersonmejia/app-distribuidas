import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ContractSaleForm } from './ContractSaleForm'
import { ProductSelectModal } from '../../components/ProductSelectModal'
import { PosApiError, type PosRepository } from '../../services'
import type { InventoryRepository } from '../../../inventory/services'
import type { Product } from '../../../inventory/types/product'
import type { ContractSaleInput, ContractSaleView } from '../../types/sale'
import { renderWithProviders } from '../../../../test/renderWithProviders'

const SAMPLE_PRODUCTS: Product[] = [
  {
    id: 'prd-1',
    name: 'Cemento Portland Tipo I',
    sku: 'MAT-001',
    unit: 'saco',
    category: 'Materiales',
    purchasePriceCents: 650,
    sellingPriceCents: 850,
    stock: 10,
    minStock: 5,
    status: 'available',
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
  },
  {
    id: 'prd-zero',
    name: 'Broca Agotada',
    sku: 'HER-000',
    unit: 'unidad',
    category: 'Herramientas',
    purchasePriceCents: 300,
    sellingPriceCents: 500,
    stock: 0,
    minStock: 5,
    status: 'low',
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
  },
]

function makeInvRepo(items: Product[] = SAMPLE_PRODUCTS): InventoryRepository {
  return {
    list: vi.fn(async () => ({ items, page: 0, size: 5, hasNext: false })),
    create: vi.fn(),
  }
}

function makePosRepo(overrides?: Partial<PosRepository>): PosRepository {
  return {
    list: vi.fn(),
    getById: vi.fn(),
    createSale: vi.fn(),
    createFromContract: vi.fn(async (input: ContractSaleInput): Promise<ContractSaleView> => ({
      saleId: input.saleId,
      movementId: 'mov-123',
      createdAt: '2026-11-20T12:00:00Z',
      lines: input.lines.map((l) => ({
        ...l,
        netAmount: (Number(l.quantity) * Number(l.unitPrice)).toFixed(2),
      })),
    })),
    ...overrides,
  }
}

describe('ContractSaleForm & ProductSelectModal (FRONT-004)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('valida líneas vacías, cantidad cero, negativa o vacía/no numérica sin confirmar la venta', async () => {
    const user = userEvent.setup()
    const posRepo = makePosRepo()
    renderWithProviders(
      <ContractSaleForm posRepository={posRepo} inventoryRepository={makeInvRepo()} />,
      { initialPath: '/pos/new' },
    )

    // Sin líneas, el botón Confirmar venta permanece deshabilitado
    const confirmBtn = screen.getByRole('button', { name: /Confirmar venta/i })
    expect(confirmBtn).toBeDisabled()

    // Agregar producto
    await waitFor(() => expect(screen.getByRole('option', { name: /Cemento Portland Tipo I/i })).toBeInTheDocument())
    await user.selectOptions(screen.getByLabelText('Producto de inventario'), 'prd-1')
    await user.click(screen.getByRole('button', { name: 'Agregar producto' }))

    const qtyInput = screen.getByLabelText(/Cantidad/i)
    const taxInput = screen.getByLabelText(/Impuesto por línea/i)

    // Cantidad cero
    await user.clear(qtyInput)
    await user.type(qtyInput, '0')
    await user.type(taxInput, '1.28')
    await user.click(screen.getByRole('button', { name: /Confirmar venta/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/cantidades positivas/i)
    expect(posRepo.createFromContract).not.toHaveBeenCalled()

    // Cantidad negativa
    await user.clear(qtyInput)
    await user.type(qtyInput, '-3')
    await user.click(screen.getByRole('button', { name: /Confirmar venta/i }))
    expect(posRepo.createFromContract).not.toHaveBeenCalled()

    // Precio vacío / no numérico
    const priceInput = screen.getByLabelText(/Precio unitario/i)
    await user.clear(qtyInput)
    await user.type(qtyInput, '2')
    await user.clear(priceInput)
    await user.click(screen.getByRole('button', { name: /Confirmar venta/i }))
    expect(posRepo.createFromContract).not.toHaveBeenCalled()
  })

  it('muestra stock insuficiente claramente SIN confirmar la venta y confirma SOLO después de respuesta exitosa', async () => {
    const user = userEvent.setup()
    let resolveSale!: (view: ContractSaleView) => void
    const pendingSale = new Promise<ContractSaleView>((resolve) => {
      resolveSale = resolve
    })

    const posRepo = makePosRepo({
      createFromContract: vi
        .fn()
        .mockRejectedValueOnce(
          new PosApiError('No hay existencias suficientes para registrar la venta.', 'insufficient_availability'),
        )
        .mockImplementationOnce(() => pendingSale),
    })

    renderWithProviders(
      <ContractSaleForm posRepository={posRepo} inventoryRepository={makeInvRepo()} />,
      { initialPath: '/pos/new' },
    )

    await waitFor(() => expect(screen.getByRole('option', { name: /Cemento Portland Tipo I/i })).toBeInTheDocument())
    await user.selectOptions(screen.getByLabelText('Producto de inventario'), 'prd-1')
    await user.click(screen.getByRole('button', { name: 'Agregar producto' }))
    await user.type(screen.getByLabelText(/Impuesto por línea/i), '1.28')

    // Primer intento falla con stock insuficiente -> NO confirma
    await user.click(screen.getByRole('button', { name: /Confirmar venta/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/existencias suficientes/i)
    expect(screen.queryByRole('heading', { name: 'Venta confirmada' })).not.toBeInTheDocument()

    // Segundo intento queda en loading -> NO confirma antes de la respuesta
    await user.click(screen.getByRole('button', { name: /Confirmar venta/i }))
    expect(screen.getByRole('status', { name: /Registrando venta/i })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Venta confirmada' })).not.toBeInTheDocument()

    resolveSale({
      saleId: 'sale-ok-1',
      movementId: 'mov-ok-1',
      createdAt: '2026-11-20T12:00:00Z',
      lines: [
        {
          productId: 'prd-1',
          unit: 'saco',
          quantity: '1',
          unitPrice: '8.50',
          netAmount: '8.50',
          taxAmount: '1.28',
        },
      ],
    })

    expect(await screen.findByRole('heading', { name: 'Venta confirmada' })).toBeInTheDocument()
  })

  it('ProductSelectModal deshabilita selección de producto sin stock (stock = 0)', async () => {
    const onSelect = vi.fn()
    renderWithProviders(
      <ProductSelectModal
        isOpen
        onClose={vi.fn()}
        onSelectProduct={onSelect}
        inventoryRepository={makeInvRepo()}
      />,
      { initialPath: '/pos/new' },
    )

    expect(await screen.findByText('Broca Agotada')).toBeInTheDocument()
    const disabledBtn = screen.getByRole('button', { name: 'Seleccionar Broca Agotada' })
    expect(disabledBtn).toBeDisabled()
    expect(onSelect).not.toHaveBeenCalled()
  })
})
