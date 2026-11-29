[CmdletBinding()]
param(
    [Parameter(Mandatory, Position = 0)]
    [ValidateSet('start', 'stop', 'status')]
    [string]$Action,

    [Parameter(Mandatory, Position = 1)]
    [ValidateSet('prometheus', 'grafana', 'kibana', 'all')]
    [string]$Stack,

    [string]$PrometheusExecutable,
    [string]$GrafanaExecutable
)

$ErrorActionPreference = 'Stop'
$RepositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$LocalRoot = if ([string]::IsNullOrWhiteSpace($env:LOCALAPPDATA)) {
    throw 'LOCALAPPDATA is not set; refusing to store observability state in the repository.'
} else {
    Join-Path $env:LOCALAPPDATA 'ERP-CRM\observability'
}

function Get-ServiceStatePath {
    param([Parameter(Mandatory)][string]$Name)
    Join-Path $LocalRoot "$Name.process.json"
}

function Get-ManagedProcess {
    param([Parameter(Mandatory)][string]$Name)

    $statePath = Get-ServiceStatePath -Name $Name
    if (-not (Test-Path -LiteralPath $statePath -PathType Leaf)) { return $null }

    $state = Get-Content -LiteralPath $statePath -Raw | ConvertFrom-Json
    $process = Get-CimInstance Win32_Process -Filter "ProcessId = $($state.processId)" -ErrorAction SilentlyContinue
    if ($null -eq $process) { return $null }

    $expected = [IO.Path]::GetFullPath([string]$state.executable)
    $actual = [IO.Path]::GetFullPath([string]$process.ExecutablePath)
    if (-not [string]::Equals($expected, $actual, [StringComparison]::OrdinalIgnoreCase)) {
        throw "PID $($state.processId) no pertenece al proceso administrado '$Name'; no se tocará."
    }

    return $process
}

