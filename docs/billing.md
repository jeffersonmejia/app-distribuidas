# Planes, pago y registro de empresa (billing)

## Qué hace

La primera vez que una persona inicia sesión (con Google, Microsoft o Keycloak) **no puede entrar al sistema** hasta completar tres pasos, en este orden:

1. **Elegir plan.** Se muestran los 3 planes con precio y módulos incluidos.
2. **Pagar con PayPal.** El backend crea la orden con el precio guardado en la base de datos (el navegador nunca envía el monto) y, cuando PayPal aprueba, el backend **captura y verifica** el pago: estado `COMPLETED`, monto exacto, moneda `USD` y referencia del checkout.
3. **Datos de la empresa.** Nombre, RUC, responsable, correo, teléfono, país, ciudad y dirección.

Al terminar, el backend crea en **una sola transacción** el tenant nuevo, su perfil, la membresía del dueño con los permisos del plan y la suscripción, y marca el pago como `COMPLETED`. La empresa nace vacía: sin clientes, productos, ventas, asientos ni movimientos.

Si la persona recarga la página después de pagar, el registro continúa en el paso 3: el pago no se pierde ni se cobra dos veces.

## Planes

| Código | Nombre | Precio (USD/mes) | Usuarios | Módulos |
|---|---|---|---|---|
| `BASICO` | Básico | 19.00 | 1 | Clientes, Inventario, Ventas, Contabilidad |
| `PROFESIONAL` | Profesional | 39.00 | 5 | Básico + Proyectos + gestión de usuarios |
| `EMPRESARIAL` | Empresarial | 69.00 | 25 | Profesional + Marketing |

Los precios y permisos están en la migración `V20261221_002__billing_create_plans_and_checkouts.sql`. Para cambiarlos en una base que ya tiene la migración aplicada, crea una migración nueva; no edites la existente, porque Flyway detecta el cambio de checksum.

Los módulos se controlan con los **permisos** que recibe la membresía según el plan. El backend ya rechaza con `403` cualquier módulo no incluido; el frontend además oculta esos módulos del menú y muestra «Módulo no incluido en tu plan».

## Configuración de PayPal

El backend lee las credenciales solo de variables de entorno:

| Variable | Ejemplo | Notas |
|---|---|---|
| `PAYPAL_ENVIRONMENT` | `sandbox` / `live` | `sandbox` para pruebas, `live` para cobros reales |
| `PAYPAL_CLIENT_ID` | `AbC...` | Client ID de la app REST. Es público: el backend se lo entrega al botón de PayPal del frontend |
| `PAYPAL_CLIENT_SECRET` | `EFg...` | **Secreto.** Solo en el backend, nunca en `VITE_*` |

Pasos:

1. En <https://developer.paypal.com> → *Apps & Credentials*, crea una app REST (en Sandbox para pruebas).
2. Copia el Client ID y el Secret en las variables de arriba: local en `.env`, y en Azure como variables/secretos del contenedor del backend. En GitHub Actions, `deploy-develop.yml` ya lee `vars.PAYPAL_CLIENT_ID`, `vars.PAYPAL_ENVIRONMENT` y `secrets.PAYPAL_CLIENT_SECRET`.
3. Reinicia el backend.

Sin credenciales, la pantalla de pago muestra «La pasarela de pagos todavía no está configurada» y nadie puede crear empresa. En modo `VITE_DATA_SOURCE=mock` aparece el botón «Simular pago aprobado», que sirve para demos.

El botón de PayPal se carga desde `https://www.paypal.com/sdk/js`. Si algún día se agrega una Content-Security-Policy en Nginx, hay que permitir `www.paypal.com` y `*.paypal.com` en `script-src`, `frame-src` y `connect-src`.

## API (requiere JWT, **no** requiere `X-Tenant-ID`)

| Método | Ruta | Uso |
|---|---|---|
| `GET` | `/api/v1/billing/plans` | Catálogo de planes |
| `GET` | `/api/v1/billing/onboarding` | Paso actual (`SELECT_PLAN`, `COMPANY_DETAILS`, `COMPLETED`), planes y configuración pública de PayPal |
| `POST` | `/api/v1/billing/checkouts` | `{ "planCode": "BASICO" }` → crea la orden de PayPal |
| `POST` | `/api/v1/billing/checkouts/{id}/capture` | Captura y verifica el pago en PayPal |
| `POST` | `/api/v1/billing/checkouts/{id}/registration` | Datos de la empresa → crea el tenant |

## Seguridad (RLS)

- `billing_checkout`: cada actor solo ve y modifica sus propios pagos (`app.actor_id`). Solo puede haber un pago `PAID` pendiente por actor.
- El runtime puede insertar en `tenant`, `tenant_membership`, `tenant_membership_permission` y `tenant_profile` **solo** para el tenant marcado en `app.provisioning_tenant_id`, creado por el mismo actor en **esa misma transacción** (`created_at = now()`). No sirve para entrar ni agregar permisos a empresas existentes.
- `billing_subscription` solo se inserta desde un checkout `PAID` del mismo actor, tenant y plan.
- `billing_plan` y `billing_plan_permission` son catálogos globales de solo lectura.

## Pendiente (fuera de este alcance)

- **Renovación automática mensual.** Hoy se cobra el primer periodo con PayPal Orders y se guarda `current_period_end`. Para cobrar cada mes automáticamente hay que crear los planes en PayPal Subscriptions y un webhook que actualice `billing_subscription`.
- Cambiar de plan desde Configuración.
- Webhook de PayPal para reembolsos o contracargos.
