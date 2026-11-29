'use strict';
/* Con la aplicación abierta en otra terminal, ejecutar: node pruebas.js */
const assert = require('node:assert/strict');
const base = 'http://127.0.0.1:3001';
async function test(path, expected, options) {
  const r = await fetch(base + path, options);
  const data = await r.json();
  assert.equal(r.status, expected, `${path}: se esperaba ${expected}, llegó ${r.status}`);
  assert.ok(r.headers.get('x-request-id'), 'Falta X-Request-Id');
  assert.ok(data.requestId, 'Falta requestId en el cuerpo');
  console.log(`OK  ${String(expected).padEnd(3)}  ${path}  ${data.requestId}`);
}
(async()=>{
  const fecha = '2027-06-12';
  await test('/health', 200);
  await test('/reservas', 200);
  const options = body=>({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  await test('/reservas', 400, options({ sala: 'Z', fecha, hora: '09:00' }));
  await test('/reservas', 201, options({ sala: 'A', fecha, hora: '09:00' }));
  await test('/reservas', 409, options({ sala: 'A', fecha, hora: '09:00' }));
  await test('/simular-error', 500);
  await test('/simular-lento', 200);
  await test('/ruta-inexistente', 404);
  console.log('Todas las verificaciones HTTP finalizaron correctamente.');
})().catch(error=>{console.error(error);process.exitCode=1});
