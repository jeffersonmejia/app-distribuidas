# FRONT-003 — Interfaz de clientes y sesión

Issue: [#33](https://github.com/jeffersonmejia/app-distribuidas/issues/33) · Responsable: Dayanara (`Dayanarablb`)

## Lógica

- Mostrar la sesión autenticada y permitir elegir un tenant al que el usuario ya pertenece.
- El selector de tenant solo aporta el identificador de contexto a la solicitud. No concede acceso: backend valida actor, membresía activa y permiso.
- CRM consume `/api/v1/crm/customers` según `docs/crm/requerimientos.md`; listados no superan 5 elementos y muestran carga, vacío y error.
- Errores no exponen SQL, stack traces, credenciales ni datos de otro tenant.

## Autenticación aprobada y estado

El backend actual es OAuth2 Resource Server y valida bearer JWT. Por decisión aprobada por Jefferson el 2026-12-08, la interfaz debe integrar Keycloak mediante OpenID Connect Authorization Code + PKCE; el token se conserva solo en memoria y nunca en `localStorage` ni cookies. El login real es requisito de REL-001 y debe probarse con Keycloak local antes del domingo 2026-12-13.

`LoginPage.tsx` todavía informa que el proveedor no está configurado y no envía credenciales: el flujo real sigue pendiente de implementación. No enviar contraseñas a un endpoint propio ni inventar issuer/audience; usar la configuración por entorno documentada en `docs/autenticacion.md`. El backend mantiene validación de JWT, membresía, permiso y tenant.

## Criterio obligatorio para REL-001

- Implementar el login OIDC real de la SPA con Authorization Code + PKCE, mantener tokens solo en memoria y permitir que el usuario seleccione únicamente tenants obtenidos de sus membresías autorizadas.
- Verificar el recorrido con Keycloak local efímero y datos sintéticos; no aceptar sesión mock como sustituto de autenticación.
- Fecha límite de aceptación del producto: domingo 13 de diciembre de 2026. El despliegue productivo es posterior.

## Dependencias

FRONT-001/002 y contratos de identidad, tenancy y CRM. CRM-001 está completada, por lo que ya no es bloqueo.
