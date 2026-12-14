# ACC-001 — Diseño inicial del módulo contable

> **Estado:** documento exploratorio histórico. Las decisiones P-1 a P-4 y preguntas Q-1 a Q-10 fueron sustituidas por el contrato aprobado en [`tasks/ACC-002.md`](tasks/ACC-002.md) y la implementación vigente. La sección final registra su resolución; este diseño genérico de plan de cuentas no es el modelo autorizado del producto.

## Estado y alcance

El documento conserva el diseño inicial de la feature `accounting` (`backend/src/main/java/com/erp/features/accounting/`). El módulo sí está implementado; su contrato real y sus límites se describen en ACC-002 y en el código vigente.

Convención de este documento:

- **Definido**: se deriva de políticas ya aprobadas (`arquitectura.md`, `multitenancy.md`, `orm-code-first.md`, `testing.md`).
- Las etiquetas P-n y Q-n son referencias históricas del diseño inicial y no representan decisiones pendientes del producto.

Responsable: Esteban (`EMLarco`). Aprobación de alcance y criterios: Jefferson (`jeffersonmejia`).

## Modelo conceptual

El módulo sigue contabilidad de partida doble. Un **asiento** agrupa **movimientos** que afectan **cuentas**.

```text
Account 1 ───── * JournalLine * ───── 1 JournalEntry
(cuenta)          (movimiento)          (asiento)
```

- `JournalEntry` es la raíz del agregado y es propietaria de sus `JournalLine`. Los movimientos no existen ni se modifican fuera de su asiento.
- `Account` es un agregado independiente; los movimientos la referencian por `account_id`.

### Cuenta (`Account`)

| Campo | Tipo | Notas |
| --- | --- | --- |
| `id` | UUID | PK. |
| `tenant_id` | UUID NOT NULL | Tenant propietario. |
| `code` | texto | No forma parte del modelo de producto: ACC-002 usa cuentas contables fijas sin códigos. |
| `name` | texto | Nombre visible. |
| `type` | enum texto | `ASSET`, `LIABILITY`, `EQUITY`, `INCOME`, `EXPENSE` (P-1). |
| `parent_id` | UUID nullable | Propuesta histórica; el plan de producto es fijo y no jerárquico. |
| `postable` | boolean | Solo las cuentas imputables reciben movimientos (P-2). |
| `active` | boolean | Una cuenta inactiva no recibe movimientos nuevos. |
| auditoría | — | `created_at`, `updated_at`, `created_by`, `updated_by` (`orm-code-first.md`). |

Naturaleza de saldo (P-1): `ASSET` y `EXPENSE` son de naturaleza deudora; `LIABILITY`, `EQUITY` e `INCOME`, acreedora. Se deriva de `type`, no se almacena.

Las cuentas con movimientos contabilizados no se eliminan físicamente (definido por la política de registros contables); se desactivan.

### Asiento (`JournalEntry`)

| Campo | Tipo | Notas |
| --- | --- | --- |
| `id` | UUID | PK. |
| `tenant_id` | UUID NOT NULL | Tenant propietario. |
| `entry_number` | texto/secuencia | Propuesta histórica; el producto identifica la venta por UUID y no asigna numeración contable adicional. |
| `entry_date` | fecha | El contrato implementado registra `createdAt` en UTC; no define períodos contables ni cierres de período. |
| `description` | texto | Concepto. |
| `status` | enum texto | `DRAFT`, `POSTED`, `REVERSED` (P-3). |
| `reverses_entry_id` | UUID nullable | Si es un asiento de reversa, apunta al original (mismo tenant). |
| `posted_at` / `posted_by` | instante / UUID | Se completan al contabilizar. |
| auditoría | — | Igual que en cuenta. |

Ciclo de vida (P-3):

```text
DRAFT ──contabilizar──▶ POSTED ──revertir──▶ REVERSED
  │                        │
  └── editable/descartable └── inmutable; la corrección es un asiento compensatorio
```

Un asiento `POSTED` es inmutable y no se borra físicamente. Corregir un error implica crear un asiento de reversa (con los lados invertidos) que referencia al original y marca el original como `REVERSED`.

### Movimiento (`JournalLine`)

| Campo | Tipo | Notas |
| --- | --- | --- |
| `id` | UUID | PK. |
| `tenant_id` | UUID NOT NULL | Debe coincidir con el del asiento y el de la cuenta (FK compuestas). |
| `entry_id` | UUID | FK compuesta `(tenant_id, entry_id)` → asiento. |
| `account_id` | UUID | FK compuesta `(tenant_id, account_id)` → cuenta. |
| `side` | enum texto | `DEBIT` o `CREDIT`. |
| `amount` | `NUMERIC`/`BigDecimal` | Siempre > 0. El signo lo da `side`; USD con dos decimales. |
| `description` | texto nullable | Detalle del movimiento. |
| `line_number` | entero | Orden estable dentro del asiento. |

Se usa `side` + `amount` positivo en lugar de columnas débito/crédito separadas para que una línea no pueda tener ambos lados (P-4).

