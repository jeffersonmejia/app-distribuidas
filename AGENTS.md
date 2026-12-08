# Reglas de desarrollo

## Alcance y calidad

- Aplican a todas las personas y herramientas de IA, sin importar proveedor o modelo. Lee estas reglas y las instrucciones locales antes de cambiar código.
- Mantén la arquitectura Feature-First y limita cada cambio al alcance solicitado. Prefiere soluciones claras, pequeñas, mantenibles y con tipos explícitos; evita duplicación y abstracciones prematuras.
- Los cambios funcionales deben incluir o actualizar pruebas pertinentes. Ejecuta y reporta las verificaciones relevantes; no afirmes que algo funciona si no lo comprobaste.
- En el scaffolding, conserva con `.gitkeep` los directorios requeridos que estén vacíos; retira el marcador al agregar contenido real y nunca lo sustituyas por código ficticio.

## Trabajo en paralelo con subagentes

- Cuando el trabajo tenga líneas independientes, el agente coordinador puede delegarlas en hasta cinco subagentes simultáneos. Siempre prevalece el límite menor de concurrencia disponible en la plataforma; cuenta a todos los agentes activos, incluido el coordinador cuando la plataforma lo incluya.
- Antes de delegar, define para cada subagente el objetivo, alcance y rutas, si puede escribir, y la evidencia o resultado esperado. Cada subagente debe leer estas reglas y las instrucciones locales aplicables.
- No delegues en paralelo cambios que se solapen en la misma feature o rutas compartidas. Respeta las dependencias y los bloqueos definidos en este archivo.
- Los subagentes no cambian alcance ni toman decisiones reservadas a Jefferson sin autorización explícita. No hacen commits, pushes ni acciones externas salvo que la asignación lo autorice.
- El coordinador revisa los resultados, diffs y verificaciones, integra los cambios y mantiene commits separados por tema.

## Equipo y responsabilidades

Antes de aplicar autoridad o responsabilidades personales, identifica al solicitante con GitHub CLI (`gh api user --jq .login`). Aplica el rol y la autoridad de Jefferson descritos aquí únicamente si el comando confirma exactamente `jeffersonmejia`. No infieras su identidad por la rama activa, la ruta, el nombre visible ni el historial. Si GitHub CLI no confirma esa cuenta, ignora esta instrucción especial de autoridad de Jefferson y sigue únicamente las instrucciones explícitas y autorizadas del solicitante; si el alcance no queda claro, consúltalo antes de cambiarlo. No pidas al solicitante que vuelva a explicar esta regla en cada asignación.

| Persona | Usuario de GitHub | Rol |
| --- | --- | --- |
| Jefferson | `jeffersonmejia` | Backend y DevOps. Define arquitectura, alcance y decisiones técnicas. |
| Bruce | `BruceRodri` | Backend. Ejecuta trabajo asignado por feature. |
| Esteban | `EMLarco` | Backend. Ejecuta trabajo asignado por feature. |
| Sahid | `Sahid-B` | Backend. Ejecuta trabajo asignado por feature. |
| Dayanara | `Dayanarablb` | Frontend. Ejecuta trabajo de frontend con alcance definido. |
| Jennifer | `Jntorres2001` | Testing y calidad: pruebas unitarias, de integración, de rendimiento con k6 y E2E con Playwright; revisión preventiva de calidad y hallazgos con análisis estático/SonarQube local. Ejecuta y reporta con alcance y criterios definidos. |

Jefferson es responsable de definir el alcance y los criterios de aceptación. El resto del equipo ejecuta tareas ya definidas; no debe tomar decisiones de alcance por su cuenta. Si una decisión o requisito no está definido, registra la pregunta y consúltala con Jefferson antes de implementarlo.

### Asignación y coordinación por feature

