# FireIT Wallpaper Dashboard deployment script

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$buildScript = Join-Path `
    $PSScriptRoot `
    "build-dashboard-data.ps1"

if (-not (Test-Path -LiteralPath $buildScript)) {
    throw "Dashboard build script was not found: $buildScript"
}

Write-Host ""
Write-Host "Refreshing dashboard data from PROJECT_DASHBOARD.json..." `
    -ForegroundColor Cyan

& $buildScript

$sourceFolder = $PSScriptRoot

$destinationFolder = `
    "C:\Program Files (x86)\Steam\steamapps\common\wallpaper_engine\projects\myprojects\index"

$dashboardFiles = @(
    "index.html"
    "styles.css"
    "app.js"
    "dashboard-data.js"
)

Write-Host ""
Write-Host "Deploying FireIT Wallpaper Dashboard..." -ForegroundColor Cyan
Write-Host "Source:      $sourceFolder"
Write-Host "Destination: $destinationFolder"
Write-Host ""

if (-not (Test-Path -LiteralPath $destinationFolder)) {
    throw "Wallpaper Engine project folder was not found: $destinationFolder"
}

foreach ($fileName in $dashboardFiles) {
    $sourceFile = Join-Path $sourceFolder $fileName
    $destinationFile = Join-Path $destinationFolder $fileName

    if (-not (Test-Path -LiteralPath $sourceFile)) {
        throw "Required source file was not found: $sourceFile"
    }

    Copy-Item `
        -LiteralPath $sourceFile `
        -Destination $destinationFile `
        -Force

    Write-Host "Copied: $fileName" -ForegroundColor Green
}

Write-Host ""
Write-Host "Deployment completed successfully." -ForegroundColor Green
Write-Host "Reopen or refresh the project in Wallpaper Engine." -ForegroundColor Yellow
Write-Host ""