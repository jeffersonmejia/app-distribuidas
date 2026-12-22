// SOLID: SRP — GUIONES BREVES TÉRMINO A TÉRMINO EN LENGUAJE COTIDIANO (CONCEPTO → CÓMO USARLO → EJEMPLO).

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
          'Piénsalo como el tablero de un auto: en un vistazo ves cuánto dinero entró (Ventas), cuántas cosas te quedan en bodega (Stock) y si hay algo urgente por atender.',
        targetSelector: '.module-bar__tabs, .dashboard-page, main',
      },
      {
        id: 'dash-howto',
        phase: 'Cómo usarlo',
        title: 'Toca las pestañas de arriba',
        summary:
          'En la barra superior cambia entre Analítica (gráficos), Indicadores (números clave) y Operaciones (alertas rápidas) sin salir de esta pantalla.',
        targetSelector: '.dashboard-analytics__grid, .dashboard-page__kpis, .dashboard-page, main',
      },
      {
        id: 'dash-example',
        phase: 'Ejemplo',
        title: 'Tu revisión de 1 minuto',
        summary:
          'Al empezar el día miras cuánto vendiste este mes; si un producto marca alerta en rojo porque quedan pocos, pasas a Inventario y pides más.',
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
        title: '¿Qué es CRM y qué es RUC?',
        summary:
          'CRM es simplemente tu agenda de clientes. Aquí guardas su nombre, correo y su RUC o cédula (el número de identificación para emitirles factura).',
        targetSelector: '.compact-module-header, .page-header, main',
      },
      {
        id: 'crm-howto',
        phase: 'Cómo usarlo',
        title: 'Agrega o edita una ficha',
        summary:
          'Presiona "+ Nuevo cliente" para guardar a alguien nuevo. En la tabla puedes buscar por nombre o tocar el botón (⋮) para corregir sus datos.',
        targetSelector: 'table, .customers-page, main',
      },
      {
        id: 'crm-example',
        phase: 'Ejemplo',
        title: 'Ejemplo de un cliente nuevo',
        summary:
          'Si llega "Tienda La Esquina", creas su ficha una sola vez aquí; la próxima vez que le vendas, solo la eliges de la lista sin volver a escribir nada.',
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
        title: '¿Qué es Stock y qué es SKU?',
        summary:
          'Stock es cuántas unidades tienes guardadas hoy. SKU es el código corto de cada producto (como su apodo único) para no confundirlo con otro.',
        targetSelector: '.compact-module-header, .page-header, main',
      },
      {
        id: 'inv-howto',
        phase: 'Cómo usarlo',
        title: 'Registra productos y entradas',
        summary:
          'Usa "+ Nuevo producto" para poner precio y cantidad inicial. Si compras más mercadería o sacas algo, usa los botones de cada fila para sumar o restar.',
        targetSelector: 'table, main',
      },
      {
        id: 'inv-example',
        phase: 'Ejemplo',
        title: 'Ejemplo del día a día',
        summary:
          'Tienes 10 botellas de agua con mínimo 3. Si vendes 2 en Ventas, el sistema te deja automáticamente en 8; cuando bajes a 3 te avisará para reponer.',
        targetSelector: 'main',
      },
    ],
  },
  '/pos': {
    path: '/pos',
    moduleName: 'Ventas (POS)',
    steps: [
      {
        id: 'pos-concept',
        phase: 'Concepto',
        title: '¿Qué es POS e IVA?',
        summary:
          'POS significa "Punto de Venta" (tu caja registradora). El IVA es el 15% de impuesto que se suma al subtotal; el sistema lo calcula solo para que nunca te equivoques.',
        targetSelector: '.compact-module-header, .page-header, main',
      },
      {
        id: 'pos-howto',
        phase: 'Cómo usarlo',
        title: 'Cobra en 3 clics',
        summary:
          'Pulsa "+ Nueva venta", elige al cliente, agrega los productos con su cantidad y confirma. El comprobante se guarda y tu inventario se actualiza al instante.',
        targetSelector: 'table, main',
      },
      {
        id: 'pos-example',
        phase: 'Ejemplo',
        title: 'Ejemplo de una venta real',
        summary:
          'Vendes 2 cuadernos de $5 ($10 subtotal). El sistema suma $1,50 de IVA, cobra $11,50, descuenta 2 cuadernos de bodega y anota el dinero en Contabilidad.',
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
        title: '¿Qué es Asiento, Debe y Haber?',
        summary:
          'Un Asiento es una nota de dinero que entra o sale. "Debe" es a dónde llega el dinero (ej. tu caja) y "Haber" es de dónde salió (ej. una venta); ambos siempre suman igual.',
        targetSelector: '.compact-module-header, .page-header, main',
      },
      {
        id: 'acc-howto',
        phase: 'Cómo usarlo',
        title: 'Revisa sin saber contabilidad',
        summary:
          'No tienes que hacer cálculos a mano: cada venta crea su asiento sola. Toca "Ver detalle" para ver en qué cuenta entró el dinero y cuánto corresponde a IVA.',
        targetSelector: 'table, main',
      },
      {
        id: 'acc-example',
        phase: 'Ejemplo',
        title: 'Ejemplo simple de cuadre',
        summary:
          'Si cobras $11,50 en efectivo: en Debe entran $11,50 a tu Caja; en Haber se anota $10,00 de tu venta y $1,50 de IVA. $11,50 = $11,50, todo cuadrado.',
        targetSelector: 'main',
      },
    ],
  },
  '/projects': {
    path: '/projects',
    moduleName: 'Proyectos',
    steps: [
      {
        id: 'prj-concept',
        phase: 'Concepto',
        title: '¿Qué es un Tablero Kanban?',
        summary:
          'Es como una pizarra con 3 columnas de notas adhesivas: "Por hacer", "Haciendo" y "Listo". Así cualquiera ve rápido qué falta y qué ya terminó.',
        targetSelector: '.compact-module-header, .page-header, main',
      },
      {
        id: 'prj-howto',
        phase: 'Cómo usarlo',
        title: 'Crea metas y mueve tareas',
        summary:
          'Usa "+ Nuevo proyecto" para poner un objetivo con fecha, entra al tablero, añade tareas pequeñas y cámbialas de columna conforme avanzas.',
        targetSelector: 'table, main',
      },
      {
        id: 'prj-example',
        phase: 'Ejemplo',
        title: 'Ejemplo de avance automático',
        summary:
          'Si un proyecto tiene 2 tareas ("Comprar pintura" y "Pintar local") y marcas la primera como Completada, tu avance sube solo de 0% a 50%.',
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
        title: '¿Qué es una Campaña?',
        summary:
          'Es un mensaje o promoción que envías a tus clientes (por ejemplo un descuento). "Consentimiento" significa que el cliente aceptó recibir tus correos.',
        targetSelector: '.compact-module-header, .page-header, main',
      },
      {
        id: 'mkt-howto',
        phase: 'Cómo usarlo',
        title: 'Prepara y lanza promociones',
        summary:
          'Pulsa "+ Nueva campaña", escribe el nombre y las fechas; luego ábrela para activarla o pausarla cuando quieras.',
        targetSelector: 'table, main',
      },
      {
        id: 'mkt-example',
        phase: 'Ejemplo',
        title: 'Ejemplo de oferta rápida',
        summary:
          'Creas "Descuento Navidad 20%", la revisas en borrador y la pasas a Activa: el sistema solo la envía a quienes dieron permiso.',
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
        title: '¿Qué guardas aquí?',
        summary:
          'Es la tarjeta de presentación de tu empresa: tu logotipo, nombre legal (Razón Social), RUC, teléfono y dirección que aparecen en tus documentos.',
        targetSelector: '.compact-module-header, .page-header, main',
      },
      {
        id: 'set-howto',
        phase: 'Cómo usarlo',
        title: 'Cambia logo o datos en segundos',
        summary:
          'Sube tu logotipo para que aparezca en el menú y en la pestaña del navegador, o edita tus datos y pulsa "Guardar cambios".',
        targetSelector: 'form, main',
      },
      {
        id: 'set-example',
        phase: 'Ejemplo',
        title: 'Ejemplo práctico',
        summary:
          'Si estrenas logotipo o cambias de local, lo actualizas aquí una sola vez y toda tu plataforma se actualiza al momento.',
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
          'Es la cabina de control para revisar nuevas empresas que quieren entrar al sistema y verificar que su pago esté correcto antes de darles acceso.',
        targetSelector: '.page-header, main',
      },
      {
        id: 'adm-howto',
        phase: 'Cómo usarlo',
        title: 'Aprueba o rechaza solicitudes',
        summary:
          'Revisa el nombre, RUC y comprobante de cada solicitud pendiente y presiona Aprobar para crear su espacio, o Rechazar si falta algún dato.',
        targetSelector: 'table, main',
      },
      {
        id: 'adm-example',
        phase: 'Ejemplo',
        title: 'Ejemplo de activación',
        summary:
          'Al tocar Aprobar en una empresa nueva, el sistema le crea su cuenta privada y sus permisos en un solo paso seguro.',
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
