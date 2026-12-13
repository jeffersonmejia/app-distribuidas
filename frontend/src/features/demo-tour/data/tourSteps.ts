// SOLID: SRP — GUION DEL TOUR DEL ERP SIN PARÉNTESIS NI SIGNO MÁS, EXPLICANDO SUBSECCIONES INTERNAS.

import type { TourStep } from '../types/tour'

export const DEMO_TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome-auth',
    route: '/login',
    targetSelector: '.login-form-card, main',
    title: 'Identidad federada y acceso seguro',
    icon: 'sparkles',
    summary:
      'El sistema ERP utiliza OIDC con PKCE en Keycloak, acceso federado con Google y Microsoft, y aislamiento multitenant en PostgreSQL desde el primer ingreso.',
    weight: 1,
  },
  {
    id: 'auto-login-admin',
    route: '/login',
    targetSelector: '.login-form-card, main',
    title: 'Acceso automático como Administrador Global',
    icon: 'key',
    action: 'login-admin',
    demoEmail: 'jefferson@admin.com',
    summary:
      'Ingresamos automáticamente con jefferson@admin.com contra Keycloak local. El backend valida el JWT y carga los 33 permisos, incluido el acceso exclusivo a Administración.',
    weight: 1.1,
  },
  {
    id: 'sidebar-rbac',
    route: '/',
    targetSelector: '.app-sidebar__nav',
    title: 'Navegación lateral adaptada al rol',
    icon: 'sidebar',
    summary:
      'La barra lateral muestra el nombre de cada módulo al pasar el cursor y habilita el escudo de Administración únicamente para el administrador global autorizado.',
    weight: 0.9,
  },
  {
    id: 'dashboard-subnav',
    route: '/',
    targetSelector: '.dashboard-subnav, .dashboard-page__kpis',
    title: 'Indicadores clave del resumen',
    icon: 'dashboard',
    summary:
      'El panel general organiza la información en subsecciones superiores para evitar pantallas sobrecargadas. Aquí se consolidan ventas del mes, cartera por cobrar, clientes activos y alertas de stock.',
    weight: 1,
  },
  {
    id: 'dashboard-operations',
    route: '/',
    clickSelector: '.dashboard-subnav button:nth-child(2)',
    targetSelector: '.dashboard-page__row-2, main',
    title: 'Subsección de operaciones y stock crítico',
    icon: 'pos',
    summary:
      'Al cambiar a la pestaña Operaciones se visualizan las últimas ventas emitidas junto a los productos por debajo del mínimo, filtrados por organización mediante RLS en PostgreSQL.',
    weight: 0.9,
  },
  {
    id: 'dashboard-management',
    route: '/',
    clickSelector: '.dashboard-subnav button:nth-child(3)',
    targetSelector: '.dashboard-page__row-3, main',
    title: 'Subsección de gestión y finanzas',
    icon: 'accounting',
    summary:
      'La pestaña Gestión y Finanzas agrupa el avance de proyectos en curso, el rendimiento de campañas de marketing y el balance de asientos contables sin recargar la vista inicial.',
    weight: 0.9,
  },
  {
    id: 'admin-approvals',
    route: '/admin',
    navSelector: 'a[href="/admin"]',
    targetSelector: '.page-header, main',
    title: 'Administración global y PayPal Sandbox',
    icon: 'shield',
    summary:
      'Las empresas nuevas completan un registro aislado con tres planes competitivos para Santo Domingo e IVA del 15 por ciento, debitando del saldo real de PayPal Sandbox. Aquí se aprueban y aprovisionan en una transacción ACID.',
    weight: 1.2,
  },
  {
    id: 'crm-module',
    route: '/crm',
    navSelector: 'a[href="/crm"]',
    targetSelector: '.page-header, main',
    title: 'Directorio comercial de clientes',
    icon: 'users',
    summary:
      'Administra clientes con validación de RUC o cédula ecuatoriana, unicidad protegida por organización y paginación estricta en base de datos de máximo cinco registros por página.',
    weight: 1,
  },
  {
    id: 'inventory-module',
    route: '/inventory',
    navSelector: 'a[href="/inventory"]',
    targetSelector: '.page-header, main',
    title: 'Inventario, existencias y Kardex',
    icon: 'inventory',
    summary:
      'Controla catálogo de productos, stock mínimo y movimientos de bodega con integridad referencial en PostgreSQL, sincronizado automáticamente con cada venta emitida.',
    weight: 1,
  },
  {
    id: 'pos-module',
    route: '/pos',
    navSelector: 'a[href="/pos"]',
    targetSelector: '.page-header, main',
    title: 'Punto de Venta y facturación',
    icon: 'pos',
    summary:
      'Registra ventas con cálculo exacto en BigDecimal e IVA Ecuador del 15 por ciento, descontando inventario y generando el respaldo contable dentro de una sola transacción ACID.',
    weight: 1,
  },
  {
    id: 'accounting-module',
    route: '/accounting',
    navSelector: 'a[href="/accounting"]',
    targetSelector: '.page-header, main',
    title: 'Contabilidad y partida doble',
    icon: 'accounting',
    summary:
      'Gestiona el plan de cuentas y el libro diario garantizando asientos balanceados entre debe y haber, auditoría por actor autenticado y cero escrituras parciales.',
    weight: 1,
  },
  {
    id: 'projects-module',
    route: '/projects',
    navSelector: 'a[href="/projects"]',
    targetSelector: '.page-header, main',
    title: 'Proyectos y seguimiento operativo',
    icon: 'projects',
    summary:
      'Organiza proyectos, tareas y estados de avance por organización, aplicando el mismo aislamiento multitenant y control de permisos granulares en el backend.',
    weight: 0.9,
  },
  {
    id: 'marketing-module',
    route: '/marketing',
    navSelector: 'a[href="/marketing"]',
    targetSelector: '.page-header, main',
    title: 'Marketing y campañas comerciales',
    icon: 'marketing',
    summary:
      'Planifica campañas segmentadas, presupuestos y seguimiento de captación conectados directamente al directorio de clientes del ERP.',
    weight: 0.9,
  },
  {
    id: 'settings-module',
    route: '/settings',
    navSelector: 'a[href="/settings"]',
    targetSelector: '.page-header, main',
    title: 'Configuración fiscal de empresa',
    icon: 'settings',
    summary:
      'Configura razón social, RUC del SRI, logotipo y usuarios internos de cada organización, separado del panel global para cumplir el principio de mínimo privilegio.',
    weight: 0.9,
  },
  {
    id: 'role-vendedor',
    route: '/pos',
    targetSelector: '.login-form-card, .app-sidebar__nav',
    title: 'Cambio en vivo al rol Vendedor',
    icon: 'role',
    action: 'login-vendedor',
    demoEmail: 'vendedor@ventas.com',
    summary:
      'Cambiamos en vivo a vendedor@ventas.com con cinco permisos comerciales. Al autenticarse desaparece Administración y el backend bloquea con error 403 cualquier ruta no autorizada.',
    weight: 1.1,
  },
  {
    id: 'role-contador',
    route: '/accounting',
    targetSelector: '.login-form-card, .app-sidebar__nav',
    title: 'Cambio en vivo al rol Contador',
    icon: 'role',
    action: 'login-contador',
    demoEmail: 'contador@contabilidad.com',
    summary:
      'Cambiamos en vivo a contador@contabilidad.com con cuatro permisos financieros. Solo autoriza operaciones contables y consulta de ventas, sin privilegios administrativos.',
    weight: 1.1,
  },
  {
    id: 'defense-summary',
    route: '/accounting',
    targetSelector: 'main',
    title: 'Calidad, observabilidad y cierre',
    icon: 'check',
    summary:
      'El ERP integra Quality Gate con cobertura diferencial mínima del 80 por ciento, CodeQL sin alertas críticas, pruebas E2E con Playwright y observabilidad local con Prometheus, Grafana y Kibana.',
    weight: 0.9,
  },
]
