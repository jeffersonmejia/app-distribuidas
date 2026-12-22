// SOLID: SRP — GUION DEL TOUR DEL ERP CON ENFOQUE EJECUTIVO Y TÉCNICO, VERSIONES Y FOCO INTERNO.

import type { TourRoleFilter, TourRoleOption, TourStep } from '../types/tour'

export const TOUR_ROLE_OPTIONS: TourRoleOption[] = [
  { value: 'todos', label: 'Todos los roles' },
  { value: 'admin', label: 'Admin Global' },
  { value: 'gerente', label: 'Gerente General' },
  { value: 'ventas', label: 'Vendedor (POS + CRM)' },
  { value: 'contabilidad', label: 'Contador (Finanzas)' },
  { value: 'inventario', label: 'Jefe de Inventario' },
  { value: 'operaciones', label: 'Proyectos y Marketing' },
]

const ROLE_STEP_IDS: Record<Exclude<TourRoleFilter, 'todos'>, readonly string[]> = {
  admin: [
    'welcome-auth',
    'auto-login-admin',
    'sidebar-rbac',
    'dashboard-subnav',
    'dashboard-operations',
    'dashboard-management',
    'admin-approvals',
    'settings-module',
    'ui-personalization',
    'defense-summary',
  ],
  gerente: [
    'welcome-auth',
    'auto-login-admin',
    'dashboard-subnav',
    'dashboard-operations',
    'dashboard-management',
    'crm-module',
    'inventory-module',
    'pos-module',
    'accounting-module',
    'projects-module',
    'marketing-module',
    'settings-module',
    'ui-personalization',
    'defense-summary',
  ],
  ventas: ['welcome-auth', 'role-vendedor', 'crm-module', 'pos-module', 'defense-summary'],
  contabilidad: ['welcome-auth', 'role-contador', 'accounting-module', 'defense-summary'],
  inventario: ['welcome-auth', 'auto-login-admin', 'inventory-module', 'defense-summary'],
  operaciones: ['welcome-auth', 'auto-login-admin', 'projects-module', 'marketing-module', 'defense-summary'],
}

// SOLID: OCP — FILTRA EL GUION DEL TOUR POR ROL SIN DUPLICAR DEFINICIONES DE PASOS.
export function getTourStepsForRole(role: TourRoleFilter): TourStep[] {
  if (role === 'todos') {
    return DEMO_TOUR_STEPS
  }
  const allowed = new Set(ROLE_STEP_IDS[role])
  return DEMO_TOUR_STEPS.filter((step) => allowed.has(step.id))
}