function Start-ManagedProcess {
    param(
        [Parameter(Mandatory)][string]$Name,
        [Parameter(Mandatory)][string]$Executable,
        [Parameter(Mandatory)][string[]]$Arguments,
        [hashtable]$Environment = @{}
    )

    if (-not (Test-Path -LiteralPath $Executable -PathType Leaf)) {
        throw "No se encontró el ejecutable requerido para '$Name': $Executable"
    }
    $resolvedExecutable = (Resolve-Path -LiteralPath $Executable).Path
    $existing = Get-ManagedProcess -Name $Name
    if ($null -ne $existing) {
        Write-Output "$Name ya está ejecutándose (PID $($existing.ProcessId))."
        return
    }

    New-Item -ItemType Directory -Path $LocalRoot -Force | Out-Null
    $stdoutPath = Join-Path $LocalRoot "$Name.stdout.log"
    $stderrPath = Join-Path $LocalRoot "$Name.stderr.log"
    $argumentLine = ($Arguments | ForEach-Object {
        '"' + ([string]$_).Replace('"', '\"') + '"'
    }) -join ' '

    $previous = @{}
    foreach ($key in $Environment.Keys) {
        $previous[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
        [Environment]::SetEnvironmentVariable($key, [string]$Environment[$key], 'Process')
    }
    try {
        $process = Start-Process -FilePath $resolvedExecutable -ArgumentList $argumentLine `
            -WorkingDirectory (Split-Path -Parent $resolvedExecutable) -WindowStyle Hidden `
            -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath -PassThru
    }
    finally {
        foreach ($key in $Environment.Keys) {
            [Environment]::SetEnvironmentVariable($key, $previous[$key], 'Process')
        }
    }

    $state = [ordered]@{ processId = $process.Id; executable = $resolvedExecutable }
    $state | ConvertTo-Json | Set-Content -LiteralPath (Get-ServiceStatePath -Name $Name) -Encoding UTF8
    Write-Output "$Name started (PID $($process.Id)); logs: $LocalRoot"
}

function Stop-ManagedProcess {
    param([Parameter(Mandatory)][string]$Name)

    $statePath = Get-ServiceStatePath -Name $Name
    $process = Get-ManagedProcess -Name $Name
    if ($null -eq $process) {
        if (Test-Path -LiteralPath $statePath -PathType Leaf) {
            Remove-Item -LiteralPath $statePath -Force
        }
        Write-Output "$Name is stopped."
        return
    }

    Stop-Process -Id $process.ProcessId
    Remove-Item -LiteralPath $statePath -Force
    Write-Output "$Name stopped; local data was preserved."
}

function Test-LocalEndpoint {
    param(
        [Parameter(Mandatory)][string]$Name,
        [Parameter(Mandatory)][string]$Uri
    )

    try {
        $null = Invoke-WebRequest -Uri $Uri -TimeoutSec 3 -UseBasicParsing
        Write-Output "$Name is responding at $Uri"
    }
    catch {
        Write-Output "$Name is not responding at $Uri"
    }
}

function Invoke-Prometheus {
    if ($Action -eq 'start') {
        if ([string]::IsNullOrWhiteSpace($PrometheusExecutable)) {
            throw 'Pass -PrometheusExecutable with the locally installed Prometheus 3.16.0 binary.'
        }
        $config = Join-Path $RepositoryRoot 'infra\observability\prometheus\prometheus.yml'
        if (-not (Test-Path -LiteralPath $config -PathType Leaf)) {
            throw "Prometheus configuration is missing: $config"
        }
        $dataPath = Join-Path $LocalRoot 'prometheus-data'
        New-Item -ItemType Directory -Path $dataPath -Force | Out-Null
        Start-ManagedProcess -Name 'prometheus' -Executable $PrometheusExecutable -Arguments @(
            "--config.file=$config",
            "--storage.tsdb.path=$dataPath",
            '--storage.tsdb.retention.time=7d',
            '--web.listen-address=127.0.0.1:9090'
        )
        Test-LocalEndpoint -Name 'Prometheus' -Uri 'http://127.0.0.1:9090/-/ready'
    }
    elseif ($Action -eq 'stop') { Stop-ManagedProcess -Name 'prometheus' }
    else { Test-LocalEndpoint -Name 'Prometheus' -Uri 'http://127.0.0.1:9090/-/ready' }
}

function Invoke-Grafana {
    if ($Action -eq 'start') {
        if ([string]::IsNullOrWhiteSpace($GrafanaExecutable)) {
            throw 'Pass -GrafanaExecutable with the locally installed Grafana OSS 13.3.1 binary.'
        }
        $provisioning = Join-Path $RepositoryRoot 'infra\observability\grafana\provisioning'
        foreach ($file in @('datasources\prometheus.yaml', 'dashboards\provider.yaml')) {
            if (-not (Test-Path -LiteralPath (Join-Path $provisioning $file) -PathType Leaf)) {
                throw "Grafana provisioning file is missing: $(Join-Path $provisioning $file)"
            }
        }
        $dataPath = Join-Path $LocalRoot 'grafana-data'
        $logsPath = Join-Path $LocalRoot 'grafana-logs'
        $pluginsPath = Join-Path $LocalRoot 'grafana-plugins'
        foreach ($path in @($dataPath, $logsPath, $pluginsPath)) {
            New-Item -ItemType Directory -Path $path -Force | Out-Null
        }
        $passwordPath = Join-Path $LocalRoot 'grafana-admin-password'
        if (-not (Test-Path -LiteralPath $passwordPath -PathType Leaf)) {
            $random = [Security.Cryptography.RandomNumberGenerator]::Create()
            $bytes = New-Object byte[] 32
            $random.GetBytes($bytes)
            $random.Dispose()
            $password = [Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_')
            Set-Content -LiteralPath $passwordPath -Value $password -NoNewline -Encoding ASCII
            $identity = [Security.Principal.WindowsIdentity]::GetCurrent().User
            $acl = New-Object Security.AccessControl.FileSecurity
            $acl.SetAccessRuleProtection($true, $false)
            $rule = [Security.AccessControl.FileSystemAccessRule]::new(
                $identity, 'FullControl', 'Allow'
            )
            $acl.AddAccessRule($rule)
            Set-Acl -LiteralPath $passwordPath -AclObject $acl
        }
        $homePath = Split-Path -Parent (Split-Path -Parent (Resolve-Path $GrafanaExecutable).Path)
        $environment = @{
            GF_SERVER_HTTP_ADDR = '127.0.0.1'
            GF_SERVER_HTTP_PORT = '3000'
            GF_SECURITY_ADMIN_USER = 'admin'
            GF_SECURITY_ADMIN_PASSWORD = (Get-Content -LiteralPath $passwordPath -Raw).Trim()
            GF_USERS_ALLOW_SIGN_UP = 'false'
            GF_AUTH_ANONYMOUS_ENABLED = 'false'
            GF_PATHS_DATA = $dataPath
            GF_PATHS_LOGS = $logsPath
            GF_PATHS_PLUGINS = $pluginsPath
            GF_PATHS_PROVISIONING = $provisioning
        }
        Start-ManagedProcess -Name 'grafana' -Executable $GrafanaExecutable `
            -Arguments @('server', '--homepath', $homePath) -Environment $environment
        Test-LocalEndpoint -Name 'Grafana' -Uri 'http://127.0.0.1:3000/api/health'
    }
    elseif ($Action -eq 'stop') { Stop-ManagedProcess -Name 'grafana' }
    else { Test-LocalEndpoint -Name 'Grafana' -Uri 'http://127.0.0.1:3000/api/health' }
}

function Invoke-Kibana {
    $composeFile = Join-Path $RepositoryRoot 'docker\compose.observability.yml'
    if (-not (Test-Path -LiteralPath $composeFile -PathType Leaf)) {
        throw "Kibana stack is not configured yet: $composeFile"
    }
    if ($Action -eq 'start') {
        & docker compose --file $composeFile up -d --wait elasticsearch kibana logstash
        if ($LASTEXITCODE -ne 0) { throw 'Docker Compose failed to start the local Kibana stack.' }
        Test-LocalEndpoint -Name 'Elasticsearch' -Uri 'http://127.0.0.1:9200'
        Test-LocalEndpoint -Name 'Kibana' -Uri 'http://127.0.0.1:5601/api/status'
    }
    elseif ($Action -eq 'stop') {
        & docker compose --file $composeFile stop elasticsearch kibana logstash
        if ($LASTEXITCODE -ne 0) { throw 'Docker Compose failed to stop the local Kibana stack.' }
        Write-Output 'Kibana stack stopped; volumes were preserved.'
    }
    else {
        & docker compose --file $composeFile ps
        if ($LASTEXITCODE -ne 0) { throw 'Docker Compose status check failed.' }
    }
}

try {
    $services = switch ($Stack) {
        'prometheus' { @('prometheus') }
        'grafana' { @('grafana') }
        'kibana' { @('kibana') }
        'all' { if ($Action -eq 'stop') { @('kibana', 'grafana', 'prometheus') } else { @('prometheus', 'grafana', 'kibana') } }
    }

    foreach ($service in $services) {
        switch ($service) {
            'prometheus' { Invoke-Prometheus }
            'grafana' { Invoke-Grafana }
            'kibana' { Invoke-Kibana }
        }
    }
}
catch {
    [Console]::Error.WriteLine($_.Exception.Message)
    exit 1
}
