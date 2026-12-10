# Datos de prueba local (SOLO DESARROLLO)

Esta guia crea un tenant de prueba llamado **ERP prueba** y un JWT local para probar el frontend contra el backend real en tu maquina. No usa datos reales ni secretos del proyecto.

## Que se crea

- Tenant: `ERP prueba`
- `tenant_id` (tambien va en `X-Tenant-ID`): `00000000-0000-4000-8000-000000000010`
- Actor de prueba (`sub` del JWT): `00000000-0000-4000-8000-000000000001`
- Membresia activa: `00000000-0000-4000-8000-000000000011`
- Emisor OIDC local: `http://localhost:9000`
- Audiencia local: `erp-local-api`

Los archivos con claves/token se generan en `infra/dev-local/.dev-local/` y estan ignorados por Git.

## 1) Levantar PostgreSQL

Desde la raiz del repo:

```powershell
if (-not (Test-Path docker/.env)) { Copy-Item docker/.env.example docker/.env }
# Edita docker/.env y pon contrasenas locales propias
docker compose --env-file docker/.env -f docker/compose.yml up -d --wait --wait-timeout 180
docker compose --env-file docker/.env -f docker/compose.yml ps
```

Si es la primera vez, crea roles (ver `docs/ejecucion-local.md` / `docs/tenancy-operacion.md`).

## 2) Levantar el emisor OIDC local y generar token

En una terminal PowerShell:

```powershell
$env:AUTH_ISSUER_URI='http://localhost:9000'
$env:AUTH_AUDIENCE='erp-local-api'
node infra/dev-local/oidc-dev-server.cjs
```

Esto crea (si no existen) claves RSA locales y escribe el token en:
`infra/dev-local/.dev-local/token.txt` (vigencia 7 dias, regenerable).

Para regenerar solo el token (con el emisor ya corriendo o no):

```powershell
$env:AUTH_ISSUER_URI='http://localhost:9000'
$env:AUTH_AUDIENCE='erp-local-api'
node infra/dev-local/oidc-dev-server.cjs --token-only
```

## 3) Levantar backend con el issuer local

En otra terminal PowerShell (raiz del repo):

```powershell
$env:DB_RUNTIME_URL='jdbc:postgresql://localhost:5432/erp_crm'
$env:DB_MIGRATION_URL='jdbc:postgresql://localhost:5432/erp_crm'
$env:DB_RUNTIME_USER='erp_runtime_login'
$env:DB_MIGRATION_USER='erp_migrator'
# Define DB_RUNTIME_PASSWORD y DB_MIGRATION_PASSWORD en tu sesion (no los guardes en archivos)
$env:AUTH_ISSUER_URI='http://localhost:9000'
$env:AUTH_AUDIENCE='erp-local-api'
mvn -B -ntp -f backend/pom.xml spring-boot:run "-Dspring-boot.run.profiles=dev"
```

Ajusta la URL/DB si tu `docker/.env` usa otro nombre.

## 4) Cargar tenant y permisos de prueba

Ejecuta el SQL con un rol que pueda insertar en tablas de tenancy (el runtime no puede por RLS). Con el contenedor local, una opcion es usar el usuario admin de Postgres del compose:

```powershell
Get-Content -Raw infra/dev-local/seed-erp-prueba.sql | docker compose --env-file docker/.env -f docker/compose.yml exec -T postgres sh -c 'exec psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -f -'
```

El script es idempotente (`ON CONFLICT DO NOTHING`).

## 5) Configurar frontend

Crea `frontend/.env.local` (NO se commitea):

```env
VITE_DATA_SOURCE=api
VITE_API_BASE_URL=
VITE_PROXY_TARGET=http://localhost:8080
VITE_DEV_ACCESS_TOKEN=<contenido de infra/dev-local/.dev-local/token.txt>
VITE_DEV_TENANT_ID=00000000-0000-4000-8000-000000000010
```

Luego:

```powershell
npm --prefix frontend ci
npm --prefix frontend run dev
```

## 6) Verificar rapido

Con backend y emisor corriendo:

```powershell
$token = (Get-Content -Raw infra/dev-local/.dev-local/token.txt).Trim()
$headers = @{ Authorization = "Bearer $token"; 'X-Tenant-ID' = '00000000-0000-4000-8000-000000000010' }
Invoke-RestMethod -Uri 'http://localhost:8080/api/v1/inventory/products?page=0&size=5' -Headers $headers -Method Get
```

Respuesta esperada: HTTP 200 con lista vacia (`items: []`, `page: 0`, `size: 5`, `hasNext: false`) en una base nueva.

## Permisos otorgados al usuario de prueba

- CRM: `crm:customers:read`, `crm:customers:create`, `crm:customers:update`, `crm:customers:archive`
- Inventory: `inventory:catalog:read`, `inventory:catalog:manage`, `inventory:stock:read`, `inventory:stock:receive`, `inventory:stock:issue`, `inventory:stock:reserve`, `inventory:stock:confirm`, `inventory:stock:release`
- POS: `pos:sale:read` (la venta usa `inventory:stock:issue` internamente via flujo de inventario)
- Accounting: `accounting:entry:read`, `accounting:entry:create`, `accounting:entry:reverse`
- Projects: `projects:projects:read/create/update/delete/purge`, `projects:tasks:read/create/update/delete/purge`
- Marketing: `marketing:campaigns:read/manage/send`, `marketing:templates:read/manage`, `marketing:consents:manage`

## Notas de seguridad

- SOLO DESARROLLO. El emisor acepta solo `localhost/127.0.0.1`.
- El token/llaves son locales y no se commitean.
- `VITE_*` se expone al navegador: usar solo token de prueba.
- No usar este flujo para produccion; produccion usa Keycloak real segun `docs/autenticacion.md`.
