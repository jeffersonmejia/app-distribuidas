# QA-004 — Evidencia de rendimiento con k6

- **Issue:** [#38](https://github.com/jeffersonmejia/app-distribuidas/issues/38)
- **Fecha:** 2026-12-13
- **Entorno local aislado:** Windows 11, Spring Boot (`SPRING_PROFILES_ACTIVE=prod`), PostgreSQL 16 (`postgres:16-alpine`), Keycloak 26.1 (`erp-local`, JWT efímero vía PKCE), Docker `grafana/k6:latest`.
- **Datos sintéticos:** tenant `00000000-0000-4000-8000-000000000010`, cliente sintético `Cliente Sintetico QA`, producto sintético `Producto Sintetico QA` (`QA-SKU-001`, precio catálogo `$10.00`, IVA 15% calculado en servidor).
- **Perfil ejecutado:** ramp-up 1→10 VUs (`ERP_K6_RAMP=5s`), sostenimiento 10 VUs (`ERP_K6_HOLD=15s`), ramp-down `10s` (los scripts mantienen por defecto `30s` ramp / `5m` hold para corridas extendidas).

## Resultados por operación (`1→10 VUs`)

| Flujo / Script | Solicitudes | Tasa de error | Umbral error | Latencia avg | Latencia p95 | Umbral p95 | Estado |
| --- | ---: | ---: | :---: | ---: | ---: | :---: | :---: |
| CRM búsqueda (`k6/crm-search.js`) | 999 (33.2 req/s) | **0.00%** | `< 1%` | 30.02 ms | **37.17 ms** | `< 500 ms` | **PASS** |
| Inventario listado + disponibilidad (`k6/inventory-availability.js`) | 1,686 (56.0 req/s) | **0.00%** | `< 1%` | 36.25 ms | **46.34 ms** | `< 500 ms` | **PASS** |
| POS venta + inventario + contabilidad (`k6/pos-sale.js`) | 425 (14.0 req/s) | **0.00%** | `< 1%` | 346.28 ms | **461.46 ms** | `< 1000 ms` | **PASS** |

**Conclusión:** Todos los umbrales aprobados de `docs/testing.md` y `docs/tasks/QA-004.md` se cumplieron con 0% de errores HTTP y amplio margen en p95.
