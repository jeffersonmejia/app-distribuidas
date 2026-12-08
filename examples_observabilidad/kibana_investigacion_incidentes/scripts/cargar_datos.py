#!/usr/bin/env python3
"""Importa eventos NDJSON en Elasticsearch con stdlib. Sin dependencias pip."""
import json, sys, time, urllib.request, urllib.error
from pathlib import Path
BASE='http://localhost:9200'; INDEX='espe-eventos'; DATA=Path(__file__).resolve().parents[1]/'datos'/'eventos_espe_20000.ndjson'
MAPPING={'mappings':{'properties':{'@timestamp':{'type':'date'},'level':{'type':'keyword'},'service':{'type':'keyword'},'event':{'type':'keyword'},'message':{'type':'text'},'requestId':{'type':'keyword'},'userId':{'type':'keyword'},'actorId':{'type':'keyword'},'clientIp':{'type':'keyword'},'path':{'type':'keyword'},'method':{'type':'keyword'},'statusCode':{'type':'integer'},'durationMs':{'type':'integer'},'reservationId':{'type':'keyword'},'resourceId':{'type':'keyword'},'slot':{'type':'keyword'},'paymentId':{'type':'keyword'},'saleId':{'type':'keyword'},'stockAfter':{'type':'integer'},'circuitState':{'type':'keyword'}}}}

def request(method, path, data=None, content_type='application/json'):
    body=data.encode('utf-8') if isinstance(data,str) else data
    req=urllib.request.Request(BASE+path,data=body,method=method,headers={'Content-Type':content_type})
    with urllib.request.urlopen(req,timeout=80) as res:
        return json.loads(res.read())

print('Verificando Elasticsearch en',BASE)
for attempt in range(40):
    try:
        request('GET','/'); break
    except Exception:
        if attempt==39:sys.exit('ERROR: Elasticsearch no responde. Ejecute docker compose up -d y revise docker compose ps.')
        time.sleep(3)
try:
    request('DELETE','/'+INDEX)
    print('Se reemplazó el índice anterior de la práctica.')
except urllib.error.HTTPError as e:
    if e.code!=404: raise
request('PUT','/'+INDEX,json.dumps(MAPPING))
print('Creado índice',INDEX)
count=0
with DATA.open('r',encoding='utf-8') as f:
    batch=[]
    for line in f:
        if not line.strip():continue
        count+=1
        batch.append(json.dumps({'index':{'_index':INDEX,'_id':str(count)}},ensure_ascii=False))
        batch.append(line.strip())
        if count%500==0:
            reply=request('POST','/_bulk','\n'.join(batch)+'\n','application/x-ndjson')
            if reply.get('errors'):
                bad=[x for x in reply['items'] if x.get('index',{}).get('error')]
                raise RuntimeError('Fallo de indexación: '+str(bad[:2]))
            batch=[]
            print(f'Importados {count} documentos...')
    if batch:
        reply=request('POST','/_bulk','\n'.join(batch)+'\n','application/x-ndjson')
        if reply.get('errors'):raise RuntimeError('Error al indexar el último bloque')
request('POST','/'+INDEX+'/_refresh')
result=request('GET','/'+INDEX+'/_count')
print('LISTO: registros en Elasticsearch:',result['count'])
if result['count']!=20000:sys.exit('ERROR: se esperaban 20000 documentos.')
print('Abra http://localhost:5601 y cree la vista de datos espe-eventos con campo @timestamp.')
