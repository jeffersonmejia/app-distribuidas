// SOLID: SRP — PRESENTA EL FORMULARIO POS-002 CON DATOS QUE PERSISTE EL BACKEND.

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useRouter } from '../../../../app/router'
import { ModuleLayout } from '../../../../app/layouts'
import { CompactModuleHeader } from '../../../../components/navigation'
import { Button } from '../../../../components/ui'
import { Input } from '../../../../components/forms'
import { Alert, Spinner } from '../../../../components/feedback'
import type { InventoryRepository } from '../../../inventory/services/inventoryRepository'
import type { Product } from '../../../inventory/types/product'
import type { PosRepository } from '../../services/posRepository'
import type { ContractSaleInput, ContractSaleView } from '../../types/sale'
import './NewSalePage.css'

interface LineDraft {
  product: Product
  quantity: string
}

interface ContractSaleFormProps {
  posRepository: PosRepository
  inventoryRepository: InventoryRepository
}

//SOLID: SRP — VALIDA CANTIDADES POSITIVAS Y MONTOS NO NEGATIVOS CON HASTA DOS DECIMALES.
function validDecimal(value: string, positive: boolean): boolean {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) return false
  const parsed = Number(value)
  return Number.isFinite(parsed) && (positive ? parsed > 0 : parsed >= 0)
}

