<h1 align="center">Plataforma ERP + CRM Multitenant</h1>

<p align="center">
  ERP contable y CRM modular y multitenant construido con <strong>Spring Boot</strong> y <strong>React</strong>.<br/>
  Una base de datos PostgreSQL compartida, aislamiento estricto entre tenants con Row-Level Security
  y una arquitectura hexagonal organizada por features.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Java-21-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white" />
  <img src="https://img.shields.io/badge/Spring_Boot-3.5-6DB33F?style=for-the-badge&logo=springboot&logoColor=white" />
  <img src="https://img.shields.io/badge/Spring_Security-OAuth2_Resource_Server-6DB33F?style=for-the-badge&logo=springsecurity&logoColor=white" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" />
  <img src="https://img.shields.io/badge/Flyway-CC0200?style=for-the-badge&logo=flyway&logoColor=white" />
  <br/>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" />
  <img src="https://img.shields.io/badge/SonarQube-4E9BCD?style=for-the-badge&logo=sonarqube&logoColor=white" />
  <img src="https://img.shields.io/badge/k6-7D64FF?style=for-the-badge&logo=k6&logoColor=white" />
  <img src="https://img.shields.io/badge/Playwright-2EAD33?style=for-the-badge&logo=playwright&logoColor=white" />
</p>

## Descripción general

Este repositorio contiene una plataforma ERP + CRM multitenant en desarrollo: su base técnica modular, las features de negocio, el frontend y los servicios de desarrollo. La fecha objetivo para completar y aceptar el producto listo para producción es el domingo 13 de diciembre de 2026; el despliegue productivo es una etapa posterior y no forma parte de este cierre. El alcance y las condiciones de aceptación están en [`docs/tasks/REL-001.md`](docs/tasks/REL-001.md).

## Módulos

| Módulo | Descripción |
|---|---|
| **Tenancy y Onboarding** | Tenants, membresías, permisos explícitos, registro con planes PayPal Sandbox e aprobación administrativa |
| **Billing** | 3 planes de suscripción, pago con PayPal y registro obligatorio de la empresa en el primer ingreso |
| **Identity** | Validación de JWT (OAuth 2.0 Resource Server), federación OIDC/Keycloak y recuperación de contraseña |
| **Dashboard** | Analítica visual (ingresos, comparativa financiera, salud de cartera), operaciones y métricas de gestión |
| **CRM** | Gestión integral de clientes con validación de cédula/RUC, estados, búsqueda y baja lógica |
| **Inventory** | Catálogo de productos, stock inicial atómico, disponibilidad y movimientos de bodega |
| **POS** | Punto de venta con cálculo de IVA 15% en servidor, rebaja atómica de stock y emisión contable |
| **Accounting** | Libro diario, partida doble balanceada por dominio y trigger diferido en PostgreSQL, reversos y resumen |
| **Projects** | Proyectos, tablero Kanban de tareas con prioridad, estados y porcentaje de avance |
| **Marketing** | Campañas comerciales, plantillas de correo, gestión de consentimientos y envío controlado por SMTP |
| **Settings** | Configuración fiscal de empresa (SRI, contacto, apariencia y usuarios del tenant) |
| **Demo Tour** | Recorrido guiado interactivo (enfoque Ejecutivo/Técnico) con ejecución CRUD en vivo en cada sección |

## Principios de ingeniería (ACID y SOLID)

- **ACID en persistencia y transacciones**:
  - **Atomicidad**: límites transaccionales explícitos con `TransactionTemplate` (`PROPAGATION_REQUIRES_NEW` y `PROPAGATION_MANDATORY`) centralizados en `TenantAccessService`. Las ventas (`POS → Inventory → Accounting`) y el alta de producto con stock inicial se ejecutan como una única transacción todo o nada.
  - **Consistencia**: invariantes en dominio (`SaleJournal`, `Stock`) reforzadas en PostgreSQL con restricciones `CHECK`, `UNIQUE` y `FOREIGN KEY` compuestas por `tenant_id`, más triggers diferidos (`DEFERRABLE INITIALLY DEFERRED`) que garantizan partida doble balanceada al confirmar la transacción.
  - **Aislamiento**: bloqueos transaccionales `pg_advisory_xact_lock` en escrituras críticas (`Inventory`, `Accounting`, `Marketing`), contexto local a la transacción (`set_config(..., true)`) y políticas `ENABLE`/`FORCE ROW LEVEL SECURITY`.
  - **Durabilidad**: PostgreSQL 16 con migraciones versionadas en Flyway (`ddl-auto=validate`) y separación de privilegios entre `erp_migrator` y `erp_runtime`.