export const DEMO_TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome-auth',
    route: '/login',
    targetSelector: '.login-form-card, main',
    innerSelector: '.login-form-wrapper',
    innerLabel: 'Formulario y acceso federado',
    title: 'Identidad federada y acceso seguro',
    icon: 'sparkles',
    summary:
      'El sistema ERP ofrece un acceso unificado con identidad corporativa y federación con Google y Microsoft, protegiendo cada organización desde el primer ingreso.',
    techStack: [
      { name: 'Keycloak', version: '26', icon: 'keycloak' },
      { name: 'React', version: '19', icon: 'react' },
      { name: 'Azure ACA', version: 'HTTPS', icon: 'azure' },
    ],
    techJustification:
      'Se eligió Keycloak 26 con OIDC y PKCE junto a React 19 y Azure Container Apps con HTTPS administrado para delegar la autenticación a un estándar abierto, evitar contraseñas en el cliente y habilitar proveedores federados en producción.',
    weight: 2.2,
  },
  {
    id: 'auto-login-admin',
    route: '/login',
    targetSelector: '.login-form-card, main',
    innerSelector: '.login-form',
    innerLabel: 'Credenciales en vivo',
    title: 'Acceso automático como Administrador Global',
    icon: 'key',
    action: 'login-admin',
    demoEmail: 'jefferson@admin.com',
    summary:
      'Ingresamos automáticamente con jefferson@admin.com. El sistema verifica el perfil administrativo y habilita el gobierno global de organizaciones.',
    techStack: [
      { name: 'Spring Boot', version: '3.5.6', icon: 'spring' },
      { name: 'Java', version: '21 LTS', icon: 'java' },
      { name: 'PostgreSQL', version: '16', icon: 'postgres' },
    ],
    techJustification:
      'Spring Boot 3.5.6 sobre Java 21 LTS valida el token JWT en cada petición y consulta PostgreSQL 16 bajo políticas RLS fail-closed para descubrir las membresías activas sin confiar en datos enviados desde el navegador.',
    weight: 2.2,
  },
  {
    id: 'sidebar-rbac',
    route: '/',
    targetSelector: '.app-sidebar__nav',
    innerSelector: 'a[href="/admin"]',
    innerLabel: 'Módulo exclusivo Admin',
    title: 'Navegación lateral adaptada al rol',
    icon: 'sidebar',
    summary:
      'La barra lateral muestra el nombre de cada módulo al pasar el cursor y despliega el escudo de Administración únicamente para el administrador global autorizado.',
    techStack: [
      { name: 'TypeScript', version: '5.9', icon: 'ts' },
      { name: 'Vite', version: '8.3', icon: 'vite' },
      { name: 'RBAC', version: 'Backend', icon: 'shield' },
    ],
    techJustification:
      'TypeScript 5.9 y Vite 8.3 garantizan contratos tipados y recarga instantánea, mientras la visibilidad de módulos responde a permisos reales emitidos por el backend y respaldados por autorización en servidor.',
    weight: 0.9,
  },
  {
    id: 'dashboard-subnav',
    route: '/',
    targetSelector: '.dashboard-page',
    innerSelector: '.dashboard-analytics__grid',
    innerLabel: 'Analítica para decisiones',
    title: 'Analítica visual para toma de decisiones',
    icon: 'dashboard',
    summary:
      'El panel general abre directamente con gráficos de tendencia de ingresos, comparativa financiera en barras verticales y salud de cartera en gráfico circular para tomar decisiones al instante.',
    techStack: [
      { name: 'React', version: '19', icon: 'react' },
      { name: 'PostgreSQL', version: '16 RLS', icon: 'postgres' },
    ],
    techJustification:
      'Los gráficos SVG nativos sobre React 19 consumen agregaciones reales de PostgreSQL 16 filtradas por organización sin dependencias pesadas, ofreciendo latencia mínima y diseño limpio.',
    weight: 1,
  },
  {
    id: 'dashboard-operations',
    route: '/',
    clickSelector: '.module-tabs__list button:nth-child(3)',
    targetSelector: '.dashboard-page',
    innerSelector: '.dashboard-page__row-2',
    innerLabel: 'Ventas recientes y stock crítico',
    title: 'Subsección de operaciones y stock crítico',
    icon: 'pos',
    summary:
      'La subsección Operaciones presenta las últimas ventas emitidas junto a los productos por debajo del stock mínimo para tomar decisiones comerciales al instante.',
    techStack: [
      { name: 'Spring Boot', version: '3.5.6', icon: 'spring' },
      { name: 'Flyway', version: 'Code First', icon: 'postgres' },
    ],
    techJustification:
      'Las consultas se ejecutan paginadas en base de datos con un tope de cinco elementos y orden estable sobre un esquema versionado con Flyway Code First, evitando paginación en memoria y cuellos de botella.',
    weight: 0.9,
  },
  {
    id: 'dashboard-management',
    route: '/',
    clickSelector: '.module-tabs__list button:nth-child(4)',
    targetSelector: '.dashboard-page',
    innerSelector: '.dashboard-page__row-3',
    innerLabel: 'Proyectos, marketing y contabilidad',
    title: 'Subsección de gestión y finanzas',
    icon: 'accounting',
    summary:
      'La subsección Gestión y Finanzas consolida el avance de proyectos, el desempeño de campañas y el balance contable sin recargar la vista principal.',
    techStack: [
      { name: 'Java', version: '21 LTS', icon: 'java' },
      { name: 'PostgreSQL', version: '16', icon: 'postgres' },
    ],
    techJustification:
      'Cada dominio expone sus métricas de forma desacoplada bajo arquitectura Feature-First, permitiendo aislar fallos por módulo sin afectar la disponibilidad del resto del panel ejecutivo.',
    weight: 0.9,
  },
  {
    id: 'admin-approvals',
    route: '/admin',
    navSelector: 'a[href="/admin"]',
    targetSelector: 'main',
    innerSelector: '.compact-module-header, .page-header, main',
    innerLabel: 'Aprobaciones y provisión ACID',
    title: 'Administración global y PayPal Sandbox',
    icon: 'shield',
    summary:
      'Las empresas nuevas se registran en una zona aislada con tres planes para Santo Domingo e IVA del 15 por ciento, debitando de PayPal Sandbox. Aquí se aprueban o desaprueban solicitudes.',
    techStack: [
      { name: 'PayPal API', version: 'v2 Sandbox', icon: 'paypal' },
      { name: 'PostgreSQL', version: 'ACID RLS', icon: 'postgres' },
    ],
    techJustification:
      'La integración directa con PayPal Sandbox API v2 valida órdenes reales y al aprobar ejecuta una transacción ACID que crea tenant, membresía y permisos bajo RLS sin riesgo de escrituras parciales.',
    weight: 1.2,
  },
  {
    id: 'crm-module',
    route: '/crm',
    navSelector: 'a[href="/crm"]',
    targetSelector: 'main',
    innerSelector: '.page-header, .compact-module-header',
    innerLabel: 'CRUD completo de clientes',
    title: 'Directorio comercial de clientes (CRUD)',
    icon: 'users',
    action: 'crud-crm',
    summary:
      'Ejecutamos el ciclo CRUD completo en vivo: creamos un cliente con cédula, consultamos su ficha, actualizamos su nombre y lo desactivamos con confirmación.',
    techStack: [
      { name: 'Spring Data JPA', version: '3.5', icon: 'spring' },
      { name: 'PostgreSQL', version: '16', icon: 'postgres' },
    ],
    techJustification:
      'Spring Data JPA con enfoque ORM Code First mantiene el dominio independiente de la persistencia y aplica restricciones únicas compuestas por tenant_id para impedir colisiones entre empresas.',
    weight: 1.8,
  },
  {
    id: 'inventory-module',
    route: '/inventory',
    navSelector: 'a[href="/inventory"]',
    targetSelector: 'main',
    innerSelector: '.page-header, .compact-module-header',
    innerLabel: 'Alta atómica y disponibilidad',
    title: 'Inventario, existencias y Kardex (CRUD)',
    icon: 'inventory',
    action: 'crud-inventory',
    summary:
      'Registramos en vivo un producto con SKU, precios y stock inicial en una sola operación atómica, y consultamos su disponibilidad en bodega en tiempo real.',
    techStack: [
      { name: 'PostgreSQL', version: '16', icon: 'postgres' },
      { name: 'Flyway', version: 'SQL', icon: 'java' },
    ],
    techJustification:
      'Las invariantes de stock y claves foráneas se refuerzan directamente en PostgreSQL 16 mediante migraciones Flyway revisadas, garantizando consistencia de inventario incluso bajo concurrencia.',
    weight: 1.6,
  },
  {
    id: 'pos-module',
    route: '/pos',
    navSelector: 'a[href="/pos"]',
    targetSelector: 'main',
    innerSelector: '.page-header, .compact-module-header',
    innerLabel: 'Emisión y detalle de venta',
    title: 'Punto de Venta y facturación (CRUD)',
    icon: 'pos',
    action: 'crud-pos',
    summary:
      'Emitimos en vivo una nueva venta con cálculo exacto del IVA Ecuador del 15 por ciento, rebajando inventario y generando el respaldo contable, y revisamos su comprobante.',
    techStack: [
      { name: 'Java BigDecimal', version: '21', icon: 'java' },
      { name: 'Spring Tx', version: 'ACID', icon: 'spring' },
    ],
    techJustification:
      'El uso de BigDecimal en Java 21 elimina errores de redondeo monetario y los límites transaccionales explícitos aseguran atomicidad entre venta, descuento de bodega y registro contable.',
    weight: 1.6,
  },
  {
    id: 'accounting-module',
    route: '/accounting',
    navSelector: 'a[href="/accounting"]',
    targetSelector: 'main',
    innerSelector: '.page-header, .compact-module-header',
    innerLabel: 'Libro diario y partida doble',
    title: 'Contabilidad y partida doble',
    icon: 'accounting',
    action: 'crud-accounting',
    summary:
      'Abrimos en vivo el detalle del asiento generado para verificar el cuadre exacto entre debe y haber, y revisamos los indicadores del resumen contable.',
    techStack: [
      { name: 'PostgreSQL', version: '16 ACID', icon: 'postgres' },
      { name: 'Spring Boot', version: '3.5.6', icon: 'spring' },
    ],
    techJustification:
      'Las reglas de cuadre contable se validan en el backend antes de confirmar la transacción en PostgreSQL 16, registrando campos de auditoría por actor y garantizando integridad financiera.',
    weight: 1.3,
  },
  {
    id: 'projects-module',
    route: '/projects',
    navSelector: 'a[href="/projects"]',
    targetSelector: 'main',
    innerSelector: '.page-header, .compact-module-header',
    innerLabel: 'CRUD de proyectos y Kanban',
    title: 'Proyectos y seguimiento operativo (CRUD)',
    icon: 'projects',
    action: 'crud-projects',
    summary:
      'Creamos en vivo un proyecto nuevo, abrimos su tablero Kanban, agregamos una tarea y actualizamos su estado para reflejar el avance operativo al instante.',
    techStack: [
      { name: 'Feature-First', version: 'SOLID', icon: 'java' },
      { name: 'React', version: '19', icon: 'react' },
    ],
    techJustification:
      'La modularidad Feature-First permite desarrollar y probar cada módulo de negocio de forma independiente, reutilizando el mismo servicio central de acceso multitenant.',
    weight: 1.8,
  },
  {
    id: 'marketing-module',
    route: '/marketing',
    navSelector: 'a[href="/marketing"]',
    targetSelector: 'main',
    innerSelector: '.page-header, .compact-module-header',
    innerLabel: 'CRUD de campañas y estados',
    title: 'Marketing y campañas comerciales (CRUD)',
    icon: 'marketing',
    action: 'crud-marketing',
    summary:
      'Creamos en vivo una campaña comercial, abrimos su detalle, avanzamos su estado operativo y la cancelamos demostrando el ciclo de vida completo.',
    techStack: [
      { name: 'Spring Boot', version: '3.5.6', icon: 'spring' },
      { name: 'TypeScript', version: '5.9', icon: 'ts' },
    ],
    techJustification:
      'Los contratos tipados entre frontend y backend aseguran coherencia en consentimientos y límites diarios de envío sin duplicar lógica de negocio.',
    weight: 1.8,
  },
  {
    id: 'settings-module',
    route: '/settings',
    navSelector: 'a[href="/settings"]',
    targetSelector: 'main',
    innerSelector: '.compact-module-header, .page-header',
    innerLabel: 'Actualización fiscal en vivo',
    title: 'Configuración fiscal de empresa (CRUD)',
    icon: 'settings',
    action: 'crud-settings',
    summary:
      'Editamos y guardamos en vivo los datos de contacto corporativo de la organización, manteniendo separado el panel de empresa del gobierno global.',
    techStack: [
      { name: 'OWASP', version: '2025', icon: 'shield' },
      { name: 'Keycloak', version: '26', icon: 'keycloak' },
    ],
    techJustification:
      'Alineado con OWASP Top 10 2025, la configuración del tenant está separada de la administración global de la plataforma para prevenir escalación de privilegios entre organizaciones.',
    weight: 1.3,
  },
  {
    id: 'ui-personalization',
    route: '/settings',
    navSelector: 'a[href="/settings"]',
    clickSelector: '[role="tab"][id*="apariencia"], button[role="tab"]:last-of-type',
    targetSelector: '.appearance-tab, .module-bar__theme-group, main',
    innerSelector: '.appearance-tab, .module-bar__theme-group',
    innerLabel: 'Tema mate, colores y accesibilidad',
    title: 'Dark Mode mate, colores y accesibilidad inclusiva',
    icon: 'settings',
    summary:
      'El usuario elige Modo Claro u Oscuro mate y 10 colores Apple guardados en base de datos para su comodidad visual, junto a accesibilidad Visión/Voz (daltonismo, alto contraste, TalkBack), búsqueda global tipo Instagram y guía activable por voz ("guía", "repetir", "cerrar").',
    techStack: [
      { name: 'PostgreSQL', version: 'RLS', icon: 'postgres' },
      { name: 'Web Speech', version: 'Voz', icon: 'react' },
      { name: 'WCAG', version: 'AA/AAA', icon: 'shield' },
    ],
    techJustification:
      'Se implementó accesibilidad (paletas para protanopía/tritanopía, alto contraste y lectura por voz) y personalización persistente bajo RLS para reducir fatiga visual, incluir a usuarios con discapacidad visual o daltonismo y facilitar el ERP a personas no contadoras.',
    weight: 1.1,
  },
  {
    id: 'role-vendedor',
    route: '/pos',
    targetSelector: '.login-form-card, .app-sidebar__nav',
    innerSelector: '.login-form-wrapper, .app-sidebar__nav',
    innerLabel: 'Logout y acceso como Vendedor',
    title: 'Cambio en vivo al rol Vendedor',
    icon: 'role',
    action: 'login-vendedor',
    demoEmail: 'vendedor@ventas.com',
    summary:
      'Cerramos la sesión administrativa e ingresamos en vivo como vendedor@ventas.com con cinco permisos comerciales. Desaparece Administración y el sistema restringe el acceso solo a su rol.',
    techStack: [
      { name: 'Keycloak', version: '26', icon: 'keycloak' },
      { name: 'PostgreSQL', version: 'RLS', icon: 'postgres' },
    ],
    techJustification:
      'Cada sesión emite un JWT propio del usuario y el backend rechaza con 403 cualquier operación fuera de sus permisos asignados, validado doblemente por las políticas RLS en base de datos.',
    weight: 1.4,
  },
  {
    id: 'role-contador',
    route: '/accounting',
    targetSelector: '.login-form-card, .app-sidebar__nav',
    innerSelector: '.login-form-wrapper, .app-sidebar__nav',
    innerLabel: 'Logout y acceso como Contador',
    title: 'Cambio en vivo al rol Contador',
    icon: 'role',
    action: 'login-contador',
    demoEmail: 'contador@contabilidad.com',
    summary:
      'Cerramos la sesión de Vendedor e ingresamos en vivo como contador@contabilidad.com con cuatro permisos financieros para operar contabilidad y consultar ventas sin privilegios administrativos.',
    techStack: [
      { name: 'Spring Security', version: '6.5', icon: 'shield' },
      { name: 'PostgreSQL', version: '16', icon: 'postgres' },
    ],
    techJustification:
      'Spring Security 6.5 junto al contexto transaccional de tenant garantizan que el rol financiero acceda exclusivamente a los recursos contables de su propia organización.',
    weight: 1.4,
  },
  {
    id: 'defense-summary',
    route: '/accounting',
    targetSelector: 'main',
    innerSelector: '.compact-module-header, .module-layout__body, main',
    innerLabel: 'Calidad y observabilidad',
    title: 'Calidad, observabilidad y cierre',
    icon: 'check',
    summary:
      'El ERP cierra su ciclo con pruebas automatizadas, seguridad verificada y observabilidad en vivo lista para producción y auditoría académica.',
    techStack: [
      { name: 'Docker', version: 'Compose', icon: 'docker' },
      { name: 'Prometheus', version: 'Grafana', icon: 'chart' },
      { name: 'CodeQL', version: 'CI 80%', icon: 'shield' },
    ],
    techJustification:
      'Docker, Prometheus, Grafana y Kibana proveen métricas y logs estructurados en local, mientras GitHub Actions exige cobertura diferencial mínima del 80 por ciento y cero alertas críticas en CodeQL.',
    weight: 0.9,
  },
]
