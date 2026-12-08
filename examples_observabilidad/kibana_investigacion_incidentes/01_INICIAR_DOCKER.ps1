$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
Write-Host 'Iniciando Elasticsearch + Kibana local (sin acceso publico)...'
docker compose up -d
Write-Host 'Revise el estado con: docker compose ps'
Write-Host 'Kibana: http://localhost:5601  |  Elasticsearch: http://localhost:9200'