//SOLID: SRP — CAPTURA LOS DATOS APROBADOS Y ESPERA LA CONFIRMACIÓN TRANSACCIONAL DEL BACKEND.
export function ContractSaleForm({ posRepository, inventoryRepository }: ContractSaleFormProps) {
  const { navigate } = useRouter()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [products, setProducts] = useState<Product[]>([])
  const [hasNext, setHasNext] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState('')
  const [lines, setLines] = useState<LineDraft[]>([])
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<ContractSaleView | null>(null)
  const [saleId, setSaleId] = useState<string | null>(null)

  useEffect(() => {
    let ignore = false
    setLoadError(null)
    inventoryRepository.list({ search: search || undefined }, page)
      .then((data) => {
        if (!ignore) { setProducts(data.items); setHasNext(data.hasNext) }
      })
      .catch((failure: unknown) => {
        if (!ignore) setLoadError(failure instanceof Error ? failure.message : 'No se pudo consultar el catálogo.')
      })
    return () => { ignore = true }
  }, [inventoryRepository, search, page])

  const selected = useMemo(() => products.find((product) => product.id === selectedId), [products, selectedId])

  //SOLID: SRP — AGREGA EL PRODUCTO CON SU UNIDAD DE CATÁLOGO; PRECIO E IVA SE CALCULAN EN SERVIDOR.
  function addLine() {
    if (!selected || lines.some((line) => line.product.id === selected.id)) return
    setLines((current) => [...current, {
      product: selected,
      quantity: '1',
    }])
    setSelectedId('')
    setError(null)
  }

  //SOLID: SRP — MODIFICA LA CANTIDAD DE UNA LÍNEA SIN CAMBIAR LAS DEMÁS.
  function updateQuantity(productId: string, value: string) {
    setLines((current) => current.map((line) => line.product.id === productId ? { ...line, quantity: value } : line))
  }

  //SOLID: SRP — ENVÍA UN UUID ESTABLE Y SOLO PRODUCTO, UNIDAD Y CANTIDAD AL BACKEND (SEC-001-H2).
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (lines.length === 0) { setError('Agrega al menos un producto.'); return }
    if (lines.some((line) => !validDecimal(line.quantity, true))) {
      setError('Ingresa cantidades positivas con máximo dos decimales por línea.')
      return
    }
    if (!posRepository.createFromContract) { setError('El repositorio actual no implementa el contrato POS-002.'); return }

    setSubmitting(true)
    const stableSaleId = saleId ?? globalThis.crypto.randomUUID()
    setSaleId(stableSaleId)
    const input: ContractSaleInput = {
      saleId: stableSaleId,
      lines: lines.map((line) => ({
        productId: line.product.id,
        unit: line.product.unit,
        quantity: line.quantity,
      })),
    }
    try {
      setResult(await posRepository.createFromContract(input))
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : 'No se pudo confirmar la venta.')
    } finally { setSubmitting(false) }
  }

  if (result) {
    return (
      <ModuleLayout bodyClassName="new-sale-page__layout-body new-sale-page__layout-body--scroll">
        <div className="new-sale-page new-sale-page--success">
          <div className="new-sale-success-card" role="status" aria-live="polite">
            <h1 className="new-sale-success-card__title">Venta confirmada</h1>
            <Alert variant="success" title="POS confirmó la venta">
              Inventario y Accounting completaron la operación asociada.
            </Alert>
            <dl className="new-sale-success-card__details">
              <div className="new-sale-success-card__detail-row">
                <dt className="new-sale-success-card__detail-label">UUID de venta</dt>
                <dd className="new-sale-success-card__detail-val">{result.saleId}</dd>
              </div>
              <div className="new-sale-success-card__detail-row">
                <dt className="new-sale-success-card__detail-label">Movimiento de inventario</dt>
                <dd className="new-sale-success-card__detail-val">{result.movementId}</dd>
              </div>
              <div className="new-sale-success-card__detail-row">
                <dt className="new-sale-success-card__detail-label">Fecha</dt>
                <dd className="new-sale-success-card__detail-val">{result.createdAt}</dd>
              </div>
            </dl>
            <Button variant="primary" onClick={() => navigate('/pos')}>Volver a ventas</Button>
          </div>
        </div>
      </ModuleLayout>
    )
  }

  return (
    <ModuleLayout bodyClassName="new-sale-page__layout-body">
      <div className="new-sale-page">
        <CompactModuleHeader
          title="Nueva venta"
          description="POS registra la venta junto con el descuento de existencias y el asiento contable."
          badgeText="POS · Registro directo"
          actions={
            <button
              type="button"
              className="new-sale-page__back-link"
              onClick={() => navigate('/pos')}
              aria-label="Volver a Ventas"
            >
              ← Volver a Ventas
            </button>
          }
        />

        {error && <Alert variant="error" title="No se pudo registrar la venta">{error}</Alert>}
        {loadError && <Alert variant="error" title="No se pudo consultar Inventory">{loadError}</Alert>}

        <div className="new-sale-contract__grid">
          <section className="new-sale-card new-sale-contract__catalog" aria-labelledby="inventory-products-heading">
            <div className="new-sale-card__header">
              <div className="new-sale-card__header-text">
                <h2 id="inventory-products-heading" className="new-sale-card__title">Productos</h2>
                <p className="new-sale-card__subtitle">Selecciona artículos disponibles del inventario</p>
              </div>
            </div>

            <div className="new-sale-contract__catalog-body">
              <Input
                id="contract-product-search"
                label="Buscar producto por nombre o SKU"
                value={search}
                onChange={(event) => { setSearch(event.target.value); setPage(0) }}
              />
              {loadError ? null : products.length === 0 ? (
                <p className="new-sale-contract__muted">No hay productos en esta página.</p>
              ) : (
                <div className="new-sale-contract__picker">
                  <select
                    className="new-sale-contract__select"
                    aria-label="Producto de inventario"
                    value={selectedId}
                    onChange={(event) => setSelectedId(event.target.value)}
                  >
                    <option value="">Seleccionar producto</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} · {product.sku} · {product.stock} {product.unit} disponibles
                      </option>
                    ))}
                  </select>
                  <Button type="button" variant="secondary" onClick={addLine} disabled={!selected}>
                    Agregar producto
                  </Button>
                </div>
              )}
              <div className="new-sale-contract__pager">
                <Button type="button" variant="secondary" size="sm" disabled={page === 0} onClick={() => setPage((current) => current - 1)}>
                  Anterior
                </Button>
                <Button type="button" variant="secondary" size="sm" disabled={!hasNext} onClick={() => setPage((current) => current + 1)}>
                  Siguiente
                </Button>
              </div>
            </div>
          </section>

          <form className="new-sale-card new-sale-contract__form" onSubmit={submit} noValidate>
            <div className="new-sale-card__header">
              <div className="new-sale-card__header-text">
                <h2 className="new-sale-card__title">Líneas de venta</h2>
                <p className="new-sale-card__subtitle">El precio unitario e IVA 15% se calculan en servidor</p>
              </div>
            </div>

            <div className="new-sale-contract__lines">
              {lines.length === 0 ? (
                <p className="new-sale-contract__muted">Agrega productos para continuar.</p>
              ) : lines.map((line) => (
                <fieldset key={line.product.id} className="new-sale-contract__fieldset">
                  <legend className="new-sale-contract__legend">
                    {line.product.name} · {line.product.unit}
                  </legend>
                  <div className="new-sale-contract__line-controls">
                    <Input
                      id={`contract-quantity-${line.product.id}`}
                      label="Cantidad"
                      type="number"
                      min="0"
                      step="any"
                      value={line.quantity}
                      onChange={(event) => updateQuantity(line.product.id, event.target.value)}
                      required
                    />
                    <p className="new-sale-contract__price-note">
                      Precio catálogo: ${(line.product.sellingPriceCents / 100).toFixed(2)} USD (IVA 15% calculado en servidor)
                    </p>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setLines((current) => current.filter((item) => item.product.id !== line.product.id))}
                    >
                      Quitar
                    </Button>
                  </div>
                </fieldset>
              ))}
            </div>

            <div className="new-sale-contract__actions">
              <Button type="button" variant="secondary" onClick={() => navigate('/pos')}>Cancelar</Button>
              <Button type="submit" variant="primary" disabled={submitting || lines.length === 0}>
                {submitting ? <Spinner size="sm" label="Registrando venta..." /> : 'Confirmar venta'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </ModuleLayout>
  )
}
