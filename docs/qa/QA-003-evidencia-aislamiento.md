# QA-003 — Matriz de evidencia de integración y aislamiento multitenant

- **Issue:** [#37](https://github.com/jeffersonmejia/app-distribuidas/issues/37)
- **Fecha de ejecución:** 2026-12-13
- **Entorno:** Windows 11, Java 21 (Eclipse Adoptium 21.0.13), Apache Maven 3.9.9, Docker 29.10.1, PostgreSQL 16.16 (`postgres:16-alpine` vía Testcontainers), 10 migraciones Flyway hasta `V20261213_001`.
- **Comando ejecutado:** `mvn --batch-mode -f backend/pom.xml test -Dtest=*IntegrationTest`
- **Resultado global:** **56/56 pruebas en verde** (0 fallos, 0 errores, 0 omitidas) en 12 suites de integración/RLS.

## Matriz de verificación normativa (`docs/multitenancy.md`)

| Criterio obligatorio (`QA-003` / `ARC-002`) | Suite de prueba real (PostgreSQL 16 + RLS) | Resultado |
| --- | --- | --- |
| Tenant A no puede leer ni modificar registros de Tenant B | `TenantRlsIntegrationTest`, `CustomerRlsIntegrationTest`, `ProjectsRlsIntegrationTest`, `MarketingRlsIntegrationTest`, `InventoryIntegrationTest`, `SaleIntegrationTest`, `AccountingIntegrationTest` | **PASS** |
| Sin actor, membresía activa, permiso o contexto transaccional no se accede a datos tenant-scoped (fail-closed) | `TenantAccessServiceIntegrationTest`, `TenantRlsIntegrationTest`, `CustomerHttpIntegrationTest`, `ProjectsHttpIntegrationTest`, `MarketingHttpIntegrationTest`, `SaleIntegrationTest` | **PASS** |
| Escrituras con `tenant_id` distinto al contexto y referencias cruzadas entre tenants fallan cerradas | `TenantRlsIntegrationTest`, `CustomerRlsIntegrationTest`, `ProjectsRlsIntegrationTest`, `MarketingRlsIntegrationTest`, `AccountingIntegrationTest` | **PASS** |
| Rol de runtime (`erp_runtime_login`) sin `rolsuper`, sin `rolbypassrls` y distinto del propietario (`erp_migrator`) | `TenantRlsIntegrationTest.runtimeRoleIsUnprivilegedAndUnscopedReadsFailClosed` | **PASS** |
| Contexto transaccional (`app.tenant_id`, `app.actor_id`, `app.actor_discovery`) se limpia al confirmar o revertir la transacción | `TenantRlsIntegrationTest.transactionRollbackClearsContextAndCrossTenantWritesAreRejected`, `TenantRlsIntegrationTest.actorDiscoveryExposesOnlyOwnActiveTenantsAndFailsClosedOtherwise` | **PASS** |
| Límites de texto y validaciones en migraciones Flyway | `TextLimitsMigrationIntegrationTest` | **PASS** |

## Suites ejecutadas

- `AccountingIntegrationTest`
- `CustomerHttpIntegrationTest`
- `CustomerRlsIntegrationTest`
- `TextLimitsMigrationIntegrationTest`
- `InventoryIntegrationTest`
- `MarketingHttpIntegrationTest`
- `MarketingRlsIntegrationTest`
- `SaleIntegrationTest`
- `ProjectsHttpIntegrationTest`
- `ProjectsRlsIntegrationTest`
- `TenantAccessServiceIntegrationTest`
- `TenantRlsIntegrationTest`

**Conclusión:** 0 defectos de aislamiento multitenant detectados; todos los criterios normativos de `docs/multitenancy.md` y `docs/tasks/QA-003.md` quedan verificados con evidencia reproducible.
