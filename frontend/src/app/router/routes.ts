//SOLID: SRP — ESTE ARCHIVO DEFINE EXCLUSIVAMENTE LA TABLA Y METADATOS DE RUTAS DEL SISTEMA.

export interface RouteDefinition {
  path: string
  title: string
  label: string
  requiresLayout: boolean
}

export const APP_ROUTES: Record<string, RouteDefinition> = {
  home: {
    path: '/',
    title: 'Panel General — ERP',
    label: 'Panel general',
    requiresLayout: true,
  },
  login: {
    path: '/login',
    title: 'Iniciar sesión — ERP',
    label: 'Iniciar sesión',
    requiresLayout: false,
  },
  authCallback: {
    path: '/auth/callback',
    title: 'Autenticando — ERP',
    label: 'Autenticando',
    requiresLayout: false,
  },
  onboarding: {
    path: '/onboarding',
    title: 'Registro de organización — ERP',
    label: 'Registro',
    requiresLayout: false,
  },
  admin: {
    path: '/admin',
    title: 'Administración de cuentas — ERP',
    label: 'Administración',
    requiresLayout: true,
  },
  accounting: {
    path: '/accounting',
    title: 'Contabilidad — ERP',
    label: 'Contabilidad',
    requiresLayout: true,
  },
  crm: {
    path: '/crm',
    title: 'Clientes — ERP',
    label: 'Clientes',
    requiresLayout: true,
  },
  inventory: {
    path: '/inventory',
    title: 'Inventario — ERP',
    label: 'Inventario',
    requiresLayout: true,
  },
  pos: {
    path: '/pos',
    title: 'Ventas — ERP',
    label: 'Ventas',
    requiresLayout: true,
  },
  posNew: {
    path: '/pos/new',
    title: 'Nueva Venta — ERP',
    label: 'Nueva venta',
    requiresLayout: true,
  },
  projects: {
    path: '/projects',
    title: 'Proyectos — ERP',
    label: 'Proyectos',
    requiresLayout: true,
  },
  marketing: {
    path: '/marketing',
    title: 'Marketing — ERP',
    label: 'Marketing',
    requiresLayout: true,
  },
  settings: {
    path: '/settings',
    title: 'Configuración — ERP',
    label: 'Configuración',
    requiresLayout: true,
  },
  forbidden: {
    path: '/no-autorizado',
    title: 'Acceso restringido — ERP',
    label: 'Acceso restringido',
    requiresLayout: true,
  },
  unauthorized: {
    path: '/sesion-expirada',
    title: 'Sesión no verificada — ERP',
    label: 'Sesión no verificada',
    requiresLayout: false,
  },
  badRequest: {
    path: '/solicitud-invalida',
    title: 'Solicitud no procesada — ERP',
    label: 'Solicitud no procesada',
    requiresLayout: true,
  },
  rateLimited: {
    path: '/limite-solicitudes',
    title: 'Demasiadas solicitudes — ERP',
    label: 'Demasiadas solicitudes',
    requiresLayout: true,
  },
  serverError: {
    path: '/error',
    title: 'Inconveniente inesperado — ERP',
    label: 'Inconveniente inesperado',
    requiresLayout: true,
  },
  serviceUnavailable: {
    path: '/no-disponible',
    title: 'Servicio no disponible — ERP',
    label: 'Servicio no disponible',
    requiresLayout: true,
  },
}

export const NOT_FOUND_ROUTE: RouteDefinition = {
  path: '*',
  title: 'Página no encontrada — ERP',
  label: 'No encontrada',
  requiresLayout: true,
}

export function matchRoute(pathname: string): RouteDefinition {
  const normalized = pathname.endsWith('/') && pathname.length > 1
    ? pathname.slice(0, -1)
    : pathname

  for (const route of Object.values(APP_ROUTES)) {
    if (route.path === normalized) {
      return route
    }
  }

  return NOT_FOUND_ROUTE
}
