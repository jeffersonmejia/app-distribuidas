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
</p>

Applicación de multitenant contabilidad

## Descripción general

Este repositorio contiene una plataforma ERP + CRM multitenant en desarrollo: su base técnica modular, las features de negocio, el frontend y los servicios de desarrollo. La fecha objetivo para completar y aceptar el producto listo para producción es el domingo 13 de diciembre de 2026; el despliegue productivo es una etapa posterior y no forma parte de este cierre. El alcance y las condiciones de aceptación están en [`docs/tasks/REL-001.md`](docs/tasks/REL-001.md).

## Módulos

| Módulo | Descripción |
|---|---|
| **Tenancy** | Tenants, membresías y validación de permisos; entrega el contexto de tenant autorizado a cada feature |
| **Identity** | Validación de JWT e identificación del actor (OAuth 2.0 Resource Server) |
| **CRM** | Gestión de clientes |
| **Accounting** | Diarios de ventas y asientos contables |
| **Inventory** | Stock y movimientos de inventario |
| **POS** | Transacciones de punto de venta |
| **Projects** | Proyectos y tareas con prioridad y estado |
| **Marketing** | Campañas, plantillas de correo, gestión de consentimiento y envío por SMTP |
| **Billing** | 3 planes de suscripción, pago con PayPal y registro obligatorio de la empresa en el primer ingreso |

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
| Pruebas backend | JUnit 5, Spring Security Test, Testcontainers, JaCoCo |
| Pruebas frontend | Vitest, Testing Library, oxlint |
| Calidad | SonarQube, pruebas de rendimiento con k6 |
| DevOps | Docker Compose, GitHub Actions, Commitlint |

## Estructura del repositorio

```
app-distribuidas/
├── backend/                 # Aplicación Spring Boot (com.erp)
│   └── src/
│       ├── main/java/com/erp/features/   # tenancy, identity, crm, accounting, inventory, pos, projects, marketing
│       ├── main/resources/db/migration/  # Migraciones Flyway por módulo
│       └── test/                         # Pruebas unitarias, de integración y de aislamiento RLS
├── frontend/                # React + TypeScript + Vite
│   └── src/
│       ├── app/             # Layouts, providers y router
│       ├── components/      # UI reutilizable (Button, Card, Table, Drawer, Pagination, ...)
│       └── features/        # Pantallas por feature (identity, crm, accounting, inventory)
├── docker/                  # compose.yml (PostgreSQL), compose.sonarqube.yml, .env.example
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

## Pruebas

```powershell
# Desde la raíz; el backend requiere Docker para Testcontainers.
mvn -B -ntp -f backend/pom.xml verify
npm --prefix frontend ci
npm --prefix frontend run build
npm --prefix frontend run test:coverage
npm --prefix frontend run lint
```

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
| Jennifer | [@Jntorres2001](https://github.com/Jntorres2001) | Testing (unitario, integración, rendimiento con k6) y calidad con SonarQube |

<p align="center">
  <a href="https://github.com/jeffersonmejia/app-distribuidas/graphs/contributors">
    <img src="https://contrib.rocks/image?repo=jeffersonmejia/app-distribuidas" />
  </a>
</p>