- **SOLID en backend y frontend**:
  - **SRP**: separación clara por feature y capa (`presentation`, `application`, `domain`, `infrastructure`; y `pages`, `components`, `services`, `types`, `utils` en frontend).
  - **OCP**: fábricas de repositorios por fuente de datos (`api`/`mock`) en frontend, componentes extensibles por props y operaciones transaccionales extensibles mediante callbacks (`TenantOperation<T>`).
  - **LSP**: implementaciones intercambiables detrás de puertos (`*Store`/`*Persistence`, `*Api`/`*Mock`).
  - **ISP**: contratos pequeños por capacidad en `features/*/api/` y repositorios dedicados por módulo.
  - **DIP**: casos de uso y controladores dependen de puertos/interfaces (`api/*`, `application/port/out/*`), nunca de JPA o transporte concreto.

## Arquitectura

- **Organización por features**: cada módulo de negocio vive en su propio paquete dentro de `com.erp.features`.
- **Arquitectura hexagonal dentro de cada feature**: `domain`, `application` (casos de uso y puertos), `infrastructure` (persistencia JPA) y `presentation` (controladores REST).
- **Multitenancy con base de datos compartida**: cada fila de negocio tiene una columna `tenant_id` obligatoria.

```mermaid
flowchart LR
    FE[Frontend<br/>React + TypeScript] -->|Bearer JWT<br/>X-Tenant-ID| API
    IdP[Proveedor<br/>OpenID Connect] -. emite el token .-> FE
    subgraph API[Backend Spring Boot]
        ID[identity<br/>validación de JWT] --> TN[tenancy<br/>membresía + permiso]
        TN --> F[features<br/>CRM, Accounting, Inventory,<br/>POS, Projects, Marketing]
    end
    F --> DB[(PostgreSQL<br/>tenant_id + RLS)]
```

### Estructura de una feature

```
features/<modulo>/
├── api/              # Contrato público usado por otras features
├── application/      # Casos de uso (servicios) y puertos
├── domain/           # Entidades y reglas de negocio
├── infrastructure/   # Entidades JPA, repositorios y adaptadores
└── presentation/     # Controladores REST y manejo de errores
```

## Seguridad y multitenancy

**Autenticación**
- El backend es un **OAuth 2.0 Resource Server**: valida tokens emitidos por un proveedor externo OpenID Connect y nunca almacena contraseñas.
- Cada petición protegida envía `Authorization: Bearer <token>`. Se verifican la firma y los claims `iss`, `aud`, `exp`, `nbf` y `sub`; el actor se identifica únicamente por `sub` (UUID).
- El emisor y la audiencia se configuran por entorno con `AUTH_ISSUER_URI` y `AUTH_AUDIENCE`.

**Aislamiento entre tenants**
- El cliente selecciona el tenant con el encabezado `X-Tenant-ID`. Es solo un selector, nunca una prueba de autorización.
- El módulo `tenancy` verifica que exista una **membresía activa** y el **permiso requerido** antes de acceder a cualquier dato de negocio. Los permisos son códigos explícitos por membresía; no existen roles globales.
- El contexto del tenant se establece como configuración de PostgreSQL **local a la transacción**, por lo que nunca se filtra entre conexiones del pool.
- Las políticas de **Row-Level Security** limitan lecturas y escrituras al tenant actual y **fallan cerradas** cuando no hay contexto de tenant.
- El rol de base de datos en ejecución no es superusuario, no tiene `BYPASSRLS` y no es dueño de las tablas; las migraciones usan credenciales separadas.

