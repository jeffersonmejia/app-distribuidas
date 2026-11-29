'use strict';
/**
 * ESPE · Demostración de observabilidad (Unidad 2.2)
 * Node.js 20+ · Sin dependencias externas · Datos de prueba en memoria.
 * Para la clase: logs estructurados en consola + exportación OTLP/HTTP a Grafana.
 */
const http = require('node:http');
const { randomUUID } = require('node:crypto');

const PORT = Number(process.env.PORT || 3001);
const OTLP_URL = process.env.OTLP_LOGS_URL || 'http://127.0.0.1:4318/v1/logs';
const SERVICE = 'espe-reservas-demo';
const reservas = [];

const SEVERITY = { DEBUG: 5, INFO: 9, WARN: 13, ERROR: 17 };
const asAttribute = (key, value) => ({
  key,
  value: typeof value === 'number'
    ? { intValue: String(Math.round(value)) }
    : { stringValue: String(value) }
});

async function enviarOTLP(registro) {
  const attributes = Object.entries(registro)
    .filter(([clave]) => !['timestamp', 'level', 'event', 'service'].includes(clave))
    .map(([clave, valor]) => asAttribute(clave, valor));
  const payload = {
    resourceLogs: [{
      resource: { attributes: [
        asAttribute('service.name', SERVICE),
        asAttribute('deployment.environment.name', 'laboratorio')
      ] },
      scopeLogs: [{
        scope: { name: 'espe-manual-observabilidad' },
        logRecords: [{
          timeUnixNano: String(BigInt(Date.now()) * 1000000n),
          severityNumber: SEVERITY[registro.level] || 9,
          severityText: registro.level,
          body: { stringValue: registro.event },
          attributes
        }]
      }]
    }]
  };
  try {
    const respuesta = await fetch(OTLP_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(1800)
    });
    if (!respuesta.ok) console.warn(`[OTLP] Respuesta ${respuesta.status}; revise el colector.`);
  } catch {
    // El servicio continúa atendiendo solicitudes si el recolector falla.
    console.warn('[OTLP] No se pudo enviar el registro; compruebe Docker y el puerto 4318.');
  }
}

function registrar(level, event, datos = {}) {
  const registro = {
    timestamp: new Date().toISOString(), level, service: SERVICE, event, ...datos
  };
  console.log(JSON.stringify(registro));
  void enviarOTLP(registro); // Exportación no bloqueante: ejemplo docente.
}

function responder(res, statusCode, data, requestId) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Request-Id': requestId,
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify({ ...data, requestId }));
}

async function leerJSON(req) {
  const partes = [];
  let longitud = 0;
  for await (const parte of req) {
    longitud += parte.length;
    if (longitud > 4096) {
      const error = new Error('Entrada excesiva'); error.status = 413; throw error;
    }
    partes.push(parte);
  }
  try { return JSON.parse(Buffer.concat(partes).toString('utf8')); }
  catch { const error = new Error('JSON inválido'); error.status = 400; throw error; }
}

const servidor = http.createServer(async (req, res) => {
  const inicio = performance.now();
  const requestId = randomUUID();
  const pathname = new URL(req.url, 'http://localhost').pathname;
  let status = 200;
  let event = 'SOLICITUD_FINALIZADA';

  registrar('INFO', 'SOLICITUD_RECIBIDA', { requestId, method: req.method, path: pathname });
  try {
    if (req.method === 'GET' && pathname === '/health') {
      responder(res, 200, { estado: 'activo', servicio: SERVICE }, requestId);
    } else if (req.method === 'GET' && pathname === '/reservas') {
      responder(res, 200, { reservas }, requestId);
    } else if (req.method === 'POST' && pathname === '/reservas') {
      const datos = await leerJSON(req);
      if (!datos || typeof datos !== 'object' || Array.isArray(datos) ||
          !['A', 'B'].includes(datos.sala) ||
          typeof datos.fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(datos.fecha) ||
          typeof datos.hora !== 'string' || !/^\d{2}:\d{2}$/.test(datos.hora)) {
        status = 400;
        event = 'VALIDACION_RECHAZADA';
        responder(res, status, { code: 'INVALID_REQUEST', message: 'Datos de reserva inválidos.' }, requestId);
      } else if (reservas.some(r => r.sala === datos.sala && r.fecha === datos.fecha && r.hora === datos.hora)) {
        status = 409;
        event = 'RESERVA_DUPLICADA';
        responder(res, status, { code: 'CONFLICT', message: 'La sala ya está reservada para ese horario.' }, requestId);
      } else {
        const reserva = { id: randomUUID(), sala: datos.sala, fecha: datos.fecha, hora: datos.hora };
        reservas.push(reserva);
        status = 201;
        event = 'RESERVA_CREADA';
        responder(res, status, { reserva }, requestId);
      }
    } else if (req.method === 'GET' && pathname === '/simular-error') {
      throw new Error('Error controlado para la demostración');
    } else if (req.method === 'GET' && pathname === '/simular-lento') {
      await new Promise(resolve => setTimeout(resolve, 700));
      event = 'RESPUESTA_LENTA';
      responder(res, 200, { message: 'Respuesta simulada con demora.' }, requestId);
    } else {
      status = 404;
      event = 'RUTA_NO_ENCONTRADA';
      responder(res, status, { code: 'NOT_FOUND', message: 'Ruta inexistente.' }, requestId);
    }
  } catch (error) {
    status = error.status || 500;
    event = status === 500 ? 'ERROR_INTERNO' : 'PETICION_INVALIDA';
    responder(res, status, { code: status === 500 ? 'INTERNAL_ERROR' : 'INVALID_REQUEST',
      message: status === 500 ? 'No fue posible procesar la solicitud.' : 'La solicitud es inválida.' }, requestId);
  } finally {
    const level = status >= 500 ? 'ERROR' : status >= 400 ? 'WARN' : 'INFO';
    registrar(level, event, { requestId, method: req.method, path: pathname,
      statusCode: status, durationMs: Math.round(performance.now() - inicio) });
  }
});

servidor.listen(PORT, '127.0.0.1', () => {
  console.log(`API ESPE: http://localhost:${PORT}/health`);
  console.log(`Grafana OTLP: ${OTLP_URL}`);
});
