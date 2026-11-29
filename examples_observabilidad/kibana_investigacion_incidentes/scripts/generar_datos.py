#!/usr/bin/env python3
"""Generador reproducible: 20 000 eventos 100% ficticios para Kibana/ESPE."""
import csv, json, random
from datetime import datetime, timedelta, timezone
from pathlib import Path

SEED=20261125
TOTAL=20000
random.seed(SEED)
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'datos'; OUT.mkdir(parents=True, exist_ok=True)
FIELDS=['@timestamp','level','service','event','message','requestId','userId','actorId','clientIp','path','method','statusCode','durationMs','reservationId','resourceId','slot','paymentId','saleId','stockAfter','circuitState']
START=datetime(2026,11,24,13,0,0,tzinfo=timezone.utc)
SPAN=9*60*60
rows=[]

def emit(minute, *, level='INFO', service='ventas', event='SOLICITUD_COMPLETADA', message='Operación procesada.', requestId='',userId='', actorId='',clientIp='',path='/api',method='GET',statusCode=200,durationMs=20,reservationId='',resourceId='',slot='',paymentId='',saleId='',stockAfter='',circuitState='',seconds=0):
    t=START+timedelta(minutes=minute,seconds=seconds)
    rec={'@timestamp': t.strftime('%Y-%m-%dT%H:%M:%S.%f')[:-3]+'Z','level':level,'service':service,'event':event,'message':message,'requestId':requestId,'userId':userId,'actorId':actorId,'clientIp':clientIp,'path':path,'method':method,'statusCode':statusCode,'durationMs':durationMs,'reservationId':reservationId,'resourceId':resourceId,'slot':slot,'paymentId':paymentId,'saleId':saleId,'stockAfter':stockAfter,'circuitState':circuitState}
    rows.append(rec)

# Incidente 1: pago exitoso sin actualizar estado de venta, trazabilidad multi-servicio.
q='RQ-PAY-1042'
emit(34,seconds=0,service='ventas',event='VENTA_CREADA',message='Venta V-1042 creada en estado pendiente.',requestId=q,userId='USR-045',path='/ventas',method='POST',statusCode=201,saleId='V-1042')
emit(34,seconds=1,service='pagos',event='PAGO_SOLICITADO',message='Solicitud de pago para V-1042.',requestId=q,userId='USR-045',path='/pagos',method='POST',paymentId='PAY-1042',saleId='V-1042')
emit(34,seconds=2,service='pagos',event='PAGO_CONFIRMADO',message='Proveedor confirmó PAY-1042.',requestId=q,userId='USR-045',path='/pagos',method='POST',paymentId='PAY-1042',saleId='V-1042')
emit(34,seconds=3,level='ERROR',service='ventas',event='VENTA_ACTUALIZACION_FALLIDA',message='No fue posible cambiar la venta a pagada por indisponibilidad de persistencia.',requestId=q,userId='USR-045',path='/ventas/V-1042/confirmar',method='PATCH',statusCode=503,durationMs=3700,paymentId='PAY-1042',saleId='V-1042')
emit(34,seconds=4,level='WARN',service='ventas',event='RECONCILIACION_PENDIENTE',message='Pago confirmado; venta pendiente de reconciliación.',requestId=q,path='/ventas/V-1042',paymentId='PAY-1042',saleId='V-1042')

# Incidente 2: lentitud inventario (90 consultas lentas, 30 timeouts)
for i in range(120):
    minute=135+(i%11)
    error=i>=90
    emit(minute,seconds=i%60,level='ERROR' if error else 'WARN',service='inventario',event='TIMEOUT_DEPENDENCIA' if error else 'CONSULTA_LENTA',message='La consulta a inventario superó el tiempo esperado.' if not error else 'Tiempo agotado al consultar la dependencia de inventario.',requestId=f'RQ-SLOW-{i:03d}',userId=f'USR-{(i%55)+1:03d}',path='/api/inventario/stock',method='GET',statusCode=504 if error else 200,durationMs=random.randint(2600,6800),resourceId=f'PROD-{(i%14)+1:03d}')

