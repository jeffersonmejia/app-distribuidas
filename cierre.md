# Informe de cierre del proyecto ERP-CRM

**Fecha límite:** Domingo 13 de diciembre de 2026, antes de las 20:00 (8:00 PM).  
**Base auditada:** `origin/develop` (incluye PR #251 integrado).

---

## 1. Problemas

### Integración Frontend ↔ Backend (Local y Producción)

| ID | Problema | Tarea / Issue | Responsable | Impacto |
| --- | --- | --- | --- | --- |
| **P1** | **Bloqueo total en `/login` con `VITE_DATA_SOURCE=api`:** `frontend/src/features/identity/services/index.ts` devuelve `UnavailableSessionApiRepository` (`user = null`) y `App.tsx` redirige siempre a `/login`. Incluso configurando `VITE_DEV_ACCESS_TOKEN` y `VITE_DEV_TENANT_ID`, es imposible entrar a la aplicación en modo API. | `REL-001` (#41), `FRONT-004` (#34), `FRONT-005` (#35) | **Dayanara** (`Dayanarablb`) / **Jefferson** (`jeffersonmejia`) | Bloqueador total en local y producción. |
| **P2** | **Desajuste de `AUDIENCE` en el emisor OIDC local:** `docs/datos-prueba-local.md` indica `AUTH_AUDIENCE=erp-local-api`, pero `infra/dev-local/oidc-dev-server.cjs` ignora esa variable y firma con `ERP_OIDC_AUDIENCE=erp-api-local` por defecto. Todas las llamadas al backend fallan con `401 Unauthorized`. Además, el emisor no implementa `/authorize` ni `/token` y choca con SonarQube en el puerto `9000`. | `REL-001` (#41), `FRONT-004` (#34), `FRONT-005` (#35) | **Jefferson** (`jeffersonmejia`) / **Dayanara** (`Dayanarablb`) | Bloqueador en pruebas locales contra backend real. |
| **P3** | **Sin flujo OIDC Authorization Code + PKCE ni Keycloak local/productivo:** No existe Keycloak en `docker/compose.yml` ni cliente OIDC PKCE en `frontend/src/features/identity/`. Tampoco existe endpoint en backend (`GET /api/v1/identity/me` o `/api/v1/tenancy/me`) para que el frontend descubra el `X-Tenant-ID` y permisos del usuario autenticado. | `REL-001` (#41) | **Jefferson** (`jeffersonmejia`) (Backend/DevOps) + **Dayanara** (`Dayanarablb`) (Frontend) | Impide cumplir criterio obligatorio de aceptación (`docs/autenticacion.md`). |
| **P4** | **Producción compila en `mock` y nunca envía token ni `X-Tenant-ID`:** `infra/docker/frontend.Dockerfile` no pasa `VITE_DATA_SOURCE=api`. Además, `frontend/src/features/crm/config/apiConfig.ts` (importado por los 6 `*Api.ts`) fuerza `accessToken = null` y `tenantId = null` cuando `import.meta.env.DEV === false`. No existe cliente HTTP compartido que lea sesión desde memoria. | `REL-001` (#41), `FRONT-004` (#34), `FRONT-005` (#35) | **Dayanara** (`Dayanarablb`) / **Jefferson** (`jeffersonmejia`) | En build de producción ninguna petición autenticada funciona. |
| **P5** | **Bug en Nginx de producción rompe 100% de las rutas API:** `infra/docker/nginx.conf` define `location /api/ { proxy_pass http://127.0.0.1:8080/; }`. La barra final `/` recorta el prefijo `/api/` y envía `/v1/...` al backend, pero todos los controladores esperan `/api/v1/...` (`404` en todo). Tampoco hay configuración CORS en `SecurityConfiguration.java` ni `application-prod.properties`. | `REL-001` (#41) | **Jefferson** (`jeffersonmejia`) | Toda la API falla en contenedor/producción. |
| **P6** | **Módulo `Settings` sin backend y brechas menores en APIs:** `SettingsPage` solo tiene mock (`UnavailableSettingsApiRepository` en modo API) porque no existe controlador de `settings` en backend. En `customerApi.ts` falta `try/catch` de red y `encodeURIComponent(id)`; en `useDashboardData.ts` los conteos de CRM/Marketing en modo API se truncan a 5 registros (página 0). | `FRONT-005` (#35), `REL-001` (#41) | **Dayanara** (`Dayanarablb`) / **Jefferson** (`jeffersonmejia`) | `SettingsPage` muestra error en modo API; métricas del dashboard incompletas. |

### Seguridad, Calidad y Cierre

| ID | Problema | Tarea / Issue | Responsable | Impacto |
| --- | --- | --- | --- | --- |
| **P7** | **POS confía en precios e impuestos enviados por el cliente (`SEC-001-H2`):** `POST /api/v1/pos/sales` (`Sales.Line`) y `PosApiRepository` / `ContractSaleForm` siguen enviando y aceptando `unitPrice` y `taxAmount` desde el frontend en vez de tomar el precio del catálogo y calcular el IVA vigente de Ecuador en el backend. | `REL-001` (#41), `FRONT-004` (#34) | **Bruce** (`BruceRodri`) (Backend POS) + **Dayanara** (`Dayanarablb`) (Frontend POS) / **Jefferson** (`jeffersonmejia`) | Bloqueador de seguridad definido en `docs/tasks/REL-001.md`. |
| **P8** | **Test de métricas de inventario incompleto:** `InventoryPage.test.tsx` ya acotó la región de KPIs, pero aún falta la verificación separada de las insignias (`Badge`) de stock bajo en filas de tabla. | `FRONT-006` (#183) | **Dayanara** (`Dayanarablb`) | Issue abierta pendiente de cierre. |
| **P9** | **Pruebas de integración/aislamiento, rendimiento y E2E sin cerrar:** `QA-003` tiene tests `*RlsIntegrationTest` en backend pero sin matriz de evidencia formal; `QA-004` (k6) está en **0%** (sin scripts); `QA-006` (Playwright) está en **0%** (solo `.gitkeep` en `frontend/e2e/`, bloqueado por falta de login OIDC PKCE). | `QA-003` (#37), `QA-004` (#38), `QA-006` (#204) | **Jennifer** (`Jntorres2001`) | Sin evidencia de rendimiento, E2E ni cierre formal de aislamiento. |
| **P10** | **Infraestructura de producción sin cerrar para `main`:** `infra/main.tf` y `.github/workflows/deploy-develop.yml` cubren solo `develop` (HTTP puerto 80 sin TLS, Postgres con acceso público/`allow_azure_services_postgres`, secretos fuera de Key Vault, SMTP no cableado y sin `liveness_probe`/`readiness_probe`). Falta prueba de restore de backup PostgreSQL en base aislada y promover PR #252 (`develop` → `main`). | `REL-001` (#41), PR #252 | **Jefferson** (`jeffersonmejia`) | Impide dar por cerrado el entregable listo para producción. |

---

## 2. Soluciones

> **Orden recomendado para cerrar antes de las 20:00 de mañana (sin dejar todo a última hora):** ejecutar **Bloque A** esta noche / primera hora de la mañana, **Bloque B** antes del mediodía, **Bloque C** en la tarde temprana y **Bloque D** antes de las 18:00 para dejar margen de contingencia.

### Bloque A — Desbloquear integración Front ↔ Back igual en Local y Producción (Prioridad P0)

1. **Corregir Nginx, Docker y perfiles del backend (resuelve P5 y parte de P4):**
   - **Responsable:** **Jefferson** (`jeffersonmejia`) — `REL-001` (#41).
   - En `infra/docker/nginx.conf`, cambiar `proxy_pass http://127.0.0.1:8080/;` a `proxy_pass http://127.0.0.1:8080;` (sin barra final) para conservar `/api/v1/...`.
   - En `infra/docker/frontend.Dockerfile`, inyectar `ARG VITE_DATA_SOURCE=api` y variables `VITE_OIDC_*` (o un `env-config.js` en runtime para reutilizar la misma imagen en cualquier entorno).
   - Crear `backend/src/main/resources/application-prod.properties` con `server.forward-headers-strategy=framework`, healthcheck habilitado para probes y CORS opcional por variable `CORS_ALLOWED_ORIGINS`.

2. **Levantar Keycloak local en Compose y exponer endpoint de identidad/tenants (resuelve P2 y P3):**
   - **Responsable:** **Jefferson** (`jeffersonmejia`) — `REL-001` (#41).
   - Agregar Keycloak local efímero en `docker/compose.yml` (puerto distinto a `9000`, p. ej. `8090`, con realm pre-importado `erp-local`, cliente SPA público con PKCE y usuario de prueba cuyo `sub` coincida con `infra/dev-local/seed-erp-prueba.sql`).
   - Implementar `GET /api/v1/identity/me` (o `/api/v1/tenancy/me`) en backend para devolver `{ actorId, tenants: [{ id, status, permissions }] }` a partir del JWT autenticado y `tenant_membership`.
   - Si se mantiene `oidc-dev-server.cjs` como utilidad auxiliar, alinear su lectura de variables con `AUTH_ISSUER_URI` / `AUTH_AUDIENCE` y puerto distinto a `9000`.

3. **Implementar OIDC PKCE + cliente HTTP compartido en Frontend (resuelve P1, P3, P4 y P6):**
   - **Responsable:** **Dayanara** (`Dayanarablb`) con apoyo/intervención de **Jefferson** (`jeffersonmejia`) — `FRONT-004` (#34), `FRONT-005` (#35), `REL-001` (#41).
   - Implementar login real **OIDC Authorization Code + PKCE** en `frontend/src/features/identity/` (ruta `/auth/callback`, almacenamiento del access token y `tenantId` **solo en memoria**, sin `localStorage` ni cookies) configurado únicamente por `VITE_OIDC_ISSUER`, `VITE_OIDC_CLIENT_ID` y `VITE_API_BASE_URL` (mismo código en local y producción).
   - Crear `frontend/src/lib/http.ts` y migrar los 6 `*Api.ts` para leer `Authorization: Bearer` y `X-Tenant-ID` desde el store de sesión en memoria (eliminando la dependencia de `crm/config/apiConfig.ts` y `import.meta.env.DEV`), manejando `401` y errores de red (incluido `encodeURIComponent` y `try/catch` en `customerApi.ts`).
   - **Decisión de alcance para `Settings` (toma Jefferson esta noche):** o agregar un endpoint mínimo `GET/PUT /api/v1/settings/organization` en backend, o dejar `SettingsPage` explícitamente documentada como vista de solo lectura/fuera de API para este cierre y evitar romper la navegación en modo `api`.

### Bloque B — Seguridad crítica de POS y ajuste menor de Frontend (Prioridad P1)

4. **Corregir `SEC-001-H2` en POS (resuelve P7):**
   - **Responsable:** **Bruce** (`BruceRodri`) en backend + **Dayanara** (`Dayanarablb`) en frontend (o **Jefferson** si asume el cierre directo) — `REL-001` (#41), `FRONT-004` (#34).
   - Eliminar `unitPrice` y `taxAmount` del contrato `POST /api/v1/pos/sales`; obtener el precio unitario desde el catálogo de inventario en backend y calcular el IVA vigente de Ecuador (15% / tasa parametrizada) en el servidor.
   - Actualizar `PosApiRepository`, `ContractSaleForm` y sus tests unitarios/integración.

5. **Cerrar test de métricas de inventario (resuelve P8):**
   - **Responsable:** **Dayanara** (`Dayanarablb`) — `FRONT-006` (#183).
   - Agregar en `InventoryPage.test.tsx` la aserción separada de insignias (`Badge`) de stock bajo en la tabla, validar Vitest y cerrar issue #183.

### Bloque C — Verificación integral y cierre de QA (Prioridad P1)

6. **Ejecutar y documentar `QA-003`, `QA-004` y `QA-006` (resuelve P9):**
   - **Responsable:** **Jennifer** (`Jntorres2001`) con soporte de entorno de **Jefferson** (`jeffersonmejia`).
   - **`QA-003` (#37):** Ejecutar toda la suite `*RlsIntegrationTest` y `*IntegrationTest` y registrar matriz de evidencia de aislamiento multitenant y rol runtime sin `BYPASSRLS`.
   - **`QA-004` (#38):** Crear 3 scripts k6 (venta POS, consulta inventario, búsqueda CRM), correr prueba local (1→10 VUs, 5 min) y registrar evidencia de umbrales (`<1%` error, p95 lectura `<500 ms`, p95 escritura `<1 s`).
   - **`QA-006` (#204):** Configurar `@playwright/test` en `frontend/e2e/` (aislado de Vitest) y automatizar los 3 recorridos críticos contra el stack local con Keycloak (login PKCE → CRM → Inventario → POS).

### Bloque D — Aceptación final y entrega antes de las 20:00 (Prioridad P0)

7. **Validar restore, endurecer plan de `infra/` y promover a `main` (resuelve P10):**
   - **Responsable:** **Jefferson** (`jeffersonmejia`) — `REL-001` (#41), PR #252.
   - Ejecutar prueba de restauración de backup PostgreSQL en base aislada y guardar evidencia.
   - Dejar `infra/` alineado con las reglas de producción (sin `0.0.0.0` en Postgres, variables SMTP cableadas, `nginx.conf` corregido, plan de TLS/Key Vault/Keycloak validado con `terraform validate`).
   - Verificar que **Esteban** (`EMLarco`), **Bruce** (`BruceRodri`) y **Sahid** (`Sahid-B`) no tengan trabajo pendiente fuera de `develop` (sus ramas ya están cerradas en observabilidad/módulos; solo confirmar cierre documental de `SEC-001-H1/H3`).
   - Integrar todos los cambios en `develop` con Quality Gate en verde y aprobar/fusionar el PR #252 (`develop` → `main`) **con merge commit** (nunca squash) antes de las 18:00–19:00.
