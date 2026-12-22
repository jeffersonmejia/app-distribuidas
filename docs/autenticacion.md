# AUTH-001 — Autenticación y permisos del producto

## Decisiones aprobadas

- **Proveedor:** Keycloak autogestionado en Azure para producción y una instancia local efímera para pruebas. La instancia productiva será única, con base de datos persistente, HTTPS y respaldos; se aceptan interrupciones del proveedor y no se promete SLA.
- **Flujo web:** la SPA usa OpenID Connect Authorization Code con PKCE. El login real desde la interfaz es requisito para cerrar el producto. Los tokens viven solo en memoria del cliente; no se guardan en `localStorage` ni en cookies.
- **API:** el backend es OAuth 2.0 Resource Server. No emite tokens ni almacena contraseñas. Valida firma, `iss`, `aud`, `exp`, `nbf` y obtiene el actor únicamente del claim `sub` (UUID).
- **Autorización:** `X-Tenant-ID` solo selecciona un tenant. `tenancy` valida actor, membresía activa y permiso explícito antes de cualquier acceso a datos tenant-scoped. No se aceptan actor, tenant, roles o permisos del cliente como autorización.
- **Tenants:** la creación inicial del tenant y su primera membresía se hacen mediante provisión operativa autorizada; no hay registro público ni autoasignación de permisos.
- **Configuración:** `AUTH_ISSUER_URI` y `AUTH_AUDIENCE` se configuran por entorno. Los secretos de producción se guardan en Azure Key Vault y se acceden mediante la identidad OIDC del despliegue; no se versionan valores ni credenciales.

Estas decisiones quedaron aprobadas por Jefferson (`jeffersonmejia`) el 8 de diciembre de 2026. No queda pendiente elegir proveedor, flujo de login, estrategia de almacenamiento del token ni política de alta inicial de tenants.

## Seguridad del ciclo de solicitud

El cliente obtiene el token de Keycloak mediante PKCE y envía `Authorization: Bearer <token>` en cada solicitud protegida. El backend rechaza un token ausente o inválido con `401`; tenant ausente/malformado, membresía ausente o revocada y permiso insuficiente reciben `403` genérico. No consulta datos de negocio antes de autorizar ni revela si existe un recurso en otro tenant.

El backend no registra tokens, firmas, credenciales ni datos de tenant/actor. La protección CSRF de Spring Security permanece habilitada: la autenticación usa la cabecera Bearer, no cookies. No se desactiva CSRF globalmente.

## Estado y condiciones de cierre

La sesión del frontend todavía usa un repositorio simulado y el login OIDC real no está implementado. Por tanto, esta es la decisión objetivo, no una afirmación de que el producto ya la cumple. REL-001 exige implementar y probar el flujo contra Keycloak local antes del domingo 13 de diciembre de 2026. El despliegue a Azure es posterior, requiere dominio controlado por el equipo y HTTPS válido, y no se ejecutará como parte de este cierre.

La configuración local y sus limitaciones actuales se describen en [`ejecucion-local.md`](ejecucion-local.md). Los valores concretos de issuer/audience pertenecen a la configuración del entorno y nunca deben inventarse ni incluirse como secretos en el repositorio.

## Referencias

- [Spring Security — OAuth 2.0 Resource Server JWT](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html)
- [OpenID Foundation — Authorization Code Flow with PKCE](https://openid.net/specs/openid-connect-core-1_0.html)
- [OWASP — REST Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html)
