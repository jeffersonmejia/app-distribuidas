$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
Write-Host 'Cargando 20.000 documentos ficticios en espe-eventos...'
py -3 .\scripts\cargar_datos.py
