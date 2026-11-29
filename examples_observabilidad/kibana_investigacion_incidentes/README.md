# ESPE · Observabilidad 2.2 — investigación de incidentes con Kibana

Paquete de datos **completamente ficticios** para una práctica universitaria. Contiene 20.000 eventos de los módulos ventas, pagos, inventario, reservas, autenticación, notificaciones y gateway.

## Inicio rápido en Windows

1. Extraer este ZIP en una carpeta normal de Windows.
2. Abrir **Docker Desktop** y comprobar que esté ejecutándose.
3. Abrir PowerShell en esta carpeta: en la barra de direcciones del Explorador, escribir `powershell` y presionar Enter.
4. Ejecutar `docker compose up -d`.
5. Comprobar `docker compose ps`. Elasticsearch: <http://localhost:9200>; Kibana: <http://localhost:5601>.
6. Con Python 3 instalado, ejecutar `py -3 .\scripts\cargar_datos.py` (en algunos equipos `python .\scripts\cargar_datos.py`).
7. Abrir <http://localhost:9200/espe-eventos/_count>: debe devolver `"count": 20000`.
8. En Kibana, ir a **Stack Management → Data Views → Create data view**. Usar `espe-eventos` y el campo temporal `@timestamp`.
9. Ir a **Discover**, elegir `espe-eventos` y establecer un rango absoluto que incluya **el 24 de noviembre de 2026**. No utilizar *Last 15 minutes*.
10. En la barra KQL, probar `level: "ERROR"`.

Consulte el archivo `guias/Guia_Estudiantes_Kibana_ESPE.pdf` para los ejercicios. **Las soluciones están en el manual DOCENTE externo al ZIP**.

## Estructura de archivos

- `docker-compose.yml`: Elasticsearch y Kibana, versión fijada e igual en ambos servicios.
- `datos/eventos_espe_20000.csv`: versión CSV para inspección o importación alternativa con la interfaz.
- `datos/eventos_espe_20000.ndjson`: documentos originales para la carga por bloques.
- `datos/resumen_calidad.json`: conteos de control del archivo.
- `scripts/cargar_datos.py`: crea el índice `espe-eventos`, define tipos de campos e importa los documentos.
- `scripts/generar_datos.py`: regenera el dataset exactamente con una semilla fija.
- `01_INICIAR_DOCKER.ps1`, `02_CARGAR_DATOS.ps1`, `03_DETENER_SIN_BORRAR.ps1`: ayudas para PowerShell.

## Advertencias

- El archivo de la práctica utiliza identificadores ficticios. Las IP `192.0.2.x` y `198.51.100.x` son rangos reservados para documentación.
- La seguridad de Elasticsearch está deshabilitada **únicamente para desarrollo en localhost** y los puertos publicados están vinculados a `127.0.0.1`; **no** se debe exponer esta configuración a una red pública.
- La primera vez, Docker descargará las imágenes. La práctica requiere un equipo con memoria suficiente para Kibana y Elasticsearch; idealmente reservar **4–6 GB** libres.
- El script de carga **reemplaza el índice `espe-eventos`** si ya existe, para mantener los resultados reproducibles. No afecta a otros índices ni a contenedores ajenos a este proyecto.
- Para detener sin perder información: `docker compose stop`. Para iniciar de nuevo: `docker compose start` o `docker compose up -d`.
- No ejecutar `docker compose down -v` si desea conservar los datos del volumen.
- No se ha incluido un agente que recolecte eventos en vivo: el objetivo es **explorar y analizar registros históricos**. La instrumentación de una aplicación real corresponde a un laboratorio posterior.

## Material y versiones

El proyecto fija las imágenes oficiales `docker.elastic.co/elasticsearch/elasticsearch:9.5.7` y `docker.elastic.co/kibana/kibana:9.5.7`. Para usar otra versión compatible, deben cambiarse **ambas imágenes a la misma versión**.

Referencias oficiales:

- <https://www.elastic.co/docs/deploy-manage/deploy/self-managed/local-development-installation-quickstart>
- <https://www.elastic.co/docs/explore-analyze/find-and-organize/data-views>
- <https://www.elastic.co/docs/explore-analyze/discover>
- <https://www.elastic.co/docs/reference/query-languages/kql>