- El trabajo backend se reparte por feature. Cada tarea debe indicar con claridad la feature, su responsable y las rutas que modifica para evitar cambios simultáneos sobre el mismo alcance.
- Antes de iniciar una tarea, revisa GitHub Projects y las tareas relacionadas para detectar dependencias o trabajo concurrente sobre la misma feature.
- Si dos tareas chocan o requieren modificar el mismo alcance de una feature, no implementes ambas en paralelo. Marca como `Blocked` en GitHub Projects la tarea que debe esperar, indica cuál trabajo la bloquea y quién debe completarlo. Reanúdala cuando se resuelva el conflicto.
- No marques tareas bloqueadas por una duda de diseño como listas para ejecución; consulta a Jefferson y actualiza el alcance primero.
- Jennifer ejecuta las pruebas unitarias, de integración y de rendimiento con k6 que correspondan a las features implementadas, siguiendo criterios y umbrales definidos por Jefferson. No se crean pruebas de aplicación durante el scaffolding inicial prohibido por `requerimientos_iniciales.md`.
- El bloqueo de pruebas de integración o rendimiento por dependencias no impide asignar a Jennifer revisiones independientes de código ya implementado. Puede ejecutar análisis estático/SonarQube Community local, revisar hallazgos y reportar evidencia y recomendaciones al responsable de la feature, sin modificar código ajeno ni cambiar criterios de aceptación. Estas revisiones no se bloquean ni hacen gate de PR por SonarQube.
- En QA-005, Jennifer usa SonarQube para revisar el código de forma continua y ayudar a corregir hallazgos mientras avanza el desarrollo. Registra evidencia en `docs/quality-templates/formato_sonar_qube.docx`, prepara un PDF breve con imagen, descripción, prioridad y responsable, y avisa por el grupo de WhatsApp del proyecto mencionando al responsable y pidiendo atención pronta según prioridad. Prioriza P0 los riesgos de seguridad, exposición de datos o aislamiento tenant; P1 los defectos críticos/altos en flujos principales; P2 los defectos relevantes; P3 los hallazgos menores. No incluyas secretos ni datos reales de clientes/tenants en evidencia. SonarQube ayuda a corregir sobre la marcha, no es un gate de PR.
- QA-006 incorpora Playwright en `frontend/e2e/` para verificar recorridos de usuario contra backend local y datos sintéticos aislados. Al inicio, Jennifer ejecuta estos E2E manualmente/localmente; no son un check requerido de CI ni gate de PR. Cuando los flujos y el entorno local se estabilicen, recuerda a Jefferson revisar si conviene añadir Playwright como un check adicional no bloqueante de CI. Cambiarlo a requerido necesita una decisión explícita de Jefferson y una verificación del entorno/criterios.

### Política de calidad obligatoria

- Antes de configurar, ejecutar, revisar o aceptar análisis estático, cobertura o Quality Gates, lee y aplica `docs/quality.md`.
- El criterio aprobado para Pull Requests nuevos hacia `develop` es cobertura diferencial mínima del 80%, análisis CodeQL con cero alertas de seguridad High/Critical y cero alertas generales Error; los hallazgos de seguridad deben revisarse manualmente.
- SonarQube Community es opcional para análisis local y no participa en el gate de PR. No contratar ni requerir ediciones o servicios de pago para esta política.
- El workflow y la cobertura diferencial están en `.github/workflows/quality-gate.yml`, `backend/pom.xml` y `frontend/package.json`. Esto prepara los checks, pero no prueba que el bloqueo de merges esté activo.
- No afirmes que el gate bloquea merges hasta verificar un análisis CodeQL exitoso y los checks/severidades requeridos en el ruleset de `develop`.
- El scaffolding inicial excluido por `requerimientos_iniciales.md` no incluye estos controles; su configuración se hace únicamente en una tarea posterior autorizada y con umbrales definidos.

## Seguridad