| Respuesta | Cuándo |
|---|---|
| `401 Unauthorized` | Token ausente o inválido |
| `403 Forbidden` | Tenant ausente o mal formado, membresía revocada o permiso insuficiente |

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Backend | Java 21, Spring Boot 3.5, Spring Web, Spring Data JPA, Spring Security (OAuth2 Resource Server), Spring Mail |
| Base de datos | PostgreSQL 16, migraciones con Flyway, Row-Level Security |
| Documentación de API | springdoc-openapi (Swagger UI) |
| Frontend | React 19, TypeScript, Vite 8 |
| Pruebas backend | JUnit 5, Spring Security Test, Testcontainers (PostgreSQL 16), JaCoCo |
| Pruebas frontend y E2E | Vitest, Testing Library, oxlint, Playwright (Chromium) |
| Calidad y observabilidad | CodeQL, SonarQube local, k6, Prometheus, Grafana, Kibana |
| DevOps | Docker Compose, GitHub Actions, Azure Container Apps, Commitlint |

## Estructura del repositorio

```
app-distribuidas/
├── backend/                 # Aplicación Spring Boot (com.erp)
│   └── src/
│       ├── main/java/com/erp/features/   # tenancy, identity, crm, accounting, inventory, pos, projects, marketing
│       ├── main/resources/db/migration/  # Migraciones Flyway por módulo (Code First + RLS)
│       └── test/                         # Pruebas unitarias, RLS, integración, seguridad HTTP y E2E transversal
├── frontend/                # React + TypeScript + Vite
│   ├── e2e/
│   │   ├── specs/           # Recorridos QA-006 contra backend + Keycloak local
│   │   └── self-test/       # Suite E2E autónoma de todos los módulos en Chromium
│   └── src/
│       ├── app/             # Layouts, providers y router
│       ├── components/      # UI reutilizable (Button, Card, Table, Drawer, Pagination, ...)
│       └── features/        # dashboard, identity, onboarding, crm, inventory, pos, accounting, projects, marketing, settings, demo-tour
├── scripts/                 # Orquestador de auto-pruebas (self-test.mjs) y utilidades locales
├── docker/                  # compose.yml (PostgreSQL), compose.sonarqube.yml, observabilidad local
├── docs/                    # Documentación de arquitectura, multitenancy, autenticación, pruebas y calidad
└── .github/
    ├── workflows/           # CI: quality gate, commitlint, auto-develop, deploy-develop
    └── projects/            # Definición de tareas y herramienta de sincronización con GitHub Projects
```

## Despliegue en Azure (Azure Container Apps con HTTPS)

Se reemplazó el esquema inicial con Azure Container Instances (`*.azurecontainer.io`, solo HTTP) por **Azure Container Apps (`cae-appdist-develop` en `brazilsouth`)** con el fin de contar con **HTTPS administrado con certificado TLS válido** (`https://*.brazilsouth.azurecontainerapps.io`) sin requerir certificados manuales.

- **Motivo técnico:** los proveedores de identidad externos (Google OAuth 2.0 y Microsoft Entra ID) exigen estrictamente `https://` en los *Authorized redirect URIs* para cualquier dominio público; migrar a Azure Container Apps habilita el registro de los endpoints OAuth/OIDC de Keycloak y la **autenticación federada en producción** (Google / Microsoft) manteniendo el flujo Authorization Code + PKCE con tokens únicamente en memoria.
- **Servicios desplegados con HTTPS:**
  - Frontend (React + Nginx): `https://ca-frontend-develop.redisland-9e8d056f.brazilsouth.azurecontainerapps.io`
  - Backend (Spring Boot Resource Server): `https://ca-backend-develop.redisland-9e8d056f.brazilsouth.azurecontainerapps.io`
  - Keycloak (OIDC / Broker federado): `https://ca-keycloak-develop.redisland-9e8d056f.brazilsouth.azurecontainerapps.io`
- **Arranque local equivalente:** ejecutar `.\pipelines\local.ps1` desde la raíz del repositorio.

## Puesta en marcha

Para una copia limpia en Windows, sigue la [guía de ejecución local y recuperación](docs/ejecucion-local.md). Incluye PowerShell, PostgreSQL, roles separados de runtime y migración, requisitos OIDC, frontend y SonarQube opcional.

El proyecto usa Java 21, Maven, Node.js 24 y Docker Compose. PostgreSQL local se publica solo en `127.0.0.1:5432`. El modo predeterminado del frontend usa datos simulados; para probar la API se necesita, además, un proveedor de identidad y una membresía autorizada.

## Pruebas automatizadas y End-to-End

