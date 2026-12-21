# SOLID: SRP — DESPLIEGA EL STACK DE EMERGENCIA EN AWS EDUCATE LEYENDO CREDENCIALES TEMPORALES DESDE infra-aws/.env.

param(
    [switch]$PlanOnly,
    [switch]$Destroy
)

$ErrorActionPreference = 'Stop'

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$awsDir = Join-Path $repoRoot 'infra-aws'
$envFile = Join-Path $awsDir '.env'

if (-not (Test-Path $envFile)) {
    throw "No existe $envFile. Copia infra-aws/.env.example a infra-aws/.env y coloca tus credenciales de AWS Educate."
}

Get-Content $envFile | ForEach-Object {
    $line = $_.Trim()
    if (-not $line -or $line.StartsWith('#')) { return }
    $idx = $line.IndexOf('=')
    if ($idx -lt 1) { return }
    $key = $line.Substring(0, $idx).Trim()
    $val = $line.Substring($idx + 1).Trim()
    if ($val) {
        [Environment]::SetEnvironmentVariable($key, $val, 'Process')
    }
}

foreach ($required in @('AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'AWS_SESSION_TOKEN', 'AWS_REGION', 'TF_VAR_aws_lab_role_arn')) {
    if (-not [Environment]::GetEnvironmentVariable($required, 'Process')) {
        throw "Falta $required en infra-aws/.env (obtenido desde AWS Details en AWS Educate / Academy)."
    }
}

if (-not $env:TF_VAR_aws_region) {
    $env:TF_VAR_aws_region = $env:AWS_REGION
}

terraform -chdir=$awsDir init -input=false

if ($Destroy) {
    Write-Host '[AWS Failover] Destruyendo infraestructura de emergencia en AWS...' -ForegroundColor Yellow
    terraform -chdir=$awsDir destroy -auto-approve
    exit $LASTEXITCODE
}

if ($PlanOnly) {
    Write-Host '[AWS Failover] Ejecutando terraform plan...' -ForegroundColor Cyan
    terraform -chdir=$awsDir plan -input=false
    exit $LASTEXITCODE
}

Write-Host '[1/3] Creando repositorios ECR...' -ForegroundColor Cyan
terraform -chdir=$awsDir apply -target=module.registry -auto-approve

$feRepo = terraform -chdir=$awsDir output -raw ecr_frontend_url
$beRepo = terraform -chdir=$awsDir output -raw ecr_backend_url
$kcRepo = terraform -chdir=$awsDir output -raw ecr_keycloak_url
$registryHost = $feRepo.Split('/')[0]

Write-Host '[2/3] Autenticando Docker en ECR y subiendo imágenes...' -ForegroundColor Cyan
aws ecr get-login-password --region $env:AWS_REGION | docker login --username AWS --password-stdin $registryHost

$feTag = if ($env:TF_VAR_frontend_image_tag) { $env:TF_VAR_frontend_image_tag } else { 'latest' }
$beTag = if ($env:TF_VAR_backend_image_tag) { $env:TF_VAR_backend_image_tag } else { 'latest' }
$kcTag = if ($env:TF_VAR_keycloak_image_tag) { $env:TF_VAR_keycloak_image_tag } else { 'latest' }

docker build --file (Join-Path $repoRoot 'infra/docker/frontend.Dockerfile') --build-arg VITE_DATA_SOURCE=api --tag "${feRepo}:${feTag}" $repoRoot
docker push "${feRepo}:${feTag}"

docker build --file (Join-Path $repoRoot 'infra/docker/backend.Dockerfile') --tag "${beRepo}:${beTag}" $repoRoot
docker push "${beRepo}:${beTag}"

docker build --file (Join-Path $repoRoot 'infra/docker/keycloak.Dockerfile') --tag "${kcRepo}:${kcTag}" $repoRoot
docker push "${kcRepo}:${kcTag}"

Write-Host '[3/3] Aplicando infraestructura completa (RDS PostgreSQL 16 + ECS Fargate + ALB)...' -ForegroundColor Cyan
terraform -chdir=$awsDir apply -auto-approve

Write-Host '[AWS Failover] Despliegue completado. URLs:' -ForegroundColor Green
terraform -chdir=$awsDir output