## Reglas de negocio iniciales

Cada regla se refuerza en el dominio y, cuando aplica, con constraints de PostgreSQL.

| ID | Regla | Refuerzo |
| --- | --- | --- |
| R-01 | Un asiento se contabiliza solo si la suma de débitos es igual a la suma de créditos. | Dominio; constraint diferible/verificación en la transacción de contabilización. |
| R-02 | Un asiento contabilizado tiene al menos dos movimientos. | Dominio. |
| R-03 | Todo `amount` es mayor que cero. | Dominio + `CHECK (amount > 0)`. |
| R-04 | Cada movimiento tiene exactamente un lado (`DEBIT` o `CREDIT`). | Enum + `NOT NULL`. |
| R-05 | Un movimiento solo puede usar cuentas activas e imputables del mismo tenant. | Dominio + FK compuesta con `tenant_id`. |
| R-06 | `code` de cuenta es único por tenant. | `UNIQUE (tenant_id, code)`. |
| R-07 | Un asiento `POSTED` o `REVERSED` no se modifica ni se elimina. | Dominio; restricción de actualización en persistencia. |
| R-08 | La corrección se hace con un asiento de reversa que invierte los lados del original; no se reescribe el original. | Dominio. |
| R-09 | Un asiento solo puede revertirse una vez. | `UNIQUE (tenant_id, reverses_entry_id)` parcial. |
| R-10 | No se cambia `type` ni se reasigna el `tenant_id` de una cuenta con movimientos contabilizados. | Dominio + constraint. |
| R-11 | Todos los movimientos de un asiento pertenecen al mismo tenant que el asiento. | FK compuesta. |
| R-12 | Toda operación recibe el contexto validado (`tenant_id`, `actor_id`) y filtra por él. | Caso de uso + RLS. |
| R-13 | Los listados paginan en la consulta con un máximo de 5 elementos y orden estable. | Validación en backend. |

Moneda: el contrato vigente usa únicamente USD con dos decimales; no hay multimoneda ni conversión de tipo de cambio.

## Contratos del módulo

Los contratos siguen `arquitectura.md`: el dominio no depende de Spring/JPA; `presentation` invoca puertos de entrada; `infrastructure` implementa puertos de salida; no se exponen entidades JPA.

### Puertos de entrada (`application/port/in`)

Todos los casos de uso reciben el contexto tenant/actor validado publicado por `tenancy.api`; las operaciones requieren `accounting:entry:read`, `accounting:entry:create` o `accounting:entry:reverse` según corresponda.

| Puerto | Entrada | Salida | Errores de negocio |
| --- | --- | --- | --- |
| `CreateAccountUseCase` | `code`, `name`, `type`, `parentId?`, `postable` | `AccountView` | código duplicado, padre inexistente o de otro tenant |
| `UpdateAccountUseCase` | `accountId`, `name?`, `active?` | `AccountView` | cuenta inexistente; desactivar con restricción (R-10) |
| `GetAccountUseCase` | `accountId` | `AccountView` | no encontrada |
| `ListAccountsUseCase` | `page`, `size` (≤ 5), filtros opcionales | `Page<AccountView>` | tamaño inválido |
| `CreateDraftEntryUseCase` | `entryDate`, `description`, lista de líneas | `JournalEntryView` | línea inválida (R-03/R-04/R-05) |
| `PostEntryUseCase` | `entryId` | `JournalEntryView` | descuadre (R-01), menos de 2 líneas (R-02), estado inválido |
| `ReverseEntryUseCase` | `entryId`, `reason` | `JournalEntryView` (reversa) | asiento no contabilizado o ya revertido (R-09) |
| `GetEntryUseCase` | `entryId` | `JournalEntryView` con líneas | no encontrado |
| `ListEntriesUseCase` | `page`, `size` (≤ 5), rango de fechas opcional | `Page<JournalEntryView>` | tamaño inválido |

`*View` son DTOs de `application/dto`. Un asiento inexistente o de otro tenant responde igual (no encontrado) para no revelar su existencia.

### Puertos de salida (`application/port/out`)

| Puerto | Responsabilidad |
| --- | --- |
| `AccountRepository` | Guardar y buscar cuentas por `(tenantId, id)` o `(tenantId, code)`; listar paginado en la consulta. |
| `JournalEntryRepository` | Guardar el asiento con sus líneas como una unidad; buscar por `(tenantId, id)`; listar paginado. |
| `EntryNumberGenerator` | No existe en el contrato de producto; se usa el UUID estable `saleId` y la clave idempotente `(tenant_id, sale_id)`. |
| `Clock` | Fuente de tiempo para `posted_at` y auditoría, para poder probar con tiempo fijo. |

Todos los métodos de repositorio reciben `tenantId` de forma explícita.

### Contrato público (`accounting.api`)

El contrato público implementado es `AccountingEntries`. POS invoca `recordSale` dentro de la transacción compartida de Inventory/POS/Accounting; el asiento derivado de una venta se persiste de forma idempotente. No se publican eventos en esta integración.

### Límite transaccional

