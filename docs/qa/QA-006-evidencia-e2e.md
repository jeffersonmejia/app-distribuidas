# QA-006 — Evidencia de ejecución E2E con Playwright

- **Issue:** [#204](https://github.com/jeffersonmejia/app-distribuidas/issues/204)
- **Fecha:** 2026-12-13
- **Herramienta y navegador:** `@playwright/test` + Chromium (`v1259`, Chrome for Testing 160.0.8195.19).
- **Proveedor OIDC local:** Keycloak `26.1` (`http://127.0.0.1:8090/realms/erp-local`), cliente SPA `erp-frontend` con Authorization Code + PKCE (`S256`), sin bypass por token inyectado.
- **Tenant sintético:** `00000000-0000-4000-8000-000000000010` (sin datos reales ni secretos versionados).
- **Comando ejecutado:** `npm --prefix frontend run test:e2e`
- **Aislamiento de Vitest/CI:** `frontend/vite.config.ts` excluye `e2e/**`; Playwright se ejecuta manualmente/localmente y no participa en el gate de CI.

## Recorridos verificados (`4 passed / 9.5s`)

| Spec | Recorrido verificado contra backend real | Duración | Resultado |
| --- | --- | ---: | :---: |
| `frontend/e2e/specs/auth/oidc-pkce.spec.ts` | Login OIDC Authorization Code + PKCE con Keycloak, hidratación vía `/api/v1/identity/me`, token únicamente en memoria (sin `localStorage` ni cookies) | 1.7 s | **PASS** |
| `frontend/e2e/specs/crm/crm-search.spec.ts` | Navegación SPA a CRM, búsqueda de `Cliente Sintetico QA` y verificación de estado vacío `Sin clientes` | 2.5 s | **PASS** |
| `frontend/e2e/specs/inventory/inventory-availability.spec.ts` | Navegación SPA a Inventario, búsqueda y tabla de disponibilidad para `Producto Sintetico QA` | 2.0 s | **PASS** |
| `frontend/e2e/specs/pos/pos-sale.spec.ts` | Navegación SPA a Nueva Venta, verificación de ausencia de campos editables de precio/IVA (`SEC-001-H2`), confirmación real contra POS + Inventory + Accounting | 2.1 s | **PASS** |
