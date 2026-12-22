// SOLID: SRP — GUIONES BREVES Y CLAROS POR MÓDULO (CONCEPTO → CÓMO USARLO → EJEMPLO), SIN SATURACIÓN.

import type { ModuleGuideDefinition } from '../types'

export const MODULE_GUIDES: Record<string, ModuleGuideDefinition> = {
  '/': {
    path: '/',
    moduleName: 'Panel general',
    steps: [
      {
        id: 'dash-concept',
        phase: 'Concepto',
        title: '¿Qué es el Panel general?',
        summary:
          'Es el resumen ejecutivo de tu negocio: reúne en una sola vista tus ventas del mes, clientes activos, inventario crítico y salud financiera en tiempo real.',
        targetSelector: '.module-bar__tabs, .dashboard-page, main',
      },
      {
        id: 'dash-howto',
        phase: 'Cómo usarlo',
        title: 'Navega por pestañas sin recargar',
        summary:
          'Alterna entre Analítica, Indicadores, Operaciones y Gestión en la barra superior para revisar gráficos, alertas de stock bajo y últimos movimientos según tu rol.',
        targetSelector: '.dashboard-analytics__grid, .dashboard-page__kpis, .dashboard-page, main',
      },
      {
        id: 'dash-example',
        phase: 'Ejemplo',
        title: 'Ejemplo de revisión diaria',
        summary:
          'Al abrir tu jornada revisa Ventas del mes en Indicadores y pasa a Operaciones: si ves un producto bajo stock mínimo, entra a Inventario para reponerlo antes de perder ventas.',
        targetSelector: '.dashboard-page__row-2, .dashboard-page, main',
      },
    ],
  },
  '/crm': {
    path: '/crm',
    moduleName: 'Clientes (CRM)',
    steps: [
      {
        id: 'crm-concept',
        phase: 'Concepto',
        title: '¿Qué es el módulo de Clientes?',
        summary:
          'Es la libreta central de tu cartera comercial: guarda clientes con cédula o RUC validados y aislados exclusivamente para tu organización.',
        targetSelector: '.compact-module-header, .page-header, main',
      },
      {
        id: 'crm-howto',
        phase: 'Cómo usarlo',
        title: 'Registra, busca o actualiza fichas',
        summary:
          'Usa "+ Nuevo cliente" para registrar una ficha y el menú de acciones (⋮) en cada fila para ver su detalle, editar datos o desactivarlo sin perder historial.',
        targetSelector: 'table, .customers-page, main',
      },
      {
        id: 'crm-example',
        phase: 'Ejemplo',
        title: 'Ejemplo práctico de alta',
        summary:
          'Pulsa "+ Nuevo cliente", registra a Comercial Andina con RUC 1790012345001 y guarda: quedará disponible de inmediato para tus ventas y campañas.',
        targetSelector: 'main',
      },
    ],
  },
  '/inventory': {
    path: '/inventory',
    moduleName: 'Inventario',
    steps: [
      {
        id: 'inv-concept',
        phase: 'Concepto',
        title: '¿Qué controla Inventario?',
        summary:
          'Administra tu catálogo de productos (SKU, precios y mínimo de alerta) junto a las existencias reales y movimientos auditables de bodega.',
        targetSelector: '.compact-module-header, .page-header, main',
      },
      {
        id: 'inv-howto',
        phase: 'Cómo usarlo',
        title: 'Crea productos y mueve stock',
        summary:
          'Registra un producto con "+ Nuevo producto" indicando su stock inicial, y usa las acciones de cada fila para consultar disponibilidad o registrar ingresos y egresos.',
        targetSelector: 'table, main',
      },
      {
        id: 'inv-example',
        phase: 'Ejemplo',
        title: 'Ejemplo con reposición automática',
        summary:
          'Si registras 20 cajas de papel A4 con mínimo 5 y vendes 3 en Punto de Venta, el inventario bajará automáticamente a 17 sin ajustes manuales.',
        targetSelector: 'main',
      },
    ],
  },
  '/pos': {
    path: '/pos',
    moduleName: 'Punto de Venta (POS)',
    steps: [
      {
        id: 'pos-concept',
        phase: 'Concepto',
        title: '¿Qué hace Punto de Venta?',
        summary:
          'Emite ventas calculando precios e IVA (15%) en el servidor, descontando inventario y creando el asiento contable en una sola operación segura.',
        targetSelector: '.compact-module-header, .page-header, main',
      },
      {
        id: 'pos-howto',
        phase: 'Cómo usarlo',
        title: 'Emite una venta paso a paso',
        summary:
          'Haz clic en "+ Nueva venta", selecciona el producto del inventario, indica la cantidad y presiona Confirmar venta; luego puedes abrir el detalle del comprobante.',
        targetSelector: 'table, main',
      },
      {
        id: 'pos-example',
        phase: 'Ejemplo',
        title: 'Ejemplo con cálculo de IVA',
        summary:
          'Al vender 2 unidades de un producto de $10,00, el sistema cobra $23,00 ($20,00 + $3,00 de IVA), descuenta 2 unidades en bodega y cuadra el asiento en Contabilidad.',
        targetSelector: 'main',
      },
    ],
  },
  '/accounting': {
    path: '/accounting',
    moduleName: 'Contabilidad',
    steps: [
      {
        id: 'acc-concept',
        phase: 'Concepto',
        title: '¿Qué es el Libro Diario?',
        summary:
          'Registra cada movimiento económico bajo partida doble: el total del Debe siempre coincide exactamente con el Haber y se audita automáticamente.',
        targetSelector: '.compact-module-header, .page-header, main',
      },
      {
        id: 'acc-howto',
        phase: 'Cómo usarlo',
        title: 'Verifica cuadres y resumen',
        summary:
          'Abre "Ver detalle" en cualquier asiento para comprobar sus líneas de Debe y Haber, o cambia a la pestaña Resumen para ver tus totales financieros.',
        targetSelector: 'table, main',
      },
      {
        id: 'acc-example',
        phase: 'Ejemplo',
        title: 'Ejemplo de asiento automático',
        summary:
          'Tras una venta de $23,00 verás $23,00 en Caja (Debe) contra $20,00 en Ingresos y $3,00 en IVA por Pagar (Haber), siempre balanceado.',
        targetSelector: 'main',
      },
    ],
  },
  '/projects': {
    path: '/projects',
    moduleName: 'Proyectos y Tareas',
    steps: [
      {
        id: 'prj-concept',
        phase: 'Concepto',
        title: '¿Para qué sirve Proyectos?',
        summary:
          'Organiza metas con fecha de inicio y fin dividiéndolas en tareas en un tablero Kanban que calcula automáticamente tu porcentaje de avance.',
        targetSelector: '.compact-module-header, .page-header, main',
      },
      {
        id: 'prj-howto',
        phase: 'Cómo usarlo',
        title: 'Crea proyectos y mueve tareas',
        summary:
          'Crea un proyecto con "+ Nuevo proyecto", abre "Ver tablero", añade tareas y cambia su estado entre Pendiente, En progreso y Completada.',
        targetSelector: 'table, main',
      },
      {
        id: 'prj-example',
        phase: 'Ejemplo',
        title: 'Ejemplo de avance en vivo',
        summary:
          'Si un proyecto tiene 2 tareas y marcas una como Completada en su tablero, el indicador de progreso sube al instante de 0% a 50%.',
        targetSelector: 'main',
      },
    ],
  },
  '/marketing': {
    path: '/marketing',
    moduleName: 'Marketing',
    steps: [
      {
        id: 'mkt-concept',
        phase: 'Concepto',
        title: '¿Qué gestiona Marketing?',
        summary:
          'Planifica campañas promocionales por correo con plantillas reutilizables, respetando consentimientos activos y límites diarios de envío.',
        targetSelector: '.compact-module-header, .page-header, main',
      },
      {
        id: 'mkt-howto',
        phase: 'Cómo usarlo',
        title: 'Crea y activa campañas',
        summary:
          'Usa "+ Nueva campaña" para definir fechas y objetivo; luego abre "Ver detalle" para pasarla a Activa, enviarla o cancelarla en cualquier momento.',
        targetSelector: 'table, main',
      },
      {
        id: 'mkt-example',
        phase: 'Ejemplo',
        title: 'Ejemplo de campaña navideña',
        summary:
          'Crea la campaña "Promo Navidad" en borrador, revisa su detalle y muévela a Activa: el sistema enviará solo a clientes con consentimiento vigente.',
        targetSelector: 'main',
      },
    ],
  },
  '/settings': {
    path: '/settings',
    moduleName: 'Configuración',
    steps: [
      {
        id: 'set-concept',
        phase: 'Concepto',
        title: '¿Qué administras en Configuración?',
        summary:
          'Es el perfil fiscal y de contacto de tu empresa: razón social, RUC, dirección y correo que respaldan tus operaciones en toda la plataforma.',
        targetSelector: '.compact-module-header, .page-header, main',
      },
      {
        id: 'set-howto',
        phase: 'Cómo usarlo',
        title: 'Actualiza datos al instante',
        summary:
          'Edita los campos que necesites y presiona Guardar cambios para actualizar la información visible en la barra superior de tu organización.',
        targetSelector: 'form, main',
      },
      {
        id: 'set-example',
        phase: 'Ejemplo',
        title: 'Ejemplo de cambio de dirección',
        summary:
          'Si tu negocio cambia de oficina, actualiza la dirección aquí y guarda: todo tu equipo verá el dato actualizado sin cerrar sesión.',
        targetSelector: 'main',
      },
    ],
  },
  '/admin': {
    path: '/admin',
    moduleName: 'Administración Global',
    steps: [
      {
        id: 'adm-concept',
        phase: 'Concepto',
        title: '¿Qué es Administración Global?',
        summary:
          'Es el panel exclusivo de gobierno de la plataforma para supervisar nuevas organizaciones registradas y validar sus pagos antes de activarlas.',
        targetSelector: '.page-header, main',
      },
      {
        id: 'adm-howto',
        phase: 'Cómo usarlo',
        title: 'Aprueba o rechaza solicitudes',
        summary:
          'Revisa el plan, RUC y comprobante de cada empresa pendiente y usa Aprobar para aprovisionar su espacio o Rechazar con una observación.',
        targetSelector: 'table, main',
      },
      {
        id: 'adm-example',
        phase: 'Ejemplo',
        title: 'Ejemplo de alta atómica',
        summary:
          'Al aprobar una solicitud pagada, el sistema crea el tenant, la membresía y los permisos del plan en una sola transacción ACID.',
        targetSelector: 'main',
      },
    ],
  },
}

export function getGuideForPath(pathname: string): ModuleGuideDefinition {
  if (MODULE_GUIDES[pathname]) {
    return MODULE_GUIDES[pathname]
  }
  const matched = Object.keys(MODULE_GUIDES)
    .filter((key) => key !== '/')
    .find((key) => pathname === key || pathname.startsWith(`${key}/`))
  return matched ? MODULE_GUIDES[matched] : MODULE_GUIDES['/']
}
