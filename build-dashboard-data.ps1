# FireIT Project Command Center
# Converts the authoritative repository plan into browser-readable JavaScript.

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$sourceJsonPath = `
    "C:\Users\Johnw\Projects\FireITManager\PROJECT_DASHBOARD.json"

$outputJavaScriptPath = Join-Path `
    $PSScriptRoot `
    "dashboard-data.js"

Write-Host ""
Write-Host "Building FireIT dashboard data..." -ForegroundColor Cyan
Write-Host "Source: $sourceJsonPath"
Write-Host "Output: $outputJavaScriptPath"
Write-Host ""

if (-not (Test-Path -LiteralPath $sourceJsonPath)) {
    throw "Authoritative project file was not found: $sourceJsonPath"
}

$jsonText = Get-Content `
    -LiteralPath $sourceJsonPath `
    -Raw `
    -Encoding utf8

try {
    $projectPlan = $jsonText | ConvertFrom-Json
}
catch {
    throw "PROJECT_DASHBOARD.json contains invalid JSON: $($_.Exception.Message)"
}

$requiredProperties = @(
    "schemaVersion"
    "project"
    "phases"
    "weeklyExecutionChecklist"
    "stopConditions"
    "nearTermNextSteps"
    "blockers"
)

foreach ($propertyName in $requiredProperties) {
    if ($null -eq $projectPlan.PSObject.Properties[$propertyName]) {
        throw "Required property is missing from PROJECT_DASHBOARD.json: $propertyName"
    }
}

if ($projectPlan.phases.Count -lt 1) {
    throw "PROJECT_DASHBOARD.json does not contain any project phases."
}

$phaseNumbers = @(
    $projectPlan.phases |
        ForEach-Object { [int]$_.number }
)

$duplicatePhaseNumbers = @(
    $phaseNumbers |
        Group-Object |
        Where-Object Count -gt 1
)

if ($duplicatePhaseNumbers.Count -gt 0) {
    $duplicates = (
        $duplicatePhaseNumbers |
            ForEach-Object Name
    ) -join ", "

    throw "Duplicate project phase numbers were found: $duplicates"
}

$taskIds = @(
    foreach ($phase in $projectPlan.phases) {
        foreach ($taskGroup in $phase.taskGroups) {
            foreach ($task in $taskGroup.tasks) {
                [string]$task.id
            }
        }
    }
)

$missingTaskIds = @(
    $taskIds |
        Where-Object {
            [string]::IsNullOrWhiteSpace($_)
        }
)

if ($missingTaskIds.Count -gt 0) {
    throw "One or more project tasks do not have an ID."
}

$duplicateTaskIds = @(
    $taskIds |
        Group-Object |
        Where-Object Count -gt 1
)

if ($duplicateTaskIds.Count -gt 0) {
    $duplicates = (
        $duplicateTaskIds |
            ForEach-Object Name
    ) -join ", "

    throw "Duplicate task IDs were found: $duplicates"
}

$normalizedJson = $projectPlan |
    ConvertTo-Json `
        -Depth 100

$generatedTimestamp = Get-Date -Format "yyyy-MM-ddTHH:mm:ssK"

$javascriptContent = @"
"use strict";

/*
    GENERATED FILE — DO NOT EDIT MANUALLY

    Authoritative source:
    C:\Users\Johnw\Projects\FireITManager\PROJECT_DASHBOARD.json

    Generated:
    $generatedTimestamp

    Run build-dashboard-data.ps1 after changing the project JSON.
*/

window.projectPlan = $normalizedJson;
"@

Set-Content `
    -LiteralPath $outputJavaScriptPath `
    -Value $javascriptContent `
    -Encoding utf8

Write-Host "Project plan validated successfully." -ForegroundColor Green
Write-Host "Phases found: $($projectPlan.phases.Count)" -ForegroundColor Green
Write-Host "Tasks found:  $($taskIds.Count)" -ForegroundColor Green
Write-Host "Created:      $outputJavaScriptPath" -ForegroundColor Green
Write-Host ""