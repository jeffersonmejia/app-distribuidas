// SOLID: SRP — ÍNDICE DE BÚSQUEDA GLOBAL PARA MÓDULOS, SUBMÓDULOS Y CONFIGURACIONES DEL ERP.

export interface GlobalSearchEntry {
  id: string
  title: string
  category: 'Módulo' | 'Submódulo' | 'Configuración'
  description: string
  path: string
  keywords: string[]
}

export const GLOBAL_SEARCH_ENTRIES: GlobalSearchEntry[] = [
  {
    id: 'dashboard',
    title: 'Panel general',
    category: 'Módulo',
    description: 'Resumen operativo, analítica e indicadores del negocio',
    path: '/',
    keywords: ['inicio', 'home', 'dashboard', 'analitica', 'indicadores', 'kpi', 'operaciones'],
  },
  {
    id: 'accounting',
    title: 'Contabilidad · Libro Diario',
    category: 'Módulo',
    description: 'Asientos contables en partida doble (Debe y Haber)',
    path: '/accounting',
    keywords: ['contabilidad', 'libro', 'diario', 'asientos', 'debe', 'haber', 'finanzas', 'resumen'],
  },
  {
    id: 'crm',
    title: 'Clientes (CRM)',
    category: 'Módulo',
    description: 'Directorio de clientes, cédula, RUC y fichas comerciales',
    path: '/crm',
    keywords: ['clientes', 'crm', 'ruc', 'cedula', 'contactos', 'cartera'],
  },
  {
    id: 'inventory',
    title: 'Inventario · Productos y Stock',
    category: 'Módulo',
    description: 'Catálogo de productos, SKU, stock mínimo y movimientos',
    path: '/inventory',
    keywords: ['inventario', 'productos', 'stock', 'bodega', 'sku', 'kardex', 'movimientos'],
  },
  {
    id: 'pos',
    title: 'Ventas (POS)',
    category: 'Módulo',
    description: 'Historial de ventas, comprobantes e IVA',
    path: '/pos',
    keywords: ['ventas', 'pos', 'facturas', 'comprobantes', 'iva', 'cobrar'],
  },
  {
    id: 'pos-new',
    title: 'Nueva venta (POS)',
    category: 'Submódulo',
    description: 'Emitir una nueva venta con cálculo de IVA y descuento de stock',
    path: '/pos/new',
    keywords: ['nueva venta', 'vender', 'caja', 'facturar', 'pos'],
  },
  {
    id: 'projects',
    title: 'Proyectos y Tablero Kanban',
    category: 'Módulo',
    description: 'Gestión de proyectos, tareas y porcentaje de avance',
    path: '/projects',
    keywords: ['proyectos', 'tareas', 'kanban', 'tablero', 'avance'],
  },
  {
    id: 'marketing',
    title: 'Marketing · Campañas',
    category: 'Módulo',
    description: 'Campañas promocionales, plantillas y consentimientos',
    path: '/marketing',
    keywords: ['marketing', 'campanas', 'correo', 'email', 'promociones'],
  },
  {
    id: 'settings-org',
    title: 'Configuración · Datos de la organización y Logo',
    category: 'Configuración',
    description: 'Razón social, RUC, teléfono, dirección y logotipo',
    path: '/settings',
    keywords: ['configuracion', 'empresa', 'organizacion', 'logo', 'logotipo', 'ruc', 'telefono', 'perfil'],
  },
  {
    id: 'settings-users',
    title: 'Configuración · Usuarios y roles',
    category: 'Configuración',
    description: 'Directorio de miembros y permisos de la organización',
    path: '/settings',
    keywords: ['usuarios', 'roles', 'permisos', 'equipo', 'miembros'],
  },
  {
    id: 'settings-appearance',
    title: 'Configuración · Apariencia, tema y accesibilidad',
    category: 'Configuración',
    description: 'Modo claro/oscuro mate, colores de acento y daltonismo',
    path: '/settings',
    keywords: ['apariencia', 'tema', 'oscuro', 'dark', 'colores', 'accesibilidad', 'daltonismo'],
  },
]

export function searchGlobalEntries(query: string): GlobalSearchEntry[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return GLOBAL_SEARCH_ENTRIES.slice(0, 7)
  return GLOBAL_SEARCH_ENTRIES.filter((entry) => {
    const haystack = `${entry.title} ${entry.category} ${entry.description} ${entry.keywords.join(' ')}`.toLowerCase()
    return haystack.includes(normalized)
  })
}
