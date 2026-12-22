<#
.SYNOPSIS
    Pipeline local por etapas para levantar todo el stack ERP-CRM (PostgreSQL 16, Keycloak 26.1, Spring Boot y Vite).
.EXAMPLE
    .\pipelines\local.ps1
    .\pipelines\local.ps1 -Restart
    .\pipelines\local.ps1 -Stop
    .\pipelines\local.ps1 -DemoTour
#>
param(
    [switch]$Stop,
    [switch]$Restart,
    [switch]$DemoTour,
    [switch]$StopDocker
)

$ErrorActionPreference = 'Stop'
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$LogDir = Join-Path $RepoRoot '.local-logs'
$PidFile = Join-Path $LogDir 'pids.json'

function Write-Stage {
    param([int]$Index, [int]$Total, [string]$Title)
    Write-Host ''
    Write-Host ("[{0}/{1}] {2}" -f $Index, $Total, $Title) -ForegroundColor Cyan
    Write-Host ('-' * 64) -ForegroundColor DarkGray
}

function Write-Ok { param([string]$Msg) Write-Host "  [OK]   $Msg" -ForegroundColor Green }
function Write-Info { param([string]$Msg) Write-Host "  [INFO] $Msg" -ForegroundColor Gray }
function Write-Warn { param([string]$Msg) Write-Host "  [WARN] $Msg" -ForegroundColor Yellow }
function Write-Err { param([string]$Msg) Write-Host "  [ERR]  $Msg" -ForegroundColor Red }

function Resolve-MavenCommand {
    $cmd = Get-Command mvn.cmd -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    $fallback = Join-Path $env:USERPROFILE 'tools\apache-maven-3.9.9\bin\mvn.cmd'
    if (Test-Path $fallback) { return $fallback }
    throw 'No se encontro mvn.cmd en PATH ni en %USERPROFILE%\tools\apache-maven-3.9.9\bin\mvn.cmd.'
}

function Test-HttpOk {
    param([string]$Url)
    try {
        $resp = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 2
        return ($resp.StatusCode -ge 200 -and $resp.StatusCode -lt 400)
    } catch {
        return $false
    }
}

#SOLID: SRP — ESTA FUNCIÓN VERIFICA EL ESTADO REAL DEL BACKEND.
function Test-BackendHealthy {
    param([string]$Url)
    try {
        $health = Invoke-RestMethod -Uri $Url -TimeoutSec 2
        return ($health.status -eq 'UP')
    } catch {
        return $false
    }
}

function Wait-HttpOk {
    param([string]$Url, [string]$Label, [int]$TimeoutSeconds = 90)
    for ($i = 1; $i -le $TimeoutSeconds; $i++) {
        if (Test-HttpOk -Url $Url) {
            Write-Ok "$Label listo ($Url)"
            return
        }
        Start-Sleep -Seconds 1
    }
    throw "Tiempo agotado esperando $Label en $Url"
}

#SOLID: SRP — ESTA FUNCIÓN ESPERA A QUE EL BACKEND ESTÉ LISTO.
function Wait-BackendHealthy {
    param([string]$Url, [int]$TimeoutSeconds = 90)
    for ($i = 1; $i -le $TimeoutSeconds; $i++) {
        if (Test-BackendHealthy -Url $Url) {
            Write-Ok "Backend Spring Boot listo ($Url)"
            return
        }
        Start-Sleep -Seconds 1
    }
    throw "Tiempo agotado esperando que /actuator/health responda JSON con status UP en $Url"
}

function Stop-LocalProcesses {
    if (Test-Path $PidFile) {
        try {
            $pids = Get-Content $PidFile -Raw | ConvertFrom-Json
            foreach ($procId in @($pids.backendPid, $pids.frontendPid)) {
                if ($procId) {
                    $proc = Get-Process -Id $procId -ErrorAction SilentlyContinue
                    if ($proc) {
                        Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
                        Write-Ok "Proceso detenido (PID $procId)"
                    }
                }
            }
        } catch {
            Write-Warn 'No se pudo leer pids.json para detener procesos previos.'
        }
        Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
    }
}

# --- Modo -Stop ---
if ($Stop) {
    Write-Host '=== Deteniendo stack local ERP-CRM ===' -ForegroundColor Magenta
    Stop-LocalProcesses
    if ($StopDocker) {
        $env:ERP_POSTGRES_DB = 'erp'
        $env:ERP_POSTGRES_USER = 'erp_admin'
        $env:ERP_POSTGRES_PASSWORD = 'erp-local-admin-password'
        & docker compose -f (Join-Path $RepoRoot 'docker\compose.yml') stop postgres keycloak | Out-Null
        Write-Ok 'Contenedores Docker detenidos (postgres, keycloak).'
    } else {
        Write-Info 'Contenedores Docker conservados (usa -Stop -StopDocker para detenerlos tambien).'
    }
    exit 0
}

Write-Host ''
Write-Host '================================================================' -ForegroundColor Magenta
Write-Host '   ERP-CRM :: Pipeline de arranque local (desarrollo/demo)      ' -ForegroundColor Magenta
Write-Host '================================================================' -ForegroundColor Magenta