El repositorio incluye un orquestador único (`scripts/self-test.mjs`) que ejecuta todas las capas de verificación automáticamente:

```powershell
# Auto-verificación completa (backend Maven + Testcontainers, lint, build, Vitest y Playwright E2E)
npm run test:all

# Solo cadena frontend + Playwright E2E autónomo (sin requerir Docker/PostgreSQL local)
npm run test:all:frontend

# Ejecución por capa individual
mvn --batch-mode -f backend/pom.xml test
npm --prefix frontend run lint
npm --prefix frontend run build
npm --prefix frontend run test
npm --prefix frontend run test:e2e:self   # Suite E2E autónoma en Chromium (levanta Vite automáticamente)
npm --prefix frontend run test:e2e        # Suite QA-006 contra backend y Keycloak locales
```

- **Backend (156 pruebas)**: pruebas unitarias de dominio y aplicación, contratos HTTP de seguridad sin Docker (`ErpHttpSecurityContractTest`), aislamiento RLS en PostgreSQL 16 y prueba E2E transversal de todos los módulos con ACID y multitenancy (`ErpFullEndToEndIntegrationTest`).
- **Frontend (432 pruebas unitarias/componentes + 8 suites E2E)**: verificación estática (`oxlint`), compilación TypeScript/Vite, pruebas de componentes/servicios con Vitest y recorridos completos en navegador Chromium con Playwright cubriendo login, dashboard, CRUD de CRM, inventario, POS, contabilidad, proyectos/Kanban, marketing, configuración y demo tour.

## Documentación

| Tema | Archivo |
|---|---|
| Arquitectura | [`docs/arquitectura.md`](docs/arquitectura.md) |
| Multitenancy | [`docs/multitenancy.md`](docs/multitenancy.md) |
| Operación de tenancy | [`docs/tenancy-operacion.md`](docs/tenancy-operacion.md) |
| Autenticación | [`docs/autenticacion.md`](docs/autenticacion.md) |
| Contabilidad | [`docs/accounting.md`](docs/accounting.md) |
| Planes, pago y registro de empresa | [`docs/billing.md`](docs/billing.md) |
| ORM code-first | [`docs/orm-code-first.md`](docs/orm-code-first.md) |
| Prueba de APIs | [`docs/prueba-apis.md`](docs/prueba-apis.md) |
| Estrategia de pruebas | [`docs/testing.md`](docs/testing.md) |
| Calidad de código | [`docs/quality.md`](docs/quality.md) |
| Ejecución local, recuperación y Azure | [`docs/ejecucion-local.md`](docs/ejecucion-local.md) |
| Requerimientos del CRM | [`docs/crm/requerimientos.md`](docs/crm/requerimientos.md) |

## Equipo

