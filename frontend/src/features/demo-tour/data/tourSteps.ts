// SOLID: SRP — GUION DE 15 ETAPAS DEL TOUR DE DEFENSA (1 PÁRRAFO BREVE POR ETAPA, 10 MINUTOS AJUSTABLES).

import type { TourStep } from '../types/tour'

export const DEMO_TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome-auth',
    route: '/login',
    targetSelector: '.login-form-card, main',
    title: 'Identidad federada y acceso seguro',
    icon: 'sparkles',
    summary:
      'Nexo ERP + CRM utiliza OIDC con PKCE en Keycloak, inicio federado con Google y Microsoft, y aislamiento multitenant con PostgreSQL RLS desde el primer ingreso.',
    weight: 1,
  },
  {
    id: 'auto-login-admin',
    route: '/login',
    targetSelector: '.login-form-card, main',
    title: 'Acceso automático: Administrador Global',
    icon: 'key',
    action: 'login-admin',
    demoEmail: 'jefferson@admin.com',
    summary:
      'Ingresamos automáticamente con jefferson@admin.com contra Keycloak local; el backend valida el JWT y carga los 33 permisos, incluido el módulo exclusivo de Administración.',
    weight: 1.1,
  },
  {
    id: 'sidebar-rbac',
    route: '/',
    targetSelector: '.app-sidebar__nav',
    title: 'Navegación lateral adaptada al rol',
    icon: 'sidebar',
    summary:
      'La barra lateral muestra tooltips instantáneos al pasar el cursor y renderiza el escudo Administración únicamente cuando el usuario posee el permiso tenancy:onboarding:manage.',
    weight: 0.9,
  },
  {
    id: 'dashboard-kpis',
    route: '/',
    targetSelector: '.dashboard-metrics, .page-header, main',
    title: 'Panel ejecutivo multitenant',
    icon: 'dashboard',
    summary:
      'Consolida en tiempo real ventas, cartera, clientes activos, stock crítico y proyectos de la organización autenticada, siempre filtrados por tenant_id y RLS en PostgreSQL.',
    weight: 1,
  },
  {
    id: 'admin-approvals',
    route: '/admin',
    navSelector: 'a[href="/admin"]',
    targetSelector: '.page-header, main',
    title: 'Administración global y PayPal Sandbox',
    icon: 'shield',
    summary:
      'Las empresas nuevas completan un registro aislado con 3 planes de Santo Domingo (USD + 15% IVA) y débito real en PayPal Sandbox; aquí el administrador aprueba y aprovisiona el tenant en una transacción ACID.',
    weight: 1.2,
  },
  {
    id: 'crm-module',
    route: '/crm',
    navSelector: 'a[href="/crm"]',
    targetSelector: '.page-header, main',
    title: 'CRM · Directorio comercial',
    icon: 'users',
    summary:
      'Administra clientes con validación de RUC/cédula ecuatoriana, unicidad protegida por tenant y paginación estricta en base de datos de máximo 5 registros por página.',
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
    title: 'Punto de Venta (POS) y facturación',
    icon: 'pos',
    summary:
      'Registra ventas con cálculo exacto en BigDecimal e IVA Ecuador del 15%, descontando inventario y generando el respaldo contable dentro de una sola transacción ACID.',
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
      'Gestiona el plan de cuentas y libro diario garantizando asientos balanceados (Debe = Haber), auditoría por actor autenticado y cero escrituras parciales.',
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
      'Organiza proyectos, tareas y estados de avance por organización, aplicando el mismo aislamiento multitenant y control de permisos granulares del backend.',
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
      'Planifica campañas segmentadas, presupuestos y seguimiento de captación conectados directamente al directorio de clientes del CRM.',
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
      'Permite configurar razón social, RUC SRI, logotipo y usuarios internos de cada organización, separado del panel global para cumplir el principio de mínimo privilegio.',
    weight: 0.9,
  },
  {
    id: 'role-vendedor',
    route: '/pos',
    targetSelector: '.login-form-card, .app-sidebar__nav',
    title: 'Demo RBAC: rol Vendedor',
    icon: 'role',
    action: 'login-vendedor',
    demoEmail: 'vendedor@ventas.com',
    summary:
      'Cambiamos en vivo a vendedor@ventas.com (5 permisos de POS y CRM). Al autenticarse desaparece Administración y el backend bloquea con 403 cualquier ruta no autorizada.',
    weight: 1.1,
  },
  {
    id: 'role-contador',
    route: '/accounting',
    targetSelector: '.login-form-card, .app-sidebar__nav',
    title: 'Demo RBAC: rol Contador',
    icon: 'role',
    action: 'login-contador',
    demoEmail: 'contador@contabilidad.com',
    summary:
      'Cambiamos en vivo a contador@contabilidad.com (4 permisos financieros). Solo autoriza operaciones de contabilidad y lectura de ventas, sin privilegios administrativos.',
    weight: 1.1,
  },
  {
    id: 'defense-summary',
    route: '/accounting',
    targetSelector: 'main',
    title: 'Calidad, observabilidad y cierre',
    icon: 'check',
    summary:
      'El sistema integra Quality Gate con ≥ 80% de cobertura diferencial, CodeQL sin alertas críticas, pruebas E2E con Playwright y observabilidad local con Prometheus, Grafana y Kibana.',
    weight: 0.9,
  },
]
