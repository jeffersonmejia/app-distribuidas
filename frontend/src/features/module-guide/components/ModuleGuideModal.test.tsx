import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ModuleGuideModal } from './ModuleGuideModal'
import { getGuideForPath } from '../data/moduleGuides'
import { resolveRoleLabel } from '../../identity/utils/roleLabel'

describe('ModuleGuideModal estilo tour y resolución de rol', () => {
  it('recorre Concepto → Cómo usarlo → Ejemplo con 1 solo párrafo y permite pausar y repetir', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<ModuleGuideModal pathname="/pos" onClose={onClose} />)

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText(/¿Qué hace Punto de Venta\?/)).toBeInTheDocument()
    expect(screen.getByText('Paso 1/3')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Pausar' }))
    expect(screen.getByRole('button', { name: 'Reanudar' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText('Paso 2/3')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText('Paso 3/3')).toBeInTheDocument()
    expect(screen.getByText(/Ejemplo con cálculo de IVA/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Repetir guía' }))
    expect(screen.getByText('Paso 1/3')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cerrar guía' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('resuelve la guía de subrutas y traduce permisos a nombres de rol legibles', () => {
    expect(getGuideForPath('/pos/new').moduleName).toBe('Punto de Venta (POS)')
    expect(getGuideForPath('/ruta-desconocida').moduleName).toBe('Panel general')

    expect(resolveRoleLabel(['tenancy:onboarding:manage'])).toBe('Administrador Global')
    expect(resolveRoleLabel(['tenancy:tenant:manage'])).toBe('Gerente General')
    expect(resolveRoleLabel(['crm:customers:read', 'pos:sale:read'])).toBe('Vendedor (POS + CRM)')
    expect(resolveRoleLabel(['accounting:entry:read'])).toBe('Contador (Finanzas)')
    expect(resolveRoleLabel(['inventory:stock:read'])).toBe('Jefe de Inventario')
    expect(resolveRoleLabel(['projects:projects:read'])).toBe('Líder de Proyectos y Marketing')
    expect(resolveRoleLabel([])).toBe('Sin membresía activa')
  })
})