| Integrante | GitHub | Responsabilidad |
|---|---|---|
| Jefferson | [@jeffersonmejia](https://github.com/jeffersonmejia) | Backend y DevOps; define la arquitectura y el alcance técnico |
| Esteban | [@EMLarco](https://github.com/EMLarco) | Backend |
| Sahid | [@Sahid-B](https://github.com/Sahid-B) | Backend |
| Bruce | [@BruceRodri](https://github.com/BruceRodri) | Backend |
| Dayanara | [@Dayanarablb](https://github.com/Dayanarablb) | Frontend |
| Jennifer | [@Jntorres2001](https://github.com/Jntorres2001) | Testing (unitario, integración, rendimiento con k6, E2E con Playwright) y calidad con SonarQube |

## Modo Tour automatizado

El **Modo Tour** orquesta recorridos en vivo sobre la aplicación real (inicio de sesión local por rol, navegación entre módulos, foco visual con spotlight y ejecución de flujos CRUD reales) para demostraciones repetibles y validación visual de punta a punta.

### Archivos y líneas involucradas

| Archivo | Líneas | Responsabilidad |
|---|---|---|
| [`frontend/src/features/demo-tour/data/tourSteps.ts`](frontend/src/features/demo-tour/data/tourSteps.ts) | `L5-L414` | Guion declarativo de las 18 etapas (`DEMO_TOUR_STEPS`), filtro por rol (`getTourStepsForRole`, `L51-L57`), selectores objetivo, stack técnico y pesos de tiempo. |
| [`frontend/src/features/demo-tour/components/DemoTourOverlay.tsx`](frontend/src/features/demo-tour/components/DemoTourOverlay.tsx) | `L1-L860` | Orquestador del tour: `clampPopoverToViewport` (`L30-L46`), `clampHighlightRect` (`L74-L86`), `highlightAndZoom` con `ResizeObserver` (`L210-L246`), cuenta regresiva sincronizada por clave de etapa (`L162-L355`), cambio de roles con logout/login (`L418-L485`) y modal arrastrable con límites de viewport. |
| [`frontend/src/features/demo-tour/services/tourCrudRunner.ts`](frontend/src/features/demo-tour/services/tourCrudRunner.ts) | `L1-L524` | Ejecutor de acciones CRUD en vivo (`runTourCrudAction`, `L485-L524`) para clientes, inventario, POS, contabilidad, proyectos/Kanban, marketing y configuración, con temporización configurable (`getTiming`, `L157-L162`). |
| [`frontend/src/features/demo-tour/services/tourAuth.ts`](frontend/src/features/demo-tour/services/tourAuth.ts) | `L1-L91` | Autenticación local segura contra Keycloak local (`performLocalTourLogin`, `L48-L90`) y persistencia del estado del tour (`readTourTogglePreference`, `L20-L30`). |
| [`frontend/src/features/demo-tour/components/DemoTourOverlay.css`](frontend/src/features/demo-tour/components/DemoTourOverlay.css) | `L1-L650` | Estilos del spotlight, tarjeta Liquid Glass aislada del tema interno y controles del tour. |
| [`frontend/src/features/demo-tour/components/DemoTourOverlay.test.tsx`](frontend/src/features/demo-tour/components/DemoTourOverlay.test.tsx) | `L1-L98` | Pruebas unitarias de duración, filtrado por rol (`Todos`, `Ventas`, `Contabilidad`) y límites de arrastre dentro del viewport. |

### Fragmento clave del Tour (`DemoTourOverlay.tsx`, `L74-L86` y `tourSteps.ts`, `L51-L57`)

```ts
// tourSteps.ts (L51-L57) — Filtra el guion por rol sin duplicar pasos
export function getTourStepsForRole(role: TourRoleFilter): TourStep[] {
  if (role === 'todos') {
    return DEMO_TOUR_STEPS
  }
  const allowed = new Set(ROLE_STEP_IDS[role])
  return DEMO_TOUR_STEPS.filter((step) => allowed.has(step.id))
}

// DemoTourOverlay.tsx (L74-L86) — Encuadre exacto del spotlight
function clampHighlightRect(raw: DOMRect): RectBox {
  const pad = 5
  const top = Math.max(6, raw.top - pad)
  const left = Math.max(6, raw.left - pad)
  const maxWidth = Math.max(24, window.innerWidth - left - 12)
  const maxHeight = Math.max(24, window.innerHeight - top - 12)
  return {
    top: Math.round(top),
    left: Math.round(left),
    width: Math.round(Math.min(Math.max(24, raw.width + pad * 2), maxWidth)),
    height: Math.round(Math.min(Math.max(24, raw.height + pad * 2), maxHeight)),
  }
}
```

### Cómo ayuda al proceso de automatización

- **Demostraciones y smoke tests repetibles:** recorre todos los módulos, ejecuta CRUDs reales sobre la UI y verifica aislamiento RBAC (Admin → Vendedor → Contador) sin intervención manual.
- **Detección temprana de regresiones visuales y de selectores:** al depender de selectores reales del DOM y acciones de usuario, evidencia inmediatamente botones rotos, formularios desalineados o permisos mal aplicados.
- **Temporización reproducible:** el reparto por pesos (`weight`) y el control de duración (`5`, `10` o `15` min) permiten ajustar la velocidad para sustentaciones, QA visual o grabaciones automáticas.

### Trabajo futuro (Modo Tour)

- **Personalización declarativa para programadores:** permitir definir o sobreescribir etapas, selectores, roles, textos y acciones CRUD desde un archivo JSON/TS externo o registro por feature, sin editar el componente orquestador.
- **Editor visual de guiones de tour:** habilitar un modo desarrollador para seleccionar elementos en pantalla, grabar secuencias de clics/formularios y exportar automáticamente el guion del tour.

---

## Modo Guía contextual y por voz

El **Modo Guía** explica cada módulo del ERP en lenguaje cotidiano mediante tres fases (**Concepto → Cómo usarlo → Ejemplo**), con soporte táctil y activación/control por voz (`"guía"`, `"repetir"`, `"cerrar"`).

### Archivos y líneas involucradas

| Archivo | Líneas | Responsabilidad |
|---|---|---|
| [`frontend/src/features/module-guide/data/moduleGuides.ts`](frontend/src/features/module-guide/data/moduleGuides.ts) | `L5-L286` | Catálogo de guiones breves por ruta (`MODULE_GUIDES`, `L5-L276`) y resolvedor por `pathname` (`getGuideForPath`, `L278-L286`). |
| [`frontend/src/features/module-guide/components/ModuleGuideModal.tsx`](frontend/src/features/module-guide/components/ModuleGuideModal.tsx) | `L92-L347` | Modal flotante montado en `document.body` vía `createPortal`, spotlight por sección, narración sincronizada con `speakText` (`L147-L173`), escucha de comandos de voz y clamping al viewport. |
| [`frontend/src/features/module-guide/services/guideVoiceTrigger.ts`](frontend/src/features/module-guide/services/guideVoiceTrigger.ts) | `L45-L157` | Reconocimiento de voz singleton (Web Speech API) para detectar `"guía"`, `"repetir"` y `"cerrar"` (`detectGuideVoiceCommand`, `L62-L68`; `startGuideCommandListener`, `L142-L151`). |
| [`frontend/src/features/module-guide/components/ModuleGuideModal.css`](frontend/src/features/module-guide/components/ModuleGuideModal.css) | `L1-L260` | Velo opaco de enfoque, spotlight y tarjeta Liquid Glass del modo guía. |
| [`frontend/src/features/module-guide/components/ModuleGuideModal.test.tsx`](frontend/src/features/module-guide/components/ModuleGuideModal.test.tsx) | `L1-L65` | Pruebas del recorrido `Concepto → Cómo usarlo → Ejemplo`, pausa y repetición. |
| [`frontend/src/features/module-guide/services/guideVoiceTrigger.test.ts`](frontend/src/features/module-guide/services/guideVoiceTrigger.test.ts) | `L1-L20` | Pruebas unitarias de detección de comandos de voz normalizados sin tildes. |

### Fragmentos clave del Modo Guía (`guideVoiceTrigger.ts`, `L62-L68` y `ModuleGuideModal.tsx`, `L147-L171`)

```ts
// guideVoiceTrigger.ts (L62-L68) — Detección de comandos de voz sin depender de tildes
export function detectGuideVoiceCommand(transcript: string): GuideVoiceCommand | null {
  const normalized = normalizeTranscript(transcript)
  if (/\bcerrar\b/.test(normalized)) return 'close'
  if (/\brepetir\b/.test(normalized)) return 'repeat'
  if (/\bguia\b/.test(normalized)) return 'open'
  return null
}

// ModuleGuideModal.tsx (L147-L171) — Narración automática sincronizada al terminar cada paso
speakText(`${guide.moduleName}. ${step.title}. ${step.summary}`, () => {
  if (cancelled) return
  if (isLast) {
    setIsPaused(true)
    speakText('Di cerrar, si no deseas continuar, o para repetir di repetir.')
  } else {
    nextTimer = window.setTimeout(() => {
      if (!cancelled) {
        setStepIndex((current) => Math.min(totalSteps - 1, current + 1))
      }
    }, 550)
  }
})
```

### Trabajo futuro (Modo Guía)

- **Guiones personalizables por programadores y por organización:** permitir que cada feature registre sus propios pasos de guía o los cargue desde configuración/base de datos por tenant, adaptando vocabulario, ejemplos y selectores sin recompilar el modal.
- **Comandos de voz ampliados y multilenguaje:** extender `guideVoiceTrigger.ts` para aceptar palabras clave configurables (`"siguiente"`, `"anterior"`, `"pausar"`) e idiomas adicionales con telemetría de pasos más consultados.

<p align="center">
  <a href="https://github.com/jeffersonmejia/app-distribuidas/graphs/contributors">
    <img src="https://contrib.rocks/image?repo=jeffersonmejia/app-distribuidas" />
  </a>
</p>
