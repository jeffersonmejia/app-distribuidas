# REL-001 — Evidencia de restauración PostgreSQL y validación de `infra/`

- **Issue:** [#41](https://github.com/jeffersonmejia/app-distribuidas/issues/41)
- **Fecha:** 2026-12-13
- **Alcance:** Demostración de respaldo/restauración en base aislada (`erp_restore_drill`), retención de 7 días (`postgres_backup_days = 7` en `infra/variables.tf`) y validación estática de Terraform (`terraform validate`, sin `terraform apply` ni creación de recursos productivos).

## 1. Prueba de restauración PostgreSQL 16 en base aislada

- **Respaldo generado:** `pg_dump -U erp_admin -d erp -Fc -f /tmp/erp_backup.dump` (`323.8K`, 10 migraciones Flyway hasta `V20261213_001` + políticas RLS + datos sintéticos).
- **Restauración:** `pg_restore -U erp_admin -d erp_restore_drill /tmp/erp_backup.dump` en base aislada `erp_restore_drill` (eliminada al finalizar).

| Tabla verificada | Origen (`erp`) | Restaurada (`erp_restore_drill`) | Resultado |
| --- | ---: | ---: | :---: |
| `tenant` | 1 | 1 | **MATCH** |
| `crm_customer` | 1 | 1 | **MATCH** |
| `inventory_product` | 1 | 1 | **MATCH** |
| `pos_sale` | 523 | 523 | **MATCH** |
| `accounting_journal` | 523 | 523 | **MATCH** |

- **Verificación RLS post-restore (`erp_runtime_login` sin contexto tenant):** `SELECT count(*) FROM crm_customer` = `0`, `SELECT count(*) FROM pos_sale` = `0` (**fail-closed preservado**).
- **Nota normativa:** No se declaran objetivos numéricos de RPO/RTO ni SLA, conforme a las decisiones aprobadas en `docs/tasks/REL-001.md`.

## 2. Endurecimiento de `infra/` para producción (sin `apply`)

- `infra/main.tf`: bloquea la regla amplia `0.0.0.0` (`allow_azure_services`) cuando `environment == "prod"`, activa `SPRING_PROFILES_ACTIVE=prod` en producción y cablea `CORS_ALLOWED_ORIGINS`, `MARKETING_SMTP_USER` y `MARKETING_SMTP_APP_PASSWORD` (sensible).
- `infra/modules/application_aci/main.tf`: agrega `liveness_probe` y `readiness_probe` sobre `/actuator/health:8080`.
- `infra/docker/nginx.conf`: conserva el prefijo `/api/v1/...` hacia `127.0.0.1:8080`.
- `infra/docker/frontend.Dockerfile`: compila por defecto con `VITE_DATA_SOURCE=api` y acepta `VITE_API_BASE_URL`, `VITE_OIDC_ISSUER`, `VITE_OIDC_CLIENT_ID`.
- **Requisitos previos para despliegue productivo posterior:** dominio controlado por el equipo + TLS válido, Keycloak productivo con base persistente y HTTPS, Azure Key Vault para secretos y red privada/restringida para PostgreSQL.