# Incidente 3: repetidos intentos de login de IP de documentación TEST-NET
for i in range(100):
    emit(178+(i//20),seconds=(i%20)*2,level='WARN',service='autenticacion',event='LOGIN_RECHAZADO',message='Credenciales inválidas.',requestId=f'RQ-AUTH-{i:03d}',userId='USR-017',clientIp='198.51.100.77',path='/api/login',method='POST',statusCode=401,durationMs=random.randint(15,95))
for i in range(5):
    emit(183,seconds=i*4,level='WARN',service='autenticacion',event='LIMITE_APLICADO',message='Se aplicó limitación temporal por solicitudes repetidas.',requestId=f'RQ-AUTH-BLOCK-{i:02d}',userId='USR-017',clientIp='198.51.100.77',path='/api/login',method='POST',statusCode=429,durationMs=4)

# Incidente 4: cancelación y notificación fallida
q='RQ-RES-207'
emit(217,seconds=0,service='reservas',event='RESERVA_CREADA',message='Reserva R-207 creada.',requestId=q,userId='USR-025',actorId='USR-025',path='/api/reservas',method='POST',statusCode=201,reservationId='R-207',resourceId='SALA-05',slot='2026-11-25 10:00')
emit(217,seconds=1,service='reservas',event='RESERVA_CONFIRMADA',message='Reserva R-207 confirmada.',requestId=q,userId='USR-025',path='/api/reservas/R-207',reservationId='R-207',resourceId='SALA-05',slot='2026-11-25 10:00')
emit(232,seconds=0,service='reservas',event='RESERVA_CANCELADA',message='Reserva R-207 cancelada por el operador.',requestId=q,userId='USR-025',actorId='USR-ADMIN-03',path='/api/reservas/R-207/cancelar',method='POST',reservationId='R-207',resourceId='SALA-05',slot='2026-11-25 10:00')
emit(232,seconds=1,level='ERROR',service='notificaciones',event='NOTIFICACION_FALLIDA',message='Proveedor de correo temporalmente indisponible; cliente no notificado.',requestId=q,userId='USR-025',actorId='USR-ADMIN-03',path='/api/notificaciones/reserva',method='POST',statusCode=503,durationMs=1620,reservationId='R-207',resourceId='SALA-05')

# Incidente 5: dos reservas del mismo recurso y horario: conflicto de concurrencia
for j,(r,u) in enumerate([('R-301','USR-011'),('R-302','USR-012')]):
    q=f'RQ-DOUBLE-{j+1}'
    emit(264,seconds=j,service='reservas',event='DISPONIBILIDAD_VERIFICADA',message='Se observó el espacio disponible antes de confirmar.',requestId=q,userId=u,actorId=u,path='/api/disponibilidad',reservationId=r,resourceId='SALA-03',slot='2026-11-25 15:00')
    emit(264,seconds=2+j,service='reservas',event='RESERVA_CONFIRMADA',message=f'Reserva {r} confirmada.',requestId=q,userId=u,actorId=u,path='/api/reservas',method='POST',statusCode=201,reservationId=r,resourceId='SALA-03',slot='2026-11-25 15:00')

# Incidente 6: stock negativo
emit(282,seconds=0,level='ERROR',service='inventario',event='STOCK_ACTUALIZADO',message='Actualización de stock dejó un valor no permitido.',requestId='RQ-STOCK-008',userId='USR-032',path='/api/inventario/ajustar',method='PATCH',statusCode=500,resourceId='PROD-008',stockAfter=-3)
emit(282,seconds=1,level='WARN',service='inventario',event='ALERTA_STOCK_NEGATIVO',message='Se detectó stock inferior a cero después de la operación.',requestId='RQ-STOCK-008',userId='USR-032',path='/api/inventario/ajustar',resourceId='PROD-008',stockAfter=-3)

# Incidente 7: Circuit Breaker con recuperación
for i in range(3):
    emit(315,seconds=i,level='ERROR',service='pagos',event='PROVEEDOR_ERROR',message='El proveedor de pagos devolvió un fallo temporal.',requestId='RQ-CB-001',path='/api/pagos/proveedor',method='POST',statusCode=503,durationMs=1000+i*100,circuitState='CLOSED')
emit(315,seconds=4,level='WARN',service='pagos',event='CIRCUITO_ABIERTO',message='Circuit Breaker pasó de CLOSED a OPEN.',requestId='RQ-CB-001',path='/api/pagos/proveedor',statusCode=503,circuitState='OPEN')
for i in range(9):
    emit(316,seconds=i*4,level='WARN',service='pagos',event='SOLICITUD_BLOQUEADA',message='Llamada externa omitida mientras el circuito está OPEN.',requestId=f'RQ-CB-BLOCK-{i}',path='/api/pagos/proveedor',method='POST',statusCode=503,durationMs=1,circuitState='OPEN')
emit(318,seconds=0,service='pagos',event='CIRCUITO_SEMIABIERTO',message='Se habilitó una llamada de prueba en HALF-OPEN.',requestId='RQ-CB-001',path='/api/pagos/proveedor',circuitState='HALF-OPEN')
emit(318,seconds=2,service='pagos',event='PROVEEDOR_RECUPERADO',message='El proveedor respondió a la llamada de prueba.',requestId='RQ-CB-001',path='/api/pagos/proveedor',circuitState='HALF-OPEN')
emit(318,seconds=3,service='pagos',event='CIRCUITO_CERRADO',message='Circuit Breaker volvió a CLOSED.',requestId='RQ-CB-001',path='/api/pagos/proveedor',circuitState='CLOSED')

# Incidente 8: ruta antigua provoca ola de 404 (50)
for i in range(50):
    emit(360+(i//10),seconds=(i%10)*3,level='WARN',service='gateway',event='RUTA_INEXISTENTE',message='Ruta /api/v2/servicios no encontrada tras cambio de versión.',requestId=f'RQ-404-{i:03d}',path='/api/v2/servicios',method='GET',statusCode=404,durationMs=random.randint(1,20))

# Incidente 9: fallo de notificaciones con 60 errores internos
for i in range(60):
    emit(395+(i//12),seconds=(i%12)*3,level='ERROR',service='notificaciones',event='ERROR_INTERNO',message='Falló el procesamiento de la cola de notificaciones.',requestId=f'RQ-NOTIF-{i:03d}',path='/api/notificaciones/enviar',method='POST',statusCode=500,durationMs=random.randint(30,180))

# Eventos normales deterministas, con variedad suficiente para búsquedas y filtros.
SERVICES=['ventas','pagos','inventario','reservas','autenticacion','notificaciones','gateway']
TEMPLATES={
 'ventas':[('VENTA_REGISTRADA','Venta registrada.', '/api/ventas','POST',201),('VENTA_CONSULTADA','Consulta de venta realizada.','/api/ventas','GET',200)],
 'pagos':[('PAGO_CONFIRMADO','Pago procesado correctamente.','/api/pagos','POST',200),('PAGO_CONSULTADO','Estado de pago consultado.','/api/pagos','GET',200)],
 'inventario':[('STOCK_CONSULTADO','Consulta de existencias.','/api/inventario','GET',200),('MOVIMIENTO_REGISTRADO','Movimiento de inventario confirmado.','/api/inventario','POST',201)],
 'reservas':[('RESERVA_CREADA','Reserva registrada.','/api/reservas','POST',201),('RESERVA_CONSULTADA','Reserva consultada.','/api/reservas','GET',200)],
 'autenticacion':[('LOGIN_EXITOSO','Inicio de sesión autorizado.','/api/login','POST',200),('TOKEN_VALIDADO','Identidad validada.','/api/token','GET',200)],
 'notificaciones':[('NOTIFICACION_ENVIADA','Notificación enviada.','/api/notificaciones','POST',200),('NOTIFICACION_CONSULTADA','Estado de notificación consultado.','/api/notificaciones','GET',200)],
 'gateway':[('SOLICITUD_COMPLETADA','Solicitud HTTP enrutada.','/api','GET',200),('HEALTH_OK','Servicio disponible.','/health','GET',200)],
}
num_normal=TOTAL-len(rows)
for i in range(num_normal):
    service=random.choice(SERVICES)
    e,msg,path,method,status=random.choice(TEMPLATES[service])
    level='INFO'
    if i%389==0:
        service='reservas'; e='VALIDACION_RECHAZADA'; msg='La solicitud contiene información inválida.'; path='/api/reservas'; method='POST'; status=400; level='WARN'
    elif i%499==0:
        service='reservas'; e='CONFLICTO_ESTADO'; msg='Operación incompatible con el estado de la reserva.'; path='/api/reservas'; method='POST'; status=409; level='WARN'
    user=f'USR-{random.randint(1,90):03d}'
    tminute=random.randint(0,539)
    res=f'R-{1000+i:05d}' if service=='reservas' else ''
    stock=random.randint(0,75) if service=='inventario' and 'MOVIMIENTO' in e else ''
    emit(tminute,seconds=random.randint(0,59),level=level,service=service,event=e,message=msg,requestId=f'RQ-NORM-{i:05d}',userId=user,actorId=user,clientIp=f'192.0.2.{random.randint(1,250)}',path=path,method=method,statusCode=status,durationMs=random.randint(4,280),reservationId=res,resourceId=f'RES-{random.randint(1,99):03d}' if res else '',paymentId=f'PAY-N{i:05d}' if service=='pagos' else '',stockAfter=stock)
assert len(rows)==TOTAL,(len(rows),num_normal)
rows.sort(key=lambda x:(x['@timestamp'],x['requestId'],x['event']))
with (OUT/'eventos_espe_20000.csv').open('w',encoding='utf-8-sig',newline='') as f:
    writer=csv.DictWriter(f,fieldnames=FIELDS);writer.writeheader();writer.writerows(rows)
with (OUT/'eventos_espe_20000.ndjson').open('w',encoding='utf-8') as f:
    for r in rows:
        rec={k:(int(v) if k in ('statusCode','durationMs','stockAfter') and v!='' else v) for k,v in r.items() if v!=''}
        f.write(json.dumps(rec,ensure_ascii=False)+'\n')
from collections import Counter
stats={'total':len(rows),'por_nivel':dict(Counter(r['level'] for r in rows)),'por_servicio':dict(Counter(r['service'] for r in rows)), 'por_evento':dict(Counter(r['event'] for r in rows)),'fecha_min':rows[0]['@timestamp'],'fecha_max':rows[-1]['@timestamp']}
with (OUT/'resumen_calidad.json').open('w',encoding='utf8') as f:json.dump(stats,f,indent=2,ensure_ascii=False)
print(json.dumps({'total':stats['total'],'niveles':stats['por_nivel'],'notificacion_errores':stats['por_evento']['ERROR_INTERNO'],'login_rechazado':stats['por_evento']['LOGIN_RECHAZADO'],'consultas_lentas':stats['por_evento']['CONSULTA_LENTA']},ensure_ascii=False,indent=2))
