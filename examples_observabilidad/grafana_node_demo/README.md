# ESPE — Demostración de observabilidad, Unidad 2.2

Aplicación didáctica Node.js 20+ sin dependencias externas. Se utiliza para enseñar **logs estructurados**, correlación de solicitudes e integración introductoria con **Grafana + Loki** mediante el protocolo OTLP/HTTP.

**Importante:** los registros de reserva se guardan en memoria y desaparecen al cerrar el proceso. El objetivo es observar eventos, no construir una solución transaccional.

## 1. Iniciar la plataforma de demostración

Con Docker Desktop abierto, ejecutar en PowerShell:

```powershell
docker run -d --name espe-lgtm -p 127.0.0.1:3000:3000 -p 127.0.0.1:4318:4318 -v espe_lgtm_data:/data grafana/otel-lgtm
```

Acceder a http://localhost:3000 (usuario `admin`, contraseña inicial `admin`). Si el puerto 3000 ya está ocupado, cambiar solo el puerto del host a 3005 (`-p 127.0.0.1:3005:3000`) y abrir http://localhost:3005.

## 2. Iniciar API

```powershell
node --version
node app.js
```

Abre http://localhost:3001/health. La API escribe cada registro en consola y lo envía al puerto OTLP 4318. La exportación manual del protocolo OTLP se usa para facilitar la clase; en aplicaciones empresariales se recomienda el SDK OpenTelemetry y un recolector administrado.

## 3. Probar endpoints (desde otra terminal)

```powershell
node pruebas.js
```

Para Postman: GET `http://localhost:3001/health`, GET `/reservas`, POST `/reservas` con JSON `{"sala":"A","fecha":"2027-06-12","hora":"09:00"}`, GET `/simular-error`, GET `/simular-lento`.

## 4. Buscar eventos en Grafana

Ir a **Explore → Data source: Loki → Code** y ejecutar:

```logql
{service_name="espe-reservas-demo"}
```

Seleccionar últimos 15 minutos; Run query. Las etiquetas pueden tardar algunos segundos en aparecer. Buscar la ejecución de `/simular-error` por el valor `requestId` generado en su respuesta.

## 5. Detener (sin eliminar)

```powershell
docker stop espe-lgtm
```

Volver a iniciar con `docker start espe-lgtm`.

## Alcance y precauciones

- Entorno local de enseñanza, no preparado para producción.
- Los datos de negocio son de prueba y se guardan en memoria.
- Los puertos se enlazan a `127.0.0.1` para evitar exposición a la red local.
- Los logs incluyen identificadores técnicos, códigos y tiempos, nunca contraseñas ni tokens.
- Si Grafana está detenido, la API sigue funcionando y conserva logs en la consola.

Fuentes: https://grafana.com/docs/opentelemetry/docker-lgtm/ y https://opentelemetry.io/docs/concepts/signals/logs/.