New-Item -ItemType Directory -Path $LogDir -Force | Out-Null
if ($Restart) {
    Write-Warn 'Modo -Restart activo: deteniendo procesos locales previos...'
    Stop-LocalProcesses
}

# [1/6] Prerrequisitos
Write-Stage 1 6 'Verificando prerrequisitos'
& docker info --format '{{.ServerVersion}}' | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Docker Desktop no esta activo. Abre Docker Desktop y vuelve a intentar.' }
Write-Ok 'Docker activo'
$mvnCmd = Resolve-MavenCommand
Write-Ok "Maven listo ($mvnCmd)"
$npmCmd = (Get-Command npm.cmd -ErrorAction Stop).Source
Write-Ok "npm listo ($npmCmd)"

# [2/6] Docker: PostgreSQL 16 + Keycloak 26.1
Write-Stage 2 6 'Levantando PostgreSQL 16 y Keycloak 26.1 (Docker Compose)'
$env:ERP_POSTGRES_DB = 'erp'
$env:ERP_POSTGRES_USER = 'erp_admin'
$env:ERP_POSTGRES_PASSWORD = 'erp-local-admin-password'
& docker compose -f (Join-Path $RepoRoot 'docker\compose.yml') up -d postgres keycloak | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Fallo docker compose up -d postgres keycloak.' }

for ($i = 1; $i -le 30; $i++) {
    & docker exec docker-postgres-1 pg_isready -U erp_admin -d erp | Out-Null
    if ($LASTEXITCODE -eq 0) { break }
    Start-Sleep -Seconds 1
}
Write-Ok 'PostgreSQL 16 listo (127.0.0.1:5432/erp)'
Wait-HttpOk -Url 'http://127.0.0.1:8090/realms/erp-local/.well-known/openid-configuration' -Label 'Keycloak realm erp-local' -TimeoutSeconds 60

# [3/6] Roles least-privilege en PostgreSQL
Write-Stage 3 6 'Asegurando roles de runtime y migracion en PostgreSQL'
$roleSql = @"
DO `$`$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='erp_runtime') THEN
    CREATE ROLE erp_runtime NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='erp_migrator') THEN
    CREATE ROLE erp_migrator LOGIN PASSWORD 'migration-local-only' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='erp_runtime_login') THEN
    CREATE ROLE erp_runtime_login LOGIN PASSWORD 'runtime-local-only' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
END `$`$;
GRANT erp_runtime TO erp_runtime_login;
GRANT USAGE, CREATE ON SCHEMA public TO erp_migrator;
"@
$roleSql | & docker exec -i docker-postgres-1 psql -U erp_admin -d erp -v ON_ERROR_STOP=1 | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'No se pudieron provisionar los roles en PostgreSQL.' }
Write-Ok 'Roles erp_runtime, erp_migrator y erp_runtime_login verificados (sin BYPASSRLS)'

# [4/6] Backend Spring Boot + seed sintetico
Write-Stage 4 6 'Levantando Backend Spring Boot (127.0.0.1:8080) y seed sintetico'
$backendPid = $null
$backendHealthUrl = 'http://127.0.0.1:8080/actuator/health'
if (Test-BackendHealthy -Url $backendHealthUrl) {
    Write-Info 'Backend ya estaba corriendo en http://127.0.0.1:8080 (usa -Restart para reiniciar).'
} else {
    $backendListener = Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($backendListener) {
        throw "El puerto 8080 esta ocupado por el proceso PID $($backendListener.OwningProcess), pero /actuator/health no responde status UP. Cierra ese servicio o libera el puerto y vuelve a ejecutar."
    }

    $env:SPRING_PROFILES_ACTIVE = 'prod'
    $env:DB_RUNTIME_URL = 'jdbc:postgresql://127.0.0.1:5432/erp'
    $env:DB_RUNTIME_USER = 'erp_runtime_login'
    $env:DB_RUNTIME_PASSWORD = 'runtime-local-only'
    $env:DB_MIGRATION_URL = 'jdbc:postgresql://127.0.0.1:5432/erp'
    $env:DB_MIGRATION_USER = 'erp_migrator'
    $env:DB_MIGRATION_PASSWORD = 'migration-local-only'
    $env:AUTH_ISSUER_URI = 'http://127.0.0.1:8090/realms/erp-local'
    $env:AUTH_AUDIENCE = 'erp-local-api'
    $env:CORS_ALLOWED_ORIGINS = 'http://127.0.0.1:5173,http://localhost:5173'

    $backendLog = Join-Path $LogDir 'backend.log'
    $backendErr = Join-Path $LogDir 'backend.err.log'
    $proc = Start-Process -FilePath $mvnCmd `
        -ArgumentList '--batch-mode', '-f', 'pom.xml', 'spring-boot:run', '-DskipTests' `
        -WorkingDirectory (Join-Path $RepoRoot 'backend') `
        -RedirectStandardOutput $backendLog `
        -RedirectStandardError $backendErr `
        -WindowStyle Hidden `
        -PassThru
    $backendPid = $proc.Id
    Write-Info "Backend iniciado en segundo plano (PID $backendPid, log: .local-logs\backend.log)"
    Wait-BackendHealthy -Url $backendHealthUrl -TimeoutSeconds 90
}

