// SOLID: SRP — DEFINE LAS GUÍAS EDUCATIVAS POR MÓDULO (CONCEPTO BÁSICO, USO PASO A PASO Y EJEMPLO REAL).

import type { ModuleGuideDefinition } from '../types'

export const MODULE_GUIDES: Record<string, ModuleGuideDefinition> = {
  '/': {
    path: '/',
    moduleName: 'Panel general',
    tagline: 'Tu centro de control para tomar decisiones rápidas con datos reales.',
    steps: [
      {
        kind: 'concept',
        badge: '1 · Concepto básico',
        title: '¿Qué es el Panel general (Dashboard)?',
        body: 'Es la pantalla de resumen ejecutivo de tu empresa. Reúne en un solo lugar las métricas clave de ventas, clientes, inventario, proyectos y contabilidad sin tener que abrir cada módulo por separado.',
        bullets: [
          'Muestra indicadores en tiempo real calculados desde la base de datos de tu organización.',
          'Divide la información en pestañas: Analítica, Indicadores, Operaciones y Gestión y Finanzas.',
          'Respeta tu rol: solo visualizas los datos autorizados para tu perfil.',
        ],
      },
      {
        kind: 'howto',
        badge: '2 · Cómo usarlo',
        title: 'Recorre las pestañas según lo que necesites revisar',
        body: 'Usa las pestañas superiores de la barra para cambiar de vista sin recargar la página y detectar alertas a tiempo.',
        bullets: [
          'En "Analítica" observa tendencias de ingresos y distribución financiera.',
          'En "Indicadores" revisa Ventas del mes, Cartera, Clientes activos y Stock bajo.',
          'En "Operaciones" identifica productos con stock crítico y últimas ventas emitidas.',
        ],
      },
      {
        kind: 'example',
        badge: '3 · Ejemplo práctico',
        title: 'Revisión matutina de negocio en 1 minuto',
        body: 'Al iniciar el día, abre "Indicadores" para verificar cuánto llevas facturado en el mes. Luego pasa a "Operaciones": si ves un producto en stock crítico, haz clic para ir a Inventario y reponer existencias antes de perder ventas.',
        bullets: [
          'Ventas del mes refleja el acumulado real con IVA del mes actual.',
          'Si un módulo falla temporalmente, puedes usar "Reintentar" sin afectar el resto del panel.',
        ],
        exampleBox: {
          label: 'Caso real',
          content: 'Ventas del mes: $1 250,00 · Stock crítico: Taladro inalámbrico (2 unidades < mínimo 5) → Acción: registrar ingreso de bodega en Inventario.',
        },
      },
    ],
  },
  '/crm': {
    path: '/crm',
    moduleName: 'Clientes (CRM)',
    tagline: 'Centraliza tu cartera de clientes y su historial comercial.',
    steps: [
      {
        kind: 'concept',
        badge: '1 · Concepto básico',
        title: '¿Qué es un CRM y para qué sirve?',
        body: 'CRM (Customer Relationship Management) es la base de datos ordenada de todos tus clientes. Te evita perder contactos en hojas sueltas y valida identificaciones antes de facturar o enviar campañas.',
        bullets: [
          'Cada cliente pertenece exclusivamente a tu empresa (aislamiento multitenant).',
          'Valida cédula ecuatoriana (10 dígitos) o RUC (13 dígitos) sin duplicados.',
          'Los clientes nunca se borran bruscamente: se desactivan (baja lógica) para conservar historial.',
        ],
      },
      {
        kind: 'howto',
        badge: '2 · Cómo usarlo',
        title: 'Registra, busca, edita o desactiva clientes',
        body: 'Desde el botón "+ Nuevo cliente" abres el panel lateral de registro. Usa el buscador y los filtros de estado para encontrar cualquier ficha en segundos.',
        bullets: [
          'Haz clic en "+ Nuevo cliente" y completa nombre, cédula/RUC, correo y teléfono.',
          'En la columna de acciones (⋮) puedes Ver detalle, Editar o Desactivar un cliente.',
          'La tabla pagina de 5 en 5 para mantener la respuesta rápida.',
        ],
      },
      {
        kind: 'example',
        badge: '3 · Ejemplo práctico',
        title: 'Alta de un cliente nuevo antes de venderle',
        body: 'Imagina que llega "Comercial Andina S.A." a comprar por primera vez. Creas su ficha una sola vez y queda lista para CRM, Ventas y Marketing.',
        bullets: [
          'Nombre: Comercial Andina S.A. · RUC: 1790012345001 · Correo: compras@andina.ec.',
          'Si luego cambia de teléfono, solo abres ⋮ → Editar y guardas.',
        ],
        exampleBox: {
          label: 'Ejemplo listo para probar',
          content: '1) Clic en "+ Nuevo cliente" → 2) Ingresa datos válidos → 3) Clic en "Guardar" → 4) Verifica el cliente en la lista y prueba "Ver detalle".',
        },
      },
    ],
  },
  '/inventory': {
    path: '/inventory',
    moduleName: 'Inventario',
    tagline: 'Controla catálogo, existencias disponibles y movimientos de bodega.',
    steps: [
      {
        kind: 'concept',
        badge: '1 · Concepto básico',
        title: '¿Qué gestiona el módulo de Inventario?',
        body: 'Controla qué productos vendes (catálogo con SKU y precios) y cuántas unidades tienes realmente en bodega (stock disponible, reservado y mínimo de alerta).',
        bullets: [
          'El precio de venta del catálogo es la fuente oficial que usa el Punto de Venta.',
          'Cada entrada o salida queda registrada como movimiento auditable (Kardex).',
          'Si el stock baja del mínimo definido, el sistema alerta automáticamente.',
        ],
      },
      {
        kind: 'howto',
        badge: '2 · Cómo usarlo',
        title: 'Crea productos y registra ingresos o egresos',
        body: 'Al crear un producto puedes ingresar su stock inicial en una sola operación atómica. Después usa movimientos para reponer mercadería.',
        bullets: [
          'Haz clic en "+ Nuevo producto" y define SKU único, precio compra/venta, stock inicial y mínimo.',
          'Usa el menú de acciones (⋮) para consultar disponibilidad o registrar ingresos/egresos.',
          'Filtra por categoría o busca por nombre/SKU.',
        ],
      },
      {
        kind: 'example',
        badge: '3 · Ejemplo práctico',
        title: 'Ingreso de mercadería nueva',
        body: 'Recibes 20 cajas de papel A4 de tu proveedor. Creas el producto con stock inicial 20 y mínimo 5.',
        bullets: [
          'SKU: PAP-A4-001 · Precio venta: $4,50 · Stock inicial: 20 · Stock mínimo: 5.',
          'Al vender 3 unidades en POS, tu inventario bajará automáticamente a 17.',
        ],
        exampleBox: {
          label: 'Regla clave',
          content: 'Nunca necesitas restar el stock a mano tras una venta: POS e Inventario operan en una sola transacción ACID.',
        },
      },
    ],
  },
  '/pos': {
    path: '/pos',
    moduleName: 'Punto de Venta (POS)',
    tagline: 'Emite ventas seguras con cálculo de IVA en servidor y rebaja automática de stock.',
    steps: [
      {
        kind: 'concept',
        badge: '1 · Concepto básico',
        title: '¿Cómo funciona el Punto de Venta (POS)?',
        body: 'Es el módulo donde registras cada venta al cliente. A diferencia de una calculadora manual, el servidor calcula precios e IVA (15%), descuenta el stock y genera el asiento contable en el mismo instante.',
        bullets: [
          'Cálculo seguro en backend: evita errores de redondeo o alteración de precios.',
          'Si no hay suficiente stock, la venta se rechaza completa sin dejar datos a medias.',
          'Cada venta confirmada genera automáticamente su respaldo en Contabilidad.',
        ],
      },
      {
        kind: 'howto',
        badge: '2 · Cómo usarlo',
        title: 'Emite una venta en 3 clics',
        body: 'Abre "+ Nueva venta", selecciona uno o más productos del inventario, indica la cantidad y confirma.',
        bullets: [
          'Haz clic en "+ Nueva venta".',
          'Elige el producto del catálogo, agrega la línea y ajusta la cantidad.',
          'Presiona "Confirmar venta" y luego consulta el comprobante en "Ver detalle".',
        ],
      },
      {
        kind: 'example',
        badge: '3 · Ejemplo práctico',
        title: 'Venta de 2 unidades con IVA 15%',
        body: 'Vendes 2 unidades de un producto cuyo precio unitario es $10,00.',
        bullets: [
          'Subtotal neto: $20,00 · IVA (15%): $3,00 · Total cobrado: $23,00.',
          'Resultado automático: stock -2 unidades, venta confirmada en POS y asiento cuadrado en Contabilidad.',
        ],
        exampleBox: {
          label: 'Comprobación rápida',
          content: 'Tras confirmar la venta, entra a Contabilidad y verás el asiento contable generado automáticamente por $23,00.',
        },
      },
    ],
  },
  '/accounting': {
    path: '/accounting',
    moduleName: 'Contabilidad',
    tagline: 'Libro diario con partida doble balanceada y auditoría financiera.',
    steps: [
      {
        kind: 'concept',
        badge: '1 · Concepto básico',
        title: '¿Qué es la partida doble en Contabilidad?',
        body: 'Cada movimiento económico registra de dónde sale y a dónde entra el dinero: la suma del Debe siempre debe ser exactamente igual a la suma del Haber.',
        bullets: [
          'Las ventas del POS crean asientos contables automáticamente.',
          'PostgreSQL refuerza el cuadre contable antes de guardar cualquier transacción.',
          'Los asientos confirmados no se borran: se corrigen mediante un asiento de reverso auditable.',
        ],
      },
      {
        kind: 'howto',
        badge: '2 · Cómo usarlo',
        title: 'Consulta asientos, verifica cuadres y revisa el resumen',
        body: 'Explora el libro diario por fecha o referencia, abre el detalle de cada asiento para ver sus líneas de Debe/Haber y cambia a la pestaña Resumen.',
        bullets: [
          'Haz clic en "Ver detalle" en cualquier asiento para comprobar que está balanceado.',
          'Usa la pestaña "Resumen" para ver totales de ingresos, impuestos y cuentas.',
          'Si tienes permiso, puedes registrar asientos manuales o emitir reversos.',
        ],
      },
      {
        kind: 'example',
        badge: '3 · Ejemplo práctico',
        title: 'Lectura de un asiento generado por venta',
        body: 'Por una venta de $23,00 ($20,00 subtotal + $3,00 IVA), verás:',
        bullets: [
          'Debe: Caja / Bancos → $23,00.',
          'Haber: Ingresos por Ventas → $20,00 + IVA por Pagar → $3,00.',
        ],
        exampleBox: {
          label: 'Verificación de cuadre',
          content: 'Total Debe ($23,00) = Total Haber ($23,00) → Asiento balanceado y listo para reportes.',
        },
      },
    ],
  },
  '/projects': {
    path: '/projects',
    moduleName: 'Proyectos y Tareas',
    tagline: 'Organiza entregables internos y de clientes con tableros Kanban.',
    steps: [
      {
        kind: 'concept',
        badge: '1 · Concepto básico',
        title: '¿Cómo organizar trabajo con Proyectos y Kanban?',
        body: 'Un proyecto agrupa un objetivo con fecha de inicio y fin, y se divide en tareas pequeñas que avanzan por columnas de estado (Pendiente → En progreso → Completada).',
        bullets: [
          'Calcula automáticamente el porcentaje de avance según tareas completadas.',
          'Permite asignar prioridades para que el equipo sepa qué atender primero.',
          'Todo queda visible en el resumen de Gestión del Panel general.',
        ],
      },
      {
        kind: 'howto',
        badge: '2 · Cómo usarlo',
        title: 'Crea un proyecto y mueve sus tareas',
        body: 'Primero crea el proyecto principal y luego abre su tablero para agregar tareas y actualizar estados.',
        bullets: [
          'Clic en "+ Nuevo proyecto" con nombre, descripción y fechas.',
          'Abre "Ver tablero" en la fila del proyecto.',
          'Agrega tareas con "+ Nueva tarea" y cambia su estado desde el selector de cada tarjeta.',
        ],
      },
      {
        kind: 'example',
        badge: '3 · Ejemplo práctico',
        title: 'Implementación de tienda online',
        body: 'Creas el proyecto "Lanzamiento Tienda Q1" y le agregas 2 tareas: "Subir catálogo" y "Configurar entregas".',
        bullets: [
          'Cuando cambias "Subir catálogo" a Completada, el avance sube de 0% a 50% al instante.',
        ],
        exampleBox: {
          label: 'Buena práctica',
          content: 'Divide proyectos grandes en tareas de 1 a 2 días para ver avance real cada semana.',
        },
      },
    ],
  },
  '/marketing': {
    path: '/marketing',
    moduleName: 'Marketing',
    tagline: 'Diseña campañas comerciales respetando consentimientos y límites de envío.',
    steps: [
      {
        kind: 'concept',
        badge: '1 · Concepto básico',
        title: '¿Qué hace el módulo de Marketing?',
        body: 'Te permite planificar campañas promocionales por correo electrónico usando plantillas reutilizables y verificando siempre el consentimiento del cliente.',
        bullets: [
          'Controla el ciclo de vida: Borrador → Activa → Completada o Cancelada.',
          'Respeta límites diarios de envío SMTP para proteger la reputación de tu dominio.',
          'Solo envía a contactos que autorizaron recibir comunicaciones.',
        ],
      },
      {
        kind: 'howto',
        badge: '2 · Cómo usarlo',
        title: 'Crea tu campaña y gestiona su estado',
        body: 'Define nombre, objetivo y fechas de la campaña; luego abre su detalle para activarla, enviarla o cancelarla.',
        bullets: [
          'Haz clic en "+ Nueva campaña" y completa los datos básicos.',
          'Abre "Ver detalle" para avanzar el estado a Activa o Cancelar.',
          'Gestiona plantillas y consentimientos desde las pestañas superiores.',
        ],
      },
      {
        kind: 'example',
        badge: '3 · Ejemplo práctico',
        title: 'Campaña de temporada navideña',
        body: 'Creas la campaña "Promo Navidad 20% OFF" con vigencia del 15 al 31 de diciembre.',
        bullets: [
          '1) Creas en Borrador → 2) Revisas el detalle → 3) Mueves a Activa para habilitar el envío controlado.',
        ],
        exampleBox: {
          label: 'Cumplimiento',
          content: 'El sistema omite automáticamente clientes sin consentimiento activo antes de disparar correos.',
        },
      },
    ],
  },
  '/settings': {
    path: '/settings',
    moduleName: 'Configuración',
    tagline: 'Administra la identidad fiscal y preferencias de tu organización.',
    steps: [
      {
        kind: 'concept',
        badge: '1 · Concepto básico',
        title: '¿Qué configuras aquí?',
        body: 'Los datos fiscales y de contacto de tu empresa (razón social, RUC, dirección y correo) que se muestran en la barra superior y respaldan tus comprobantes.',
        bullets: [
          'Los cambios aplican únicamente a tu empresa actual.',
          'Está separado de la administración global de la plataforma por seguridad.',
        ],
      },
      {
        kind: 'howto',
        badge: '2 · Cómo usarlo',
        title: 'Actualiza los datos de tu organización',
        body: 'Edita los campos necesarios y guarda los cambios para reflejarlos inmediatamente en la interfaz.',
        bullets: [
          'Verifica que el RUC y correo corporativo estén actualizados.',
          'Presiona "Guardar cambios" y confirma el mensaje de éxito.',
        ],
      },
      {
        kind: 'example',
        badge: '3 · Ejemplo práctico',
        title: 'Cambio de dirección o teléfono comercial',
        body: 'Si tu negocio abre una nueva matriz, actualiza la dirección en Configuración y al instante se reflejará en todo el entorno de tu empresa.',
        bullets: [
          'No necesitas cerrar sesión para ver el nombre o RUC actualizados en la barra superior.',
        ],
        exampleBox: {
          label: 'Seguridad',
          content: 'Solo perfiles con permiso de administración de empresa pueden modificar estos parámetros.',
        },
      },
    ],
  },
  '/admin': {
    path: '/admin',
    moduleName: 'Administración Global',
    tagline: 'Gobierno de nuevas empresas, revisión de pagos y provisión ACID.',
    steps: [
      {
        kind: 'concept',
        badge: '1 · Concepto básico',
        title: '¿Para qué sirve Administración Global?',
        body: 'Es un módulo exclusivo del Administrador Global para supervisar solicitudes de nuevas organizaciones, verificar pagos y habilitar o rechazar cuentas.',
        bullets: [
          'Invisible para usuarios regulares (protegido por RBAC y RLS en servidor).',
          'Aprobar una solicitud crea el tenant, su membresía y sus permisos en una transacción ACID.',
        ],
      },
      {
        kind: 'howto',
        badge: '2 · Cómo usarlo',
        title: 'Revisa y procesa solicitudes pendientes',
        body: 'Verifica la razón social, RUC, plan elegido y comprobante de PayPal antes de aprobar o rechazar.',
        bullets: [
          'Revisa la tabla de solicitudes ordenadas por fecha.',
          'Usa "Aprobar" para aprovisionar la empresa o "Rechazar" dejando una nota clara.',
        ],
      },
      {
        kind: 'example',
        badge: '3 · Ejemplo práctico',
        title: 'Aprobación de nueva empresa',
        body: 'Una empresa paga el plan Profesional y aparece como Pendiente. Al hacer clic en Aprobar, el cliente queda habilitado inmediatamente con sus permisos de plan.',
        bullets: [
          'Toda aprobación queda auditada con fecha y actor administrador.',
        ],
        exampleBox: {
          label: 'Integridad ACID',
          content: 'Si falla cualquier paso del alta, la base revierte toda la operación sin crear empresas incompletas.',
        },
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