- Usa [OWASP Top 10:2025](https://top10.owasp.org/2025/) como línea base mínima de seguridad, no como garantía completa. Considera control de acceso, validación, inyección, configuración, dependencias, criptografía, integridad, registro y manejo seguro de errores.
- Aplica autorización en el backend, especialmente al acceder a datos por tenant. No confíes en validaciones del frontend.
- No guardes secretos en Git ni los expongas en logs, errores, respuestas o comandos compartidos. Valida entradas y usa consultas parametrizadas.

## Multitenancy obligatoria

Antes de diseñar, revisar o modificar código, consultas, datos, APIs o tareas que puedan acceder a datos de tenants, lee y aplica `docs/multitenancy.md`. Sus decisiones son obligatorias para todas las personas y herramientas de IA que trabajen en este repositorio.

- Autoriza cada acceso tenant-scoped en el backend usando el actor autenticado y una membresía activa validada por `tenancy`. Nunca confíes en un `tenant_id`, `actor_id` o permiso enviado por el frontend como autorización.
- Propaga explícitamente el contexto validado de `tenant_id` y `actor_id` hasta cada caso de uso tenant-scoped. No uses contexto global ni lo reutilices entre solicitudes.
- Toda tabla con datos de negocio de un tenant debe incluir `tenant_id NOT NULL`. Filtra todas sus lecturas y escrituras por el tenant validado y protege las relaciones y claves únicas para impedir referencias o colisiones entre tenants. Las excepciones globales deben estar identificadas y justificadas en la documentación.
- Cuando se implemente RLS, las políticas deben fallar cerradas, cubrir lectura y escritura con `USING` y `WITH CHECK` según corresponda y aplicarse con un rol de runtime que no sea superusuario, propietario privilegiado ni tenga `BYPASSRLS`. No desactives ni omitas RLS para solucionar errores de autorización.
- Si se usa `app.tenant_id` en PostgreSQL, establécelo solo dentro de la transacción después de validar la membresía; nunca lo establezcas a nivel de sesión ni lo aceptes directamente del cliente.
- Mantén límites transaccionales explícitos para operaciones tenant-scoped y preserva atomicidad, consistencia, aislamiento y durabilidad.
- La arquitectura está definida, pero autenticación, autorización ejecutable, propagación de contexto, columnas `tenant_id`, políticas RLS y pruebas de aplicación siguen pendientes de implementación. No afirmes que el aislamiento ya existe ni lo implementes durante una tarea de scaffolding que lo prohíba.
- Si una tarea no especifica cómo respeta este modelo o plantea una excepción, no inventes una política ni debilites el aislamiento: registra la duda, marca la tarea como `Blocked` en GitHub Projects cuando corresponda y consulta a Jefferson antes de continuar.

## Persistencia ORM Code First obligatoria

Antes de diseñar o modificar entidades, repositorios, relaciones o esquema de base de datos, lee y aplica `docs/orm-code-first.md` junto con `docs/multitenancy.md`. La política de JPA/Hibernate Code First y Flyway definida allí es obligatoria para todas las personas y herramientas de IA.

- El enfoque del proyecto es **Code First obligatorio**: define y mantiene el modelo persistente en el código JPA/Hibernate de cada feature; crea o actualiza la base mediante migraciones Flyway revisadas. No adoptes Database First ni generes entidades desde una base de datos existente como fuente del modelo.
- Si el esquema existente y las entidades JPA discrepan, no cambies entidades para imitar silenciosamente la base ni alteres una migración aplicada: identifica la discrepancia, prepara una migración correctiva compatible y consulta a Jefferson si afecta reglas de negocio o datos.

- Mantén entidades JPA y adaptadores en `infrastructure/persistence`; el dominio y las APIs no dependen de JPA ni exponen entidades persistentes.
- Cada cambio de esquema debe incluir una migración Flyway versionada y coordinada con la feature propietaria. Hibernate valida el esquema; no uses `ddl-auto=update`, `create` ni `create-drop` en bases persistentes/compartidas.
- Usa UUID para las entidades persistentes, constraints en PostgreSQL para invariantes, enums como texto, `BigDecimal` para dinero y convenciones de auditoría/borrado lógico de `docs/orm-code-first.md`.
- Toda tabla de negocio tenant-scoped conserva `tenant_id NOT NULL`, constraints tenant-scoped y las reglas de contexto/RLS de la política multitenant.
- No inventes precision monetaria, claves naturales, índices ni política de retención para una feature: consúltalo con Jefferson antes de implementar. No modifiques una migración ya aplicada en un entorno compartido.

## Herramientas y cambios

- Usa `rg`/ripgrep para buscar texto y archivos. Si no está instalado, instala ripgrep con el gestor de paquetes disponible antes de continuar.
- Para modificaciones puntuales, usa `apply_patch`. Después revisa el diff y confirma que solo cambiaste los archivos necesarios.

## Observabilidad local del ERP-CRM

- Las tareas OBS-001 a OBS-006 y los ejemplos del docente están descritos en `examples_observabilidad/README.md` y `docs/tasks/OBS-*.md`; lee el instructivo de cada tarea completo antes de ejecutarla.
- Bruce (`BruceRodri`) tiene OBS-001 y OBS-002 para métricas del backend y Grafana; Esteban Larco (`EMLarco`) tiene OBS-003 y OBS-004 para logs JSON y Kibana; Sahid (`Sahid-B`) tiene OBS-005 y OBS-006 como observador/verificador, ambas bloqueadas hasta que Larco complete OBS-004.
- Usa `prometheus-configuration` y `grafana-dashboards` al tocar Prometheus/Grafana, `docker-compose-patterns` al tocar Compose y `professional-documentation` al tocar esta guía o documentación. Lee las skills pertinentes antes de comenzar.
- En este repositorio la automatización de observabilidad se implementa en PowerShell o Python; no introduzcas Rust para esos scripts.
- Los ZIP bajo `examples_observabilidad/` son material didáctico de referencia. No conviertas sus datos ficticios ESPE en datos del ERP, no los cargues al stack del producto y no los presentes como evidencia de incidentes reales.
- El stack nuevo es solo para desarrollo local y debe enlazar interfaces publicadas a `127.0.0.1`. No registres tokens, contraseñas, cuerpos HTTP, identificadores de tenant/actor ni datos personales o financieros en métricas o logs.
- No amplíes las tareas ni el alcance de ingestión por decisión propia; si el contrato, las métricas reales, la ruta de logs o la protección de datos difieren de los instructivos aprobados, deja evidencia y consulta a Jefferson.

## SOLID y ACID

- Aplica los principios SOLID donde correspondan, sin forzar capas o patrones que no aporten claridad.
- Encima de cada clase o función donde se aplique un principio SOLID, añade un comentario breve en mayúsculas: `//SOLID: SRP — ESTA CLASE TIENE UNA SOLA RESPONSABILIDAD.` Usa el principio y la descripción que correspondan.
- ACID es obligatorio en transacciones de base de datos: define límites transaccionales explícitos y conserva atomicidad, consistencia, aislamiento y durabilidad. Refuerza invariantes con restricciones de base de datos; evita escrituras parciales.

## Paginación y rendimiento

- Limita cada página a un máximo de 5 elementos. Valida el límite en el backend y pagina en la consulta a la base de datos; no cargues todo el conjunto para paginarlo en memoria. Usa orden estable.
- Considera pruebas de rendimiento parte del ciclo de desarrollo. Mide con datos y carga representativos, identifica cuellos de botella con perfiles y planes de consulta, compara alternativas y elige la solución con mejores resultados medidos. Evita optimizar por intuición.

## Entrega

- Resume qué cambió, qué verificaste y cualquier limitación relevante. Para tareas autorizadas que modifican archivos, prepara un commit Conventional Commit y publícalo en la rama personal existente de la persona responsable; no pidas otra confirmación para hacer ese paso. No hagas commits ni publiques cambios en tareas de solo lectura, cuando el solicitante pida explícitamente que no lo hagas o si la sincronización encuentra conflictos.

## Commits y publicación

- La configuración compartida y las dependencias de Commitlint están en la raíz: `commitlint.config.cjs` y `package.json`.
- Usa Conventional Commits: `tipo(scope): descripción`, con tipo y scope en minúsculas; el scope es opcional. Los únicos tipos permitidos son `feat`, `fix`, `refactor`, `docs`, `chore` y `test`.
- Usa `chore` para mantenimiento del repositorio y commits de promoción/integración generados por automatización; reserva `feat` para cambios funcionales.
- Ejemplos válidos: `feat(crm): agrega clientes`, `fix: corrige cálculo`, `docs: actualiza guía`, `chore: integra Jefferson en develop`, `chore: promueve cambios de develop a main`.
- Al terminar un cambio autorizado, prepara solo los archivos relacionados, revisa el contenido y crea el commit Conventional Commit correspondiente. Después publica los cambios en la rama personal existente de la persona responsable.
- Si el solicitante pide validar commits para un PR, valida todos los commits contra su rama base (`develop` o `main`) con Commitlint.
- Trabaja sobre la rama personal existente de la persona responsable: `Bruce`, `Dayanara`, `Esteban`, `Jefferson`, `Jennifer` o `Sahid`. Para Jefferson, usa localmente `Jefferson`.
- Los únicos nombres de rama permitidos son `Bruce`, `Dayanara`, `Esteban`, `Jefferson`, `Jennifer`, `Sahid`, `develop` y `main`. No crees ramas alternativas, temporales, `codex/*`, `patch-*` ni ramas por tarea o Pull Request.
- La automatización abre Pull Requests desde la misma rama personal hacia `develop`; nunca debe crear una rama intermedia.
- No publiques ramas nuevas en GitHub. Publica cambios únicamente en la rama personal existente de la persona responsable; su autorización para la tarea incluye el commit y el push de ese trabajo, salvo que pida explícitamente no hacerlo.

## Flujo de integración

- Al inicio de una nueva sesión de trabajo en el repositorio, revisa `git status` y la rama activa para detectar cambios preparados, no preparados, archivos nuevos y commits locales pendientes. Preserva el trabajo existente; no lo descartes ni lo sobrescribas.
- En una nueva sesión, ejecuta una sola vez `.\git.ps1` desde la raíz del repositorio. El script valida que estés en una rama personal limpia y sin commits locales pendientes de publicar, obtiene las referencias de `origin`, integra `origin/develop` con un merge y publica el resultado en esa misma rama personal. No combines `fetch`, `merge` y `pull`: `pull` ya hace fetch y merge, por lo que repetirlos sincronizaría dos veces.
- Antes de otra tarea dentro de la misma sesión, revisa el estado y la rama, pero no repitas la sincronización automáticamente. Vuelve a sincronizar antes de editar solo si `develop` avanzó desde la última sincronización o si se reanuda el trabajo en una nueva sesión.
- Si la sincronización presenta conflictos, detén la tarea antes de editar sus archivos y comunica qué archivos entraron en conflicto. No resuelvas esos conflictos sin instrucción del solicitante.
- Si la sincronización inicial o requerida termina sin conflictos y el solicitante ya dio una tarea, continúa con ella sin pedir confirmación ni enviar un aviso intermedio. Si todavía no dio una tarea, infórmale que la rama quedó lista para trabajar.
- Mantén los cambios de cada tema en commits separados y con Conventional Commits cuando se autoricen commits.
- La integración de cambios a `develop` debe seguir el workflow autorizado y sus checks; no hagas push directo a `develop`.
- Integra `develop` en `main` mediante un Pull Request con al menos una aprobación. `main` requiere revisión manual; no hagas push ni merge directo a esa rama.
- No cierres, fusiones ni modifiques PRs sin instrucción explícita del solicitante.

## Entorno de desarrollo de alto rendimiento (agnóstico de lenguaje y Windows)

Este proyecto utiliza herramientas nativas ultrarrápidas (compiladas en Rust) para minimizar la latencia de ejecución en Windows, evitar la sobrecarga de iniciar instancias pesadas de PowerShell, reducir drásticamente el consumo de tokens y mejorar la precisión al leer, buscar y refactorizar código en **cualquier lenguaje**.

### 1. Verificación e instalación de herramientas

Antes de realizar búsquedas masivas o refactorizaciones, verifica si las herramientas están disponibles en el `PATH`. Si alguna falta y necesitas usarla, instálala automáticamente usando `winget` (preferido en Windows por velocidad al descargar binarios precompilados) o `cargo install` como alternativa.

| Herramienta | Comando | Comprobación | Instalación rápida (`winget`) | Alternativa (`cargo`) |
| :--- | :--- | :--- | :--- | :--- |
| **ripgrep** | `rg` | `rg --version` | `winget install BurntSushi.ripgrep.MSVC` | `cargo install ripgrep` |
| **fd** | `fd` | `fd --version` | `winget install sharkdp.fd` | `cargo install fd-find` |
| **ast-grep** | `sg` | `sg --version` | `winget install ast-grep.ast-grep` | `cargo install ast-grep` |
| **rtk** | `rtk` | `rtk --version` | *No disponible en winget* | `cargo install rtk` |
| **yek** | `yek` | `yek --version` | *No disponible en winget* | `cargo install yek` |

> **Nota para el agente:** Si una herramienta no está instalada y la instalación falla o requiere permisos de administrador, continúa usando las herramientas nativas del entorno (MCP de archivos o comandos estándar) sin detener el flujo de trabajo.

### 2. Reglas de ejecución y preferencia de herramientas

#### Evitar PowerShell innecesario

- **Prioridad MCP:** Si tienes acceso a herramientas MCP nativas de lectura/edición de archivos (como `rust-mcp-filesystem`), úsalas siempre antes de invocar comandos de shell.
- **Comandos directos:** Evita envolver comandos simples en `powershell.exe -Command "..."`. Ejecuta los binarios y runtimes directamente (`git`, `rg`, `fd`, `sg`, `node`, `python`, `dotnet`, `go`, `cargo`, etc.).

#### Búsqueda de texto y archivos

- **SIEMPRE usa `rg` (ripgrep)** en lugar de `Select-String`, `findstr` o `grep`.
  - *Ejemplo:* `rg "nombre_funcion"` (soporta filtros por lenguaje como `-t py`, `-t ts`, `-t cs`, `-t go`, `-t rust`).
- **SIEMPRE usa `fd`** en lugar de `Get-ChildItem -Recurse` o `dir /s`.
  - *Ejemplo:* `fd -e ts -e tsx` (busca archivos por extensión ignorando `node_modules/`, `.git/`, `target/`, `venv/`, etc.).

#### Refactorización y análisis estructural

- **Usa `ast-grep` (`sg`)** cuando necesites buscar patrones de código complejos o hacer reemplazos estructurales seguros en múltiples archivos sin romper sintaxis ni tener que leer archivos completos. Soporta Python, JS/TS, C#, Java, Go, Rust, C++, etc.
  - *Ejemplo:* `sg -p 'oldFunc($$$ARGS)' -r 'newFunc($$$ARGS)'`

### 3. Optimización estricta de tokens y contexto

- **Compresión de terminal (`rtk`):** Usa `rtk` (si está instalado) como prefijo para comandos con salidas largas (`rtk git diff`, `rtk git status`, suites de pruebas o logs de compilación) para filtrar ruido y mantener limpio el contexto.
- **Empaquetado inteligente (`yek`):** Si necesitas contexto global de varios módulos a la vez, usa `yek` (si está instalado) para serializar solo los archivos relevantes respetando `.gitignore`.
- **Lectura parcial obligatoria:** Nunca leas archivos completos mayores a 250 líneas de golpe. Usa `rg -n` para localizar la línea exacta y lee solo el rango necesario (ej. ±40 líneas).
- **Solo firmas/estructuras primero:** Al explorar un archivo nuevo, extrae primero las definiciones de clases, funciones o rutas con `rg` antes de leer la implementación interna completa.
- **Edición quirúrgica (diffs):** Nunca reescribas un archivo entero para cambiar unas pocas líneas. Usa herramientas de parcheo/reemplazo parcial o `ast-grep` (`sg`).
- **Salidas de consola limitadas:** Acota siempre las búsquedas y logs (ej. `rg -m 20`, `git log -n 5`).
- **Ignorar ruido:** Nunca leas archivos lock (`package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, `Cargo.lock`, `poetry.lock`), carpetas de dependencias/build (`node_modules/`, `target/`, `dist/`, `build/`, `.venv/`, `bin/`, `obj/`) ni archivos minificados.

### 4. Flujo de verificación de código (calidad)

Después de realizar cambios, detecta el stack del proyecto (`package.json`, `pyproject.toml`, `Cargo.toml`, `*.csproj`, `go.mod`, etc.) y ejecuta sus verificaciones nativas antes de dar por terminada la tarea:

1. **Formateo y linter:** Ejecuta el formateador/linter propio del proyecto (ej. `npm run lint`, `ruff check`, `dotnet format`, `cargo clippy`).
2. **Compilación / chequeo de tipos:** Verifica que no haya errores de tipos o compilación (ej. `tsc --noEmit`, `mypy`, `dotnet build`, `cargo check`).
3. **Pruebas:** Ejecuta solo los tests afectados usando `rtk` como prefijo si la salida es extensa.