Get-Content -Raw (Join-Path $RepoRoot 'infra\dev-local\seed-erp-prueba.sql') |
    & docker exec -i docker-postgres-1 psql -U erp_admin -d erp -v ON_ERROR_STOP=1 | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Fallo al aplicar el seed sintetico de tenancy.' }
$seedDemoSql = @"
INSERT INTO crm_customer (id, tenant_id, full_name, cedula, email, phone, status, created_at, created_by, updated_at, updated_by)
VALUES ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000010', 'Cliente Sintetico QA', '1710034065', 'cliente.qa@erp-local.test', '0990000001', 'ACTIVE', now(), '00000000-0000-4000-8000-000000000001', now(), '00000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;

INSERT INTO inventory_product (id, tenant_id, name, sku, category, unit, purchase_price, selling_price, min_stock, created_at, created_by, updated_at, updated_by)
VALUES ('00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000010', 'Producto Sintetico QA', 'QA-SKU-001', 'Materiales', 'unit', 5.00, 10.00, 10, now(), '00000000-0000-4000-8000-000000000001', now(), '00000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;

INSERT INTO inventory_stock (id, tenant_id, product_id, unit, on_hand, reserved, created_at, created_by, updated_at, updated_by)
VALUES ('00000000-0000-4000-8000-000000000202', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000201', 'unit', 100000, 0, now(), '00000000-0000-4000-8000-000000000001', now(), '00000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
"@
$seedDemoSql | & docker exec -i docker-postgres-1 psql -U erp_admin -d erp -v ON_ERROR_STOP=1 | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Fallo al aplicar los datos sinteticos de demostracion.' }
Write-Ok 'Seed sintetico aplicado (tenant, membresia, cliente CRM y producto de inventario)'

# [5/6] Frontend Vite (modo API + OIDC PKCE)
Write-Stage 5 6 'Levantando Frontend Vite (127.0.0.1:5173)'
$frontendPid = $null
if (Test-HttpOk -Url 'http://127.0.0.1:5173') {
    Write-Info 'Frontend ya estaba corriendo en http://127.0.0.1:5173 (usa -Restart para reiniciar).'
} else {
    $env:VITE_DATA_SOURCE = 'api'
    $env:VITE_OIDC_ISSUER = 'http://127.0.0.1:8090/realms/erp-local'
    $env:VITE_OIDC_CLIENT_ID = 'erp-frontend'
    $env:VITE_API_BASE_URL = 'http://127.0.0.1:8080'
    $env:VITE_DEMO_TOUR = if ($DemoTour) { 'true' } else { 'false' }

    $frontendLog = Join-Path $LogDir 'frontend.log'
    $frontendErr = Join-Path $LogDir 'frontend.err.log'
    $fProc = Start-Process -FilePath $npmCmd `
        -ArgumentList '--prefix', 'frontend', 'run', 'dev', '--', '--host', '127.0.0.1', '--port', '5173' `
        -WorkingDirectory $RepoRoot `
        -RedirectStandardOutput $frontendLog `
        -RedirectStandardError $frontendErr `
        -WindowStyle Hidden `
        -PassThru
    $frontendPid = $fProc.Id
    Write-Info "Frontend iniciado en segundo plano (PID $frontendPid, log: .local-logs\frontend.log)"
    Wait-HttpOk -Url 'http://127.0.0.1:5173' -Label 'Frontend Vite' -TimeoutSeconds 45
}

if ($backendPid -or $frontendPid) {
    @{ backendPid = $backendPid; frontendPid = $frontendPid } | ConvertTo-Json | Set-Content -Path $PidFile -Encoding UTF8
}

# [6/6] Resumen final
Write-Stage 6 6 'Entorno local listo'
Write-Host ''
Write-Host '  APP FRONTEND  ->  http://127.0.0.1:5173' -ForegroundColor Green
Write-Host '  API BACKEND   ->  http://127.0.0.1:8080/actuator/health' -ForegroundColor Cyan
Write-Host '  KEYCLOAK OIDC ->  http://127.0.0.1:8090/realms/erp-local/.well-known/openid-configuration' -ForegroundColor Cyan
Write-Host '  POSTGRES 16   ->  127.0.0.1:5432/erp' -ForegroundColor Cyan
Write-Host ''
Write-Host '  Usuario local ->  admin@erp-local.test' -ForegroundColor Yellow
Write-Host '  Clave local   ->  ErpLocal2026!' -ForegroundColor Yellow
Write-Host '  Tenant seed   ->  00000000-0000-4000-8000-000000000010' -ForegroundColor Gray
Write-Host ''
Write-Host '  Detener       ->  .\pipelines\local.ps1 -Stop' -ForegroundColor DarkGray
Write-Host '  Reiniciar     ->  .\pipelines\local.ps1 -Restart' -ForegroundColor DarkGray
Write-Host ''
