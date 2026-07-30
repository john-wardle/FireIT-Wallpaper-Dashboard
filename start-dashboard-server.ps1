$ErrorActionPreference = "Stop"

$DashboardRoot = Split-Path -Parent $PSCommandPath
$PythonExe = "C:\Users\Johnw\miniconda3\python.exe"
$ServerScript = Join-Path $DashboardRoot "dashboard-server.py"
$BindAddress = "127.0.0.1"
$Port = 8080
$LogDirectory = Join-Path $env:LOCALAPPDATA "FireIT-Wallpaper-Dashboard"
$LogFile = Join-Path $LogDirectory "server.log"

New-Item -ItemType Directory -Force -Path $LogDirectory | Out-Null

function Write-Log {
    param([string] $Message)

    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    Add-Content -Path $LogFile -Value "[$timestamp] $Message"
}

function Test-DashboardServerResponding {
    try {
        $request = [System.Net.WebRequest]::Create("http://$BindAddress`:$Port/")
        $request.Timeout = 1000
        $response = $request.GetResponse()
        $response.Dispose()
        return $true
    }
    catch {
        return $false
    }
}

if (-not (Test-Path -LiteralPath (Join-Path $DashboardRoot "index.html"))) {
    Write-Log "Dashboard index.html was not found in $DashboardRoot."
    exit 1
}

if (-not (Test-Path -LiteralPath $PythonExe)) {
    Write-Log "Python executable was not found at $PythonExe."
    exit 1
}

if (-not (Test-Path -LiteralPath $ServerScript)) {
    Write-Log "Dashboard server script was not found at $ServerScript."
    exit 1
}

if (Test-DashboardServerResponding) {
    Write-Log "Dashboard server is already listening at http://$BindAddress`:$Port."
    exit 0
}

Set-Location $DashboardRoot
Write-Log "Starting dashboard server at http://$BindAddress`:$Port from $DashboardRoot."
Start-Process `
    -FilePath $PythonExe `
    -ArgumentList @(
        $ServerScript,
        "--root", $DashboardRoot,
        "--host", $BindAddress,
        "--port", $Port,
        "--log", $LogFile
    ) `
    -WorkingDirectory $DashboardRoot `
    -WindowStyle Hidden

for ($attempt = 1; $attempt -le 20; $attempt++) {
    if (Test-DashboardServerResponding) {
        Write-Log "Dashboard server responded at http://$BindAddress`:$Port."
        exit 0
    }

    Start-Sleep -Milliseconds 500
}

Write-Log "Dashboard server did not respond after startup."
exit 1
