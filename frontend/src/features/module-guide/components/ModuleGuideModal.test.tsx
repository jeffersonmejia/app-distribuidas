import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ModuleGuideModal } from './ModuleGuideModal'
import { getGuideForPath } from '../data/moduleGuides'
import { resolveRoleLabel } from '../../identity/utils/roleLabel'

describe('ModuleGuideModal y resolución de rol', () => {
  it('recorre Concepto básico → Cómo usarlo → Ejemplo práctico y permite repetir', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<ModuleGuideModal pathname="/pos" onClose={onClose} />)

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText(/¿Cómo funciona el Punto de Venta/)).toBeInTheDocument()
    expect(screen.getByText('Paso 1 de 3')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText('Paso 2 de 3')).toBeInTheDocument()
    expect(screen.getByText(/Emite una venta en 3 clics/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText('Paso 3 de 3')).toBeInTheDocument()
    expect(screen.getByText(/Venta de 2 unidades con IVA 15%/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Repetir guía' }))
    expect(screen.getByText('Paso 1 de 3')).toBeInTheDocument()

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