- `PostEntryUseCase`, `ReverseEntryUseCase` y `CreateDraftEntryUseCase` ejecutan en una sola transacción: validar, asignar número, guardar asiento y líneas; sin escrituras parciales.
- Contabilizar y revertir deben ser seguros ante concurrencia: dos solicitudes sobre el mismo asiento no pueden producir dos reversas (R-09) ni contabilizar dos veces.

## Persistencia del diseño inicial

Esta descripción corresponde al modelo exploratorio anterior y no documenta el esquema actual ni su estado de implementación. Para el contrato vigente de Accounting, consultar [`tasks/ACC-002.md`](tasks/ACC-002.md) y el código del módulo.

## Plan de pruebas unitarias del diseño inicial

Los escenarios siguientes corresponden al modelo exploratorio sustituido; no son criterios pendientes de implementación ni describen las pruebas actuales del producto. Las verificaciones vigentes se rigen por las tareas de aceptación y `testing.md`.

| ID | Escenario | Resultado esperado | Regla |
| --- | --- | --- | --- |
| T-01 | Asiento con débitos = créditos y 2 líneas | Se contabiliza (`POSTED`) | R-01, R-02 |
| T-02 | Asiento con débitos ≠ créditos | Rechazado, sin cambios de estado | R-01 |
| T-03 | Asiento con una sola línea | Rechazado | R-02 |
| T-04 | Línea con monto 0 o negativo | Rechazada | R-03 |
| T-05 | Línea sin lado | Rechazada | R-04 |
| T-06 | Línea con cuenta inactiva | Rechazada | R-05 |
| T-07 | Línea con cuenta no imputable | Rechazada | R-05 |
| T-08 | Línea con cuenta de otro tenant | Rechazada como no encontrada | R-05, R-12 |
| T-09 | Crear cuenta con código existente en el mismo tenant | Rechazada | R-06 |
| T-10 | Mismo código en tenants distintos | Permitido | R-06 |
| T-11 | Modificar asiento `POSTED` | Rechazado | R-07 |
| T-12 | Revertir asiento `POSTED` | Crea reversa con lados invertidos; original `REVERSED` | R-08 |
| T-13 | Revertir asiento ya revertido | Rechazado | R-09 |
| T-14 | Revertir asiento en `DRAFT` | Rechazado | R-08 |
| T-15 | Suma con `BigDecimal` de importes con decimales (p. ej. 0.1 + 0.2 vs 0.3) | Cuadra sin error de redondeo | R-01 |
| T-16 | Listar con `size` > 5 | Rechazado por validación | R-13 |
| T-17 | Caso de uso sin contexto de tenant | Rechazado antes de acceder a datos | R-12 |
| T-18 | Contabilizar descuadrado no deja líneas ni número consumido | Sin efectos parciales (con puertos simulados) | R-01 |

Cobertura objetivo: la política de `docs/quality.md` (cobertura diferencial mínima del 80% en PR hacia `develop`). Las pruebas de integración (constraints, FK compuestas, concurrencia sobre reversa, RLS) y de aislamiento tenant quedan para la implementación y las ejecuta Jennifer con los criterios que defina Jefferson.

## Resolución de preguntas de diseño inicial

Las preguntas de la primera versión del diseño quedaron resueltas por el contrato de ACC-002 y la implementación existente; no bloquean el producto:

| Referencia | Resolución vigente |
| --- | --- |
| Q-1 | `BigDecimal`/`NUMERIC` con escala de dos decimales, en USD; no se usa `float` ni `double`. |
| Q-2 | No hay códigos contables configurables por tenant; se usan las cuentas fijas Caja/Bancos, Ventas e Impuestos por pagar. |
| Q-3 | No existe plan jerárquico ni plan de cuentas configurable; el producto usa las cuentas fijas aprobadas. |
| Q-4 | No hay `entry_number` ni secuencia con huecos; el `saleId` UUID identifica la venta y la idempotencia es `(tenant_id, sale_id)`. |
| Q-5 | No se modelan períodos contables cerrables en el alcance actual; la fecha expuesta es `createdAt` UTC. |
| Q-6 | Solo USD; no hay multimoneda ni conversión de tipo de cambio. |
| Q-7 | Se usa el contexto validado publicado por `tenancy.api`; permisos `accounting:entry:read`, `accounting:entry:create` y `accounting:entry:reverse`. |
| Q-8 | POS es el único productor de asientos de venta y llama a `AccountingEntries.recordSale` dentro de la transacción compartida; la venta aceptada crea directamente el asiento contabilizado. |
| Q-9 | Los asientos no se purgan automáticamente. Los índices se basan en los filtros/paginación implementados; no se inventa una política de borrado o retención automática. |
| Q-10 | Las propuestas genéricas de cuenta jerárquica y configuración por tenant quedan sustituidas por el modelo fijo y los estados implementados en ACC-002. |

Para cualquier expansión futura (multimoneda, períodos cerrados, plan de cuentas configurable o retención legal diferenciada), se requiere una tarea nueva; ninguna es necesaria para cerrar las decisiones del producto actual.
