# QA-004 — Scripts de rendimiento k6 (entorno local aislado)

Scripts aprobados para medir los 3 flujos críticos contra el backend local con datos sintéticos (nunca producción):

- `k6/pos-sale.js` — Venta POS con descuento de existencias (`POST /api/v1/pos/sales`), umbral `p(95) < 1000 ms`, error `< 1%`.
- `k6/inventory-availability.js` — Listado y disponibilidad de inventario (`GET /api/v1/inventory/products`), umbral `p(95) < 500 ms`, error `< 1%`.
- `k6/crm-search.js` — Búsqueda/listado de clientes CRM (`GET /api/v1/crm/customers`), umbral `p(95) < 500 ms`, error `< 1%`.

## Perfil por defecto (`docs/tasks/QA-004.md`)

- Ramp-up de 1 a 10 VUs (`ERP_K6_RAMP=30s`) y sostenimiento en 10 VUs durante 5 minutos (`ERP_K6_HOLD=5m`).
- Variables de entorno requeridas en runtime (nunca versionadas):
  - `BASE_URL` (p. ej. `http://host.docker.internal:8080`)
  - `ACCESS_TOKEN` (JWT efímero emitido por Keycloak local)
  - `TENANT_ID` (UUID del tenant sintético `00000000-0000-4000-8000-000000000010`)
  - `PRODUCT_ID` y `PRODUCT_UNIT` (para `pos-sale.js` e `inventory-availability.js`)

## Ejecución con Docker (`grafana/k6`)

```powershell
docker run --rm -i `
  -e BASE_URL=http://host.docker.internal:8080 `
  -e ACCESS_TOKEN=$env:ACCESS_TOKEN `
  -e TENANT_ID=00000000-0000-4000-8000-000000000010 `
  -e PRODUCT_ID=$env:PRODUCT_ID `
  -e PRODUCT_UNIT=unit `
  grafana/k6 run - < k6/crm-search.js
```
