// SOLID: SRP — TRADUCE LOS PERMISOS ACTIVOS DEL USUARIO A UN NOMBRE DE ROL CLARO PARA LA INTERFAZ.

export function resolveRoleLabel(permissions: readonly string[], fallbackRole?: string): string {
  const has = (prefix: string) => permissions.some((p) => p === prefix || p.startsWith(prefix))

  if (has('tenancy:onboarding:manage')) return 'Administrador Global'
  if (has('tenancy:tenant:manage') || has('tenancy:membership:manage')) return 'Gerente General'
  if (has('pos:') && has('crm:') && !has('accounting:entry:create') && !has('projects:')) {
    return 'Vendedor (POS + CRM)'
  }
  if (has('accounting:') && !has('crm:') && !has('inventory:')) return 'Contador (Finanzas)'
  if (has('inventory:') && !has('crm:') && !has('pos:')) return 'Jefe de Inventario'
  if ((has('projects:') || has('marketing:')) && !has('accounting:')) {
    return 'Líder de Proyectos y Marketing'
  }
  if (fallbackRole && fallbackRole.trim() !== '' && fallbackRole !== 'Usuario autorizado') {
    return fallbackRole
  }
  return permissions.length > 0 ? 'Usuario autorizado' : 'Sin membresía activa'
}
