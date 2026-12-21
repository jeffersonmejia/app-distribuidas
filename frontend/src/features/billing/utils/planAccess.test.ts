import { describe, it, expect } from 'vitest'
import { isPathIncludedInPlan } from './planAccess'

// SOLID: SRP — VERIFICA QUE LOS MÓDULOS SE MUESTREN SEGÚN LOS PERMISOS DEL PLAN.

describe('isPathIncludedInPlan', () => {
  const basic = ['crm:customers:read', 'inventory:stock:read', 'pos:sale:read', 'accounting:entry:read']

  it('permite los módulos del plan y bloquea los que no incluye', () => {
    expect(isPathIncludedInPlan('/crm', basic)).toBe(true)
    expect(isPathIncludedInPlan('/pos/new', basic)).toBe(true)
    expect(isPathIncludedInPlan('/projects', basic)).toBe(false)
    expect(isPathIncludedInPlan('/marketing', basic)).toBe(false)
  })

  it('no restringe rutas generales ni sesiones sin permisos cargados', () => {
    expect(isPathIncludedInPlan('/', basic)).toBe(true)
    expect(isPathIncludedInPlan('/settings', basic)).toBe(true)
    expect(isPathIncludedInPlan('/marketing', [])).toBe(true)
  })
})
